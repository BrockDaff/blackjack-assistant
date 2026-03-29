const SUITS = ["clubs", "diamonds", "hearts", "spades"];
const RANKS = ["ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king"];
const HI_LO_VALUES = {
  ace: -1, "2": 1, "3": 1, "4": 1, "5": 1, "6": 1,
  "7": 0, "8": 0, "9": 0, "10": -1, jack: -1, queen: -1, king: -1
};

const QUIZ_SECTIONS = [
  { id: "hard", label: "Hard Totals", subtitle: "2-card hard hands" },
  { id: "soft", label: "Soft Totals", subtitle: "Ace-containing hands" },
  { id: "pairs", label: "Pairs", subtitle: "Split decisions" },
  { id: "deviations", label: "Deviations", subtitle: "Hi-Lo index plays" },
  { id: "count", label: "Hi-Lo Count", subtitle: "Running count drills" },
  { id: "mixed", label: "Mixed Challenge", subtitle: "Everything together" }
];

const DEVIATIONS = [
  { hand: "16 vs 10", player: ["10", "6"], dealer: "10", tc: 0, compare: ">=", index: 0, low: "Hit", high: "Stand", note: "Stand at TC 0 or higher." },
  { hand: "15 vs 10", player: ["10", "5"], dealer: "10", tc: 4, compare: ">=", index: 4, low: "Hit", high: "Stand", note: "Stand at TC +4 or higher." },
  { hand: "12 vs 3", player: ["10", "2"], dealer: "3", tc: 2, compare: ">=", index: 2, low: "Hit", high: "Stand", note: "Stand at TC +2 or higher." },
  { hand: "12 vs 2", player: ["10", "2"], dealer: "2", tc: 3, compare: ">=", index: 3, low: "Hit", high: "Stand", note: "Stand at TC +3 or higher." },
  { hand: "10 vs 10", player: ["6", "4"], dealer: "10", tc: 4, compare: ">=", index: 4, low: "Hit", high: "Double", note: "Double at TC +4 or higher." },
  { hand: "10 vs A", player: ["7", "3"], dealer: "ace", tc: 4, compare: ">=", index: 4, low: "Hit", high: "Double", note: "Double at TC +4 or higher." },
  { hand: "11 vs A", player: ["5", "6"], dealer: "ace", tc: 1, compare: ">=", index: 1, low: "Hit", high: "Double", note: "Double at TC +1 or higher." },
  { hand: "9 vs 2", player: ["4", "5"], dealer: "2", tc: 1, compare: ">=", index: 1, low: "Hit", high: "Double", note: "Double at TC +1 or higher." },
  { hand: "9 vs 7", player: ["4", "5"], dealer: "7", tc: 3, compare: ">=", index: 3, low: "Hit", high: "Double", note: "Double at TC +3 or higher." },
  { hand: "16 vs 9", player: ["10", "6"], dealer: "9", tc: 5, compare: ">=", index: 5, low: "Hit", high: "Stand", note: "Stand at TC +5 or higher." },
  { hand: "13 vs 2", player: ["10", "3"], dealer: "2", tc: -1, compare: "<", index: -1, low: "Stand", high: "Hit", note: "Hit below TC -1, otherwise stand." }
];

function rankToLabel(rank) {
  if (["jack", "queen", "king"].includes(rank)) return "10";
  if (rank === "ace") return "A";
  return rank;
}

function buildCard(rank, suit) {
  return `${rank}_of_${suit}`;
}

function getCardRank(card) {
  return card.split("_of_")[0];
}

function cardImage(card) {
  return `cards/${card}.png`;
}

function getHiLoValue(card) {
  return HI_LO_VALUES[getCardRank(card)] ?? 0;
}

function getCardNumericValue(card) {
  const rank = getCardRank(card);
  if (rank === "ace") return 11;
  if (["jack", "queen", "king"].includes(rank)) return 10;
  return Number(rank);
}

function analyzeHand(cards) {
  let total = 0;
  let aces = 0;

  cards.forEach(card => {
    const rank = getCardRank(card);
    if (rank === "ace") {
      aces += 1;
      total += 11;
    } else if (["jack", "queen", "king"].includes(rank)) {
      total += 10;
    } else {
      total += Number(rank);
    }
  });

  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }

  return {
    total,
    soft: aces > 0,
    blackjack: cards.length === 2 && total === 21,
    busted: total > 21
  };
}

