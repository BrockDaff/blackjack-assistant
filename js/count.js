let running = 0;
let decks = 6;
let cardsSeen = 0;
let penHistory = [];

function setDecks() {
  decks = Number(document.getElementById("deckSelect").value);
  updateCounts();
}

function resetAvgPen() {
  penHistory = [];
  document.getElementById("avgPen").innerText = "0%";
}

function card(val) {
  running += val;
  cardsSeen++;
  updateCounts();
}

function newShoe() {
  running = 0;
  cardsSeen = 0;
  updateCounts();
}

function updateCounts() {
  document.getElementById("running").innerText = running;
  document.getElementById("true").innerText = "True Count: " + (running / decks).toFixed(1);

  const pen = Math.min(100, (cardsSeen / (decks * 52)) * 100);
  document.getElementById("pen").innerText = pen.toFixed(0) + "%";

  penHistory.push(pen);
  const avg = penHistory.reduce((a,b)=>a+b,0)/penHistory.length;
  document.getElementById("avgPen").innerText = avg.toFixed(0) + "%";

  updateCheatSheet();
}

function updateCheatSheet() {
  const tc = running / decks;
  let tip = "Play basic strategy.";
  if(tc>=3) tip = "High TC: Stand 16 vs 10.";
  if(tc>=4) tip = "Very high TC: Stand 15 vs 10.";
  document.getElementById("tip").innerText = tip;
}
