const express = require("express");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

const PORT = process.env.PORT || 3000;
const CONTROL_KEY = process.env.CONTROL_KEY || "dev-key-change-me";

// In-memory state (Phase 1). Later we can persist to a DB.
const state = {
  branding: "321GP",
  round: "Top 32",
  driverA: { name: "Driver A", img: "" },
  driverB: { name: "Driver B", img: "" },
  judges: [
    { name: "Judge 1", vote: "" },
    { name: "Judge 2", vote: "" },
    { name: "Judge 3", vote: "" }
  ],
  lastUpdated: Date.now()
};

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/overlay", (req, res) => res.sendFile(path.join(__dirname, "public", "overlay.html")));
app.get("/dashboard", (req, res) => res.sendFile(path.join(__dirname, "public", "dashboard.html")));

// Optional: REST update endpoint (dashboard mostly uses sockets, but this is handy)
app.post("/api/state", (req, res) => {
  const key = req.headers["x-control-key"];
  if (key !== CONTROL_KEY) return res.status(401).json({ error: "Unauthorized" });

  const next = req.body || {};
  // shallow merge with safety
  if (typeof next.round === "string") state.round = next.round;
  if (next.driverA?.name) state.driverA.name = String(next.driverA.name);
  if (next.driverB?.name) state.driverB.name = String(next.driverB.name);
  if (typeof next.driverA?.img === "string") state.driverA.img = next.driverA.img;
  if (typeof next.driverB?.img === "string") state.driverB.img = next.driverB.img;

  if (Array.isArray(next.judges) && next.judges.length === 3) {
    for (let i = 0; i < 3; i++) {
      if (typeof next.judges[i]?.name === "string") state.judges[i].name = next.judges[i].name;
      if (typeof next.judges[i]?.vote === "string") state.judges[i].vote = next.judges[i].vote;
    }
  }

  state.lastUpdated = Date.now();
  io.emit("state", state);
  res.json({ ok: true, state });
});

io.on("connection", (socket) => {
  socket.emit("state", state);

  socket.on("dash:update", (payload) => {
    // payload: { key, patch }
    if (!payload || payload.key !== CONTROL_KEY) {
      socket.emit("dash:error", { message: "Invalid control key." });
      return;
    }
    const patch = payload.patch || {};

    // Apply patch
    if (typeof patch.round === "string") state.round = patch.round;

    if (patch.driverA) {
      if (typeof patch.driverA.name === "string") state.driverA.name = patch.driverA.name;
      if (typeof patch.driverA.img === "string") state.driverA.img = patch.driverA.img;
    }
    if (patch.driverB) {
      if (typeof patch.driverB.name === "string") state.driverB.name = patch.driverB.name;
      if (typeof patch.driverB.img === "string") state.driverB.img = patch.driverB.img;
    }

    if (Array.isArray(patch.judges) && patch.judges.length === 3) {
      for (let i = 0; i < 3; i++) {
        if (typeof patch.judges[i]?.name === "string") state.judges[i].name = patch.judges[i].name;
        if (typeof patch.judges[i]?.vote === "string") state.judges[i].vote = patch.judges[i].vote;
      }
    }

    if (patch.resetVotes === true) {
      state.judges.forEach(j => j.vote = "");
    }

    state.lastUpdated = Date.now();
    io.emit("state", state);
  });

  socket.on("disconnect", () => {});
});

server.listen(PORT, () => {
  console.log(`321GP overlay running on port ${PORT}`);
  console.log(`Overlay:    http://localhost:${PORT}/overlay`);
  console.log(`Dashboard:  http://localhost:${PORT}/dashboard`);
});