function dealerUpValue(card) {
  const rank = getCardRank(card);
  if (rank === "ace") return 11;
  if (["jack", "queen", "king"].includes(rank)) return 10;
  return Number(rank);
}

function isPair(cards) {
  if (cards.length !== 2) return false;
  return getCardNumericValue(cards[0]) === getCardNumericValue(cards[1]);
}

function pairRank(cards) {
  if (!isPair(cards)) return null;
  const rank = getCardRank(cards[0]);
  return rankToLabel(rank);
}

function randomSuit() {
  return SUITS[Math.floor(Math.random() * SUITS.length)];
}

function createCard(rank) {
  return buildCard(rank, randomSuit());
}

function createRandomCard() {
  return createCard(RANKS[Math.floor(Math.random() * RANKS.length)]);
}

function formatDealerValue(val) {
  return val === 11 ? "A" : String(val);
}

function formatHandLabel(cards, dealerCard) {
  const info = analyzeHand(cards);
  const dealerLabel = formatDealerValue(dealerUpValue(dealerCard));

  if (isPair(cards)) {
    const p = pairRank(cards);
    return `${p},${p} vs ${dealerLabel}`;
  }

  if (info.soft && cards.length === 2) {
    const other = cards.map(getCardRank).filter(rank => rank !== "ace")[0] || "ace";
    return `A,${rankToLabel(other)} vs ${dealerLabel}`;
  }

  return `${info.total} vs ${dealerLabel}`;
}

function basicStrategyAction(playerCards, dealerCard, options = {}) {
  const { canDouble = true, canSplit = true } = options;
  const info = analyzeHand(playerCards);
  const dealer = dealerUpValue(dealerCard);
  const total = info.total;

  if (canSplit && isPair(playerCards)) {
    const pair = pairRank(playerCards);
    if (pair === "A" || pair === "8") return "Split";
    if (pair === "10") return "Stand";
    if (pair === "9") return ([2, 3, 4, 5, 6, 8, 9].includes(dealer)) ? "Split" : "Stand";
    if (pair === "7") return ([2, 3, 4, 5, 6, 7].includes(dealer)) ? "Split" : "Hit";
    if (pair === "6") return ([2, 3, 4, 5, 6].includes(dealer)) ? "Split" : "Hit";
    if (pair === "5") {
      if (canDouble && dealer >= 2 && dealer <= 9) return "Double";
      return "Hit";
    }
    if (pair === "4") return ([5, 6].includes(dealer)) ? "Split" : "Hit";
    if (pair === "3" || pair === "2") return ([2, 3, 4, 5, 6, 7].includes(dealer)) ? "Split" : "Hit";
  }

  if (info.soft && playerCards.length === 2) {
    if (total >= 19) return "Stand";
    if (total === 18) {
      if (canDouble && [3, 4, 5, 6].includes(dealer)) return "Double";
      if ([2, 7, 8].includes(dealer)) return "Stand";
      return "Hit";
    }
    if (total === 17) return (canDouble && [3, 4, 5, 6].includes(dealer)) ? "Double" : "Hit";
    if (total === 16 || total === 15) return (canDouble && [4, 5, 6].includes(dealer)) ? "Double" : "Hit";
    if (total === 14 || total === 13) return (canDouble && [5, 6].includes(dealer)) ? "Double" : "Hit";
    return "Hit";
  }

  if (total >= 17) return "Stand";
  if (total >= 13 && total <= 16) return (dealer >= 2 && dealer <= 6) ? "Stand" : "Hit";
  if (total === 12) return (dealer >= 4 && dealer <= 6) ? "Stand" : "Hit";
  if (total === 11) return canDouble ? "Double" : "Hit";
  if (total === 10) return (dealer >= 2 && dealer <= 9) ? (canDouble ? "Double" : "Hit") : "Hit";
  if (total === 9) return (dealer >= 3 && dealer <= 6) ? (canDouble ? "Double" : "Hit") : "Hit";
  return "Hit";
}

