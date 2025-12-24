const socket = io();

const $ = (id) => document.getElementById(id);
const statusEl = $("status");
const overlayUrlEl = $("overlayUrl");

let latestState = null;

function setStatus(text){ statusEl.textContent = text; }

function getKey(){ return $("key").value.trim(); }

function emitPatch(patch){
  const key = getKey();
  if (!key) {
    setStatus("Enter CONTROL KEY to control overlays.");
    return;
  }
  socket.emit("dash:update", { key, patch });
}

function fillFromState(state){
  latestState = state;

  // show overlay URL based on current host
  overlayUrlEl.textContent = `${location.origin}/overlay`;

  $("round").value = state.round || "Top 32";
  $("driverAName").value = state.driverA?.name || "";
  $("driverBName").value = state.driverB?.name || "";
  $("driverAImg").value = state.driverA?.img || "";
  $("driverBImg").value = state.driverB?.img || "";

  $("j1name").value = state.judges?.[0]?.name || "";
  $("j2name").value = state.judges?.[1]?.name || "";
  $("j3name").value = state.judges?.[2]?.name || "";

  setStatus("Connected • Live");
}

socket.on("connect", () => setStatus("Connected • Waiting for state…"));
socket.on("state", (state) => fillFromState(state));
socket.on("dash:error", (e) => setStatus(e?.message || "Dashboard error"));

$("applyAll").addEventListener("click", () => {
  emitPatch({
    round: $("round").value,
    driverA: { name: $("driverAName").value, img: $("driverAImg").value },
    driverB: { name: $("driverBName").value, img: $("driverBImg").value },
    judges: [
      { name: $("j1name").value, vote: latestState?.judges?.[0]?.vote || "" },
      { name: $("j2name").value, vote: latestState?.judges?.[1]?.vote || "" },
      { name: $("j3name").value, vote: latestState?.judges?.[2]?.vote || "" }
    ]
  });
});

$("resetVotes").addEventListener("click", () => emitPatch({ resetVotes: true }));

document.querySelectorAll("button[data-j][data-v]").forEach(btn => {
  btn.addEventListener("click", () => {
    const j = Number(btn.dataset.j);
    const v = btn.dataset.v;

    // Keep current judge names from inputs
    const names = [ $("j1name").value, $("j2name").value, $("j3name").value ];

    // Build judges patch with only the vote changed
    const judgesPatch = [0,1,2].map(i => ({
      name: names[i] || `Judge ${i+1}`,
      vote: (i === j) ? v : (latestState?.judges?.[i]?.vote || "")
    }));

    emitPatch({
      round: $("round").value,
      driverA: { name: $("driverAName").value, img: $("driverAImg").value },
      driverB: { name: $("driverBName").value, img: $("driverBImg").value },
      judges: judgesPatch
    });
  });
});
