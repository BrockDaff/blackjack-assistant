let running = 0;
let decks = 6;
let cardsSeen = 0;
let penHistory = [];

function setDecks() {
  decks = Number(document.getElementById("deckSelect").value);
  newShoe();
}

function resetAvgPen() {
  penHistory = [];
  document.getElementById("avgPen").innerText = "0%";
}

function card(val) {
  running += val;
  cardsSeen += 1;
  updateCounts();
}

function newShoe() {
  running = 0;
  cardsSeen = 0;
  penHistory = [];
  updateCounts();
}

function updateCounts() {
  const cardsRemaining = Math.max(1, decks * 52 - cardsSeen);
  const decksRemaining = Math.max(0.25, cardsRemaining / 52);
  const trueCount = running / decksRemaining;
  const pen = Math.min(100, (cardsSeen / (decks * 52)) * 100);

  document.getElementById("running").innerText = running;
  document.getElementById("true").innerText = "True Count: " + trueCount.toFixed(1);
  document.getElementById("pen").innerText = pen.toFixed(0) + "%";

  penHistory.push(pen);
  const avg = penHistory.reduce((a, b) => a + b, 0) / penHistory.length;
  document.getElementById("avgPen").innerText = avg.toFixed(0) + "%";

  updateCheatSheet();
}

function updateCheatSheet() {
  const cardsRemaining = Math.max(1, decks * 52 - cardsSeen);
  const decksRemaining = Math.max(0.25, cardsRemaining / 52);
  const tc = running / decksRemaining;
  const countMode = document.getElementById("countMode")?.value || "count";
  let tip = "Play basic strategy.";

  if (countMode === "basic") {
    if (tc >= 4) tip = "Count is high. Doubles and stands vs high dealer cards become more profitable.";
    else if (tc >= 2) tip = "Slightly positive shoe. Keep basic strategy solid and watch for index spots.";
    else if (tc <= -2) tip = "Negative shoe. More small cards remain, so avoid forcing marginal aggressive plays.";
  } else {
    if (tc >= 4) tip = "TC +4 or more: stand 15 vs 10, and some 10 / 11 doubles vs dealer 10 or A become correct.";
    else if (tc >= 3) tip = "TC +3 or more: stand 16 vs 10 and double 9 vs 7.";
    else if (tc >= 2) tip = "TC +2 or more: stand 12 vs 3.";
    else if (tc <= -1) tip = "Negative counts weaken high-card deviations. Stick closer to base strategy.";
  }

  document.getElementById("tip").innerText = tip;
}