function getDeviationForHand(playerCards, dealerCard, trueCount) {
  const label = formatHandLabel(playerCards, dealerCard);
  const entry = DEVIATIONS.find(item => item.hand === label);
  if (!entry) return null;
  const meets = entry.compare === ">=" ? trueCount >= entry.index : trueCount < entry.index;
  return {
    ...entry,
    action: meets ? entry.high : entry.low,
    triggered: meets
  };
}

function getRecommendedAction(playerCards, dealerCard, trueCount = null, options = {}) {
  const deviation = trueCount === null ? null : getDeviationForHand(playerCards, dealerCard, trueCount);
  if (deviation) return deviation.action;
  return basicStrategyAction(playerCards, dealerCard, options);
}

function createShoe(decks = 6) {
  const cards = [];
  for (let d = 0; d < decks; d += 1) {
    RANKS.forEach(rank => {
      SUITS.forEach(suit => cards.push(buildCard(rank, suit)));
    });
  }
  return shuffle(cards);
}

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function actionClass(action) {
  const map = {
    "Hit": "action-hit",
    "Stand": "action-stand",
    "Double": "action-double",
    "Split": "action-split"
  };
  return map[action] || "";
}

function renderStrategy() {
  const el = document.getElementById("strategyContent");
  if (!el) return;

  const dealerHeaders = [2, 3, 4, 5, 6, 7, 8, 9, 10, "A"];

  function makeTable(title, rows) {
    const section = document.createElement("div");
    const heading = document.createElement("h3");
    heading.textContent = title;
    section.appendChild(heading);

    const table = document.createElement("table");
    const head = document.createElement("tr");
    head.innerHTML = `<th>Hand</th>${dealerHeaders.map(d => `<th>${d}</th>`).join("")}`;
    table.appendChild(head);

    rows.forEach(row => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${row.label}</td>${row.values.map(v => `<td class="${actionClass(v)}">${v}</td>`).join("")}`;
      table.appendChild(tr);
    });

    section.appendChild(table);
    el.appendChild(section);
  }

  el.innerHTML = "";

  const hardRows = [];
  for (let total = 17; total >= 5; total -= 1) {
    const values = dealerHeaders.map(d => {
      const dealerCard = createCard(d === "A" ? "ace" : String(d));
      const player = total === 5 ? [createCard("2"), createCard("3")] : [createCard("10"), createCard(String(Math.max(2, total - 10)))];
      return basicStrategyAction(player, dealerCard, { canDouble: true, canSplit: false });
    });
    hardRows.push({ label: String(total), values });
  }
  makeTable("Hard Totals", hardRows);

  const softBases = [9, 8, 7, 6, 5, 4, 3, 2];
  const softRows = softBases.map(other => {
    const player = [createCard("ace"), createCard(String(other))];
    return {
      label: `A,${other}`,
      values: dealerHeaders.map(d => basicStrategyAction(player, createCard(d === "A" ? "ace" : String(d)), { canDouble: true, canSplit: false }))
    };
  });
  makeTable("Soft Totals", softRows);

  const pairRows = ["A", "10", "9", "8", "7", "6", "5", "4", "3", "2"].map(p => {
    const rank = p === "A" ? "ace" : p;
    const player = [createCard(rank), createCard(rank)];
    return {
      label: `${p},${p}`,
      values: dealerHeaders.map(d => basicStrategyAction(player, createCard(d === "A" ? "ace" : String(d)), { canDouble: true, canSplit: true }))
    };
  });
  makeTable("Pairs", pairRows);

  const devHeading = document.createElement("h3");
  devHeading.textContent = "Hi-Lo Deviations";
  el.appendChild(devHeading);
  const devTable = document.createElement("table");
  devTable.innerHTML = "<tr><th>Hand</th><th>Below Index</th><th>At / Beyond Index</th><th>Index</th><th>Note</th></tr>";
  DEVIATIONS.forEach(item => {
    const tr = document.createElement("tr");
    tr.className = "deviation";
    tr.innerHTML = `<td>${item.hand}</td><td class="${actionClass(item.low)}">${item.low}</td><td class="${actionClass(item.high)}">${item.high}</td><td>${item.index}</td><td>${item.note}</td>`;
    devTable.appendChild(tr);
  });
  el.appendChild(devTable);
}
