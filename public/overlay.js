const socket = io();

const elRound = document.getElementById("roundText");
const elA = document.getElementById("nameA");
const elB = document.getElementById("nameB");
const imgA = document.getElementById("imgA");
const imgB = document.getElementById("imgB");

function setImg(el, url){
  if (url && url.trim()){
    el.style.backgroundImage = `url("${url}")`;
    el.classList.add("on");
  } else {
    el.style.backgroundImage = "";
    el.classList.remove("on");
  }
}

function applyJudge(i, judge, driverAName, driverBName){
  document.getElementById(`jn${i}`).textContent = judge.name || `Judge ${i+1}`;

  const root = document.getElementById(`j${i}`);
  const chips = Array.from(root.querySelectorAll(".chip"));
  chips.forEach(c => {
    c.classList.remove("active","win");
    // update labels to match driver names
    if (c.dataset.v === "A") c.textContent = driverAName.toUpperCase();
    if (c.dataset.v === "B") c.textContent = driverBName.toUpperCase();
    if (c.dataset.v === "OMT") c.textContent = "OMT";
  });

  const v = (judge.vote || "").toUpperCase();
  if (!v) return;

  const target = chips.find(c => c.dataset.v === v);
  if (target) target.classList.add("active");
}

function markWinnerIfMajority(state){
  const votes = state.judges.map(j => (j.vote || "").toUpperCase()).filter(Boolean);
  const count = (x) => votes.filter(v => v === x).length;

  // Majority win (2+ votes). OMT never becomes a "winner" highlight.
  const a = count("A");
  const b = count("B");
  const winner = a >= 2 ? "A" : b >= 2 ? "B" : "";

  for (let i=0;i<3;i++){
    const root = document.getElementById(`j${i}`);
    const chips = Array.from(root.querySelectorAll(".chip"));
    chips.forEach(c => c.classList.remove("win"));
    if (winner){
      const t = chips.find(c => c.dataset.v === winner);
      if (t && t.classList.contains("active")) t.classList.add("win");
    }
  }
}

socket.on("state", (state) => {
  elRound.textContent = state.round || "Round";
  elA.textContent = (state.driverA?.name || "Driver A").toUpperCase();
  elB.textContent = (state.driverB?.name || "Driver B").toUpperCase();

  setImg(imgA, state.driverA?.img || "");
  setImg(imgB, state.driverB?.img || "");

  for (let i=0;i<3;i++){
    applyJudge(i, state.judges[i] || {}, state.driverA?.name || "Driver A", state.driverB?.name || "Driver B");
  }
  markWinnerIfMajority(state);
});
