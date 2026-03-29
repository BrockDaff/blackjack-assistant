const SIM_DECKS = 6;

let simState = {
  chips: 1000,
  baseBet: 25,
  currentBet: 25,
  shoe: [],
  cardsSeen: 0,
  runningCount: 0,
  hands: [],
  dealer: [],
  activeHandIndex: 0,
  roundActive: false,
  roundSettled: false,
  dealing: false,
  stats: {
    handsPlayed: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
    blackjacks: 0,
    correctMoves: 0,
    incorrectMoves: 0
  }
};

function initSimulator() {
  const betSelect = document.getElementById("betSelect");
  const chipStartSelect = document.getElementById("chipStartSelect");
  if (!betSelect || !chipStartSelect) return;

  if (!simState.shoe.length) resetSimulatorShoe();

  simState.baseBet = Number(betSelect.value);
  if (!simState.roundActive) simState.currentBet = simState.baseBet;
  if (!simState.chips) simState.chips = Number(chipStartSelect.value);

  betSelect.onchange = () => {
    simState.baseBet = Number(betSelect.value);
    if (!simState.roundActive) simState.currentBet = simState.baseBet;
    updateSimulatorUI(simState.roundSettled);
  };

  chipStartSelect.onchange = () => {
    if (!simState.roundActive) {
      simState.chips = Number(chipStartSelect.value);
      updateSimulatorUI(simState.roundSettled);
    }
  };

  setSimRoundState(simState.roundActive ? "Round in progress." : "Waiting for next hand.");
  updateSimulatorUI(simState.roundSettled);
}

function resetSimulatorShoe() {
  simState.shoe = createShoe(SIM_DECKS);
  simState.cardsSeen = 0;
  simState.runningCount = 0;
}

function drawSimCard() {
  if (simState.shoe.length < 40) resetSimulatorShoe();
  const card = simState.shoe.pop();
  simState.cardsSeen += 1;
  simState.runningCount += getHiLoValue(card);
  return card;
}

function simDecksRemaining() {
  const cardsRemaining = Math.max(1, SIM_DECKS * 52 - simState.cardsSeen);
  return Math.max(0.25, cardsRemaining / 52);
}

function simTrueCount() {
  return simState.runningCount / simDecksRemaining();
}

function makeHand(cards = [], bet = simState.baseBet) {
  return {
    cards,
    bet,
    finished: false,
    result: "",
    doubled: false,
    busted: false,
    openingAdvice: "",
    openingAdviceFollowed: null,
    firstDecisionMade: false
  };
}

function getCurrentHand() {
  return simState.hands[simState.activeHandIndex] || null;
}

function cardFallbackLabel(card) {
  const rank = getCardRank(card);
  if (rank === "ace") return "A";
  if (rank === "jack") return "J";
  if (rank === "queen") return "Q";
  if (rank === "king") return "K";
  return rank;
}

function renderCardImg(card, animated = false) {
  const cls = "quiz-card-img" + (animated ? " sim-anim-card" : "");
  const fallback = `<div class=&quot;${cls}&quot; style=&quot;display:flex;align-items:center;justify-content:center;color:#111;font-weight:700;&quot;>${cardFallbackLabel(card)}</div>`;
  return `<img class="${cls}" src="${cardImage(card)}" alt="${card}" onerror="this.outerHTML='${fallback}'">`;
}

function renderHiddenCard(animated = false) {
  const cls = "quiz-card-img" + (animated ? " sim-anim-card" : "");
  return `<div class="${cls}" style="display:flex;align-items:center;justify-content:center;background:#2b2b2b;color:#fff;">?</div>`;
}

function setSimCoach(text, tone = null) {
  const el = document.getElementById("simCoachText");
  if (!el) return;
  el.textContent = text;
  el.className = tone === true ? "correct" : tone === false ? "incorrect" : "";
}

function setSimResult(text) {
  const el = document.getElementById("simResultText");
  if (el) el.textContent = text;
}

function setSimRoundState(text) {
  const el = document.getElementById("simRoundState");
  if (el) el.textContent = text;
}

function canSplitCurrentHand() {
  const hand = getCurrentHand();
  return Boolean(
    hand &&
    hand.cards.length === 2 &&
    isPair(hand.cards) &&
    simState.hands.length === 1 &&
    simState.chips >= hand.bet
  );
}

function recommendedActionForHand(hand) {
  return getRecommendedAction(
    hand.cards,
    simState.dealer[0],
    Math.trunc(simTrueCount()),
    {
      canDouble: true,
      canSplit: canSplitCurrentHand()
    }
  );
}

function updateSimulatorUI(revealDealer = false, animatedCards = {}) {
  if (!document.getElementById("simChips")) return;

  document.getElementById("simChips").textContent = String(simState.chips);
  document.getElementById("simCurrentBet").textContent = String(simState.currentBet);
  document.getElementById("simRunningCount").textContent = String(simState.runningCount);
  document.getElementById("simTrueCount").textContent = simTrueCount().toFixed(1);

  const dealerCardsEl = document.getElementById("dealerCards");
  const dealerTotalEl = document.getElementById("dealerTotal");
  const playerHandsEl = document.getElementById("playerHandsContainer");

  const dealerShown = revealDealer || simState.roundSettled
    ? simState.dealer
    : simState.dealer.map((card, i) => (i === 1 ? "hidden" : card));

  dealerCardsEl.innerHTML = dealerShown.map((card, i) => {
    const animated = animatedCards.dealer === i;
    return card === "hidden" ? renderHiddenCard(animated) : renderCardImg(card, animated);
  }).join("");

  if (!simState.dealer.length) {
    dealerTotalEl.textContent = "Total: 0";
  } else if (revealDealer || simState.roundSettled) {
    dealerTotalEl.textContent = "Total: " + analyzeHand(simState.dealer).total;
  } else {
    dealerTotalEl.textContent = "Showing: " + formatDealerValue(dealerUpValue(simState.dealer[0]));
  }

  playerHandsEl.innerHTML = simState.hands.map((hand, handIndex) => {
    const info = analyzeHand(hand.cards);
    const activeClass = handIndex === simState.activeHandIndex && simState.roundActive && !hand.finished ? " active-hand" : "";
    const label = simState.hands.length > 1 ? "Hand " + (handIndex + 1) : "Player";
    const tags = [];
    if (hand.finished && hand.result) tags.push(hand.result);
    else if (hand.doubled) tags.push("Doubled");
    const suffix = tags.length ? " • " + tags.join(" • ") : "";
    const cardsHtml = hand.cards.map((card, i) => {
      const animated = animatedCards["hand" + handIndex] === i;
      return renderCardImg(card, animated);
    }).join("");

    return `
      <div class="player-hand-panel${activeClass}">
        <div class="hand-badge">${label}${suffix}</div>
        <div class="quiz-hand-row sim-hand-row">${cardsHtml}</div>
        <div class="sim-total">Total: ${info.total}</div>
      </div>
    `;
  }).join("");

  const canAct = simState.roundActive && !simState.roundSettled && !simState.dealing && simState.hands.length > 0;
  const currentHand = getCurrentHand();

  document.getElementById("hitBtn").disabled = !canAct;
  document.getElementById("standBtn").disabled = !canAct;
  document.getElementById("doubleBtn").disabled = !canAct || !currentHand || currentHand.cards.length !== 2 || simState.chips < currentHand.bet;
  document.getElementById("splitBtn").disabled = !canAct || !canSplitCurrentHand();
  document.getElementById("dealNowBtn").disabled = simState.roundActive || simState.dealing;

  document.getElementById("simHandsPlayed").textContent = String(simState.stats.handsPlayed);
  document.getElementById("simWins").textContent = String(simState.stats.wins);
  document.getElementById("simLosses").textContent = String(simState.stats.losses);
  document.getElementById("simPushes").textContent = String(simState.stats.pushes);
  document.getElementById("simBlackjacks").textContent = String(simState.stats.blackjacks);
  document.getElementById("simCorrectMoves").textContent = String(simState.stats.correctMoves);
  document.getElementById("simIncorrectMoves").textContent = String(simState.stats.incorrectMoves);
  const totalDecisions = simState.stats.correctMoves + simState.stats.incorrectMoves;
  document.getElementById("simAccuracy").textContent = totalDecisions
    ? Math.round((simState.stats.correctMoves / totalDecisions) * 100) + "%"
    : "0%";
}

function markDecision(hand, action) {
  if (!hand || hand.firstDecisionMade) return;
  if (!hand.openingAdvice) hand.openingAdvice = recommendedActionForHand(hand);

  hand.firstDecisionMade = true;
  const correct = action === hand.openingAdvice;
  hand.openingAdviceFollowed = correct;

  if (correct) {
    simState.stats.correctMoves += 1;
    setSimCoach("Correct move. Best play here was " + action + ".", true);
  } else {
    simState.stats.incorrectMoves += 1;
    setSimCoach("Not the best move. Basic strategy preferred " + hand.openingAdvice + " here.", false);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function animatedDealCard(target, handIndex = 0) {
  simState.dealing = true;
  const card = drawSimCard();

  if (target === "dealer") {
    simState.dealer.push(card);
    updateSimulatorUI(false, { dealer: simState.dealer.length - 1 });
  } else {
    simState.hands[handIndex].cards.push(card);
    updateSimulatorUI(false, { ["hand" + handIndex]: simState.hands[handIndex].cards.length - 1 });
  }

  await sleep(180);
  simState.dealing = false;
  return card;
}

async function startSimulatorHand() {
  if (simState.roundActive || simState.dealing) return;

  const selectedBet = Number(document.getElementById("betSelect").value);
  if (selectedBet > simState.chips) {
    setSimCoach("You do not have enough chips for that bet.", false);
    return;
  }

  simState.baseBet = selectedBet;
  simState.currentBet = selectedBet;
  simState.hands = [makeHand([], selectedBet)];
  simState.dealer = [];
  simState.activeHandIndex = 0;
  simState.roundActive = true;
  simState.roundSettled = false;

  setSimRoundState("Dealing cards...");
  setSimResult("Round in progress.");
  setSimCoach("Cards are on the way.");
  updateSimulatorUI(false);

  await animatedDealCard("player", 0);
  await animatedDealCard("dealer");
  await animatedDealCard("player", 0);
  await animatedDealCard("dealer");

  const hand = getCurrentHand();
  hand.openingAdvice = recommendedActionForHand(hand);
  setSimCoach("Best opening move: " + hand.openingAdvice + ".", null);
  setSimRoundState("Round in progress.");

  const playerInfo = analyzeHand(hand.cards);
  const dealerInfo = analyzeHand(simState.dealer);

  if (playerInfo.blackjack || dealerInfo.blackjack) {
    settleImmediateBlackjack();
    return;
  }

  updateSimulatorUI(false);
}

function settleImmediateBlackjack() {
  const hand = getCurrentHand();
  const playerInfo = analyzeHand(hand.cards);
  const dealerInfo = analyzeHand(simState.dealer);

  simState.roundActive = false;
  simState.roundSettled = true;
  simState.stats.handsPlayed += 1;

  if (playerInfo.blackjack && dealerInfo.blackjack) {
    hand.result = "Push";
    simState.stats.pushes += 1;
    setSimResult("Push. Both player and dealer have blackjack.");
    setSimCoach("Natural blackjack. Nice hand.", true);
  } else if (playerInfo.blackjack) {
    const win = Math.floor(hand.bet * 1.5);
    simState.chips += win;
    hand.result = "Blackjack";
    simState.stats.wins += 1;
    simState.stats.blackjacks += 1;
    setSimResult("Blackjack! You win " + win + " chips.");
    setSimCoach("Perfect result. Blackjack paid 3:2.", true);
  } else {
    simState.chips -= hand.bet;
    hand.result = "Dealer Blackjack";
    simState.stats.losses += 1;
    setSimResult("Dealer blackjack. You lose " + hand.bet + " chips.");
    setSimCoach("Dealer showed down blackjack. Onto the next hand.", false);
  }

  setSimRoundState("Hand complete.");
  updateSimulatorUI(true);
}

async function simHit() {
  const hand = getCurrentHand();
  if (!simState.roundActive || !hand || simState.dealing) return;

  if (!hand.firstDecisionMade) markDecision(hand, "Hit");
  await animatedDealCard("player", simState.activeHandIndex);

  const info = analyzeHand(hand.cards);
  if (info.busted) {
    hand.busted = true;
    hand.finished = true;
    hand.result = "Bust";
    setSimCoach("Bust. Opening best move was " + hand.openingAdvice + ".", false);
    advanceHandOrResolve();
  } else {
    updateSimulatorUI(false);
  }
}

function simStand() {
  const hand = getCurrentHand();
  if (!simState.roundActive || !hand || simState.dealing) return;

  if (!hand.firstDecisionMade) markDecision(hand, "Stand");
  hand.finished = true;
  hand.result = "Stand";
  advanceHandOrResolve();
}

async function simDouble() {
  const hand = getCurrentHand();
  if (!simState.roundActive || !hand || simState.dealing) return;
  if (hand.cards.length !== 2 || simState.chips < hand.bet) return;

  if (!hand.firstDecisionMade) markDecision(hand, "Double");
  hand.bet *= 2;
  simState.currentBet = hand.bet;
  hand.doubled = true;

  await animatedDealCard("player", simState.activeHandIndex);
  const info = analyzeHand(hand.cards);

  hand.finished = true;
  if (info.busted) {
    hand.busted = true;
    hand.result = "Double Bust";
    setSimCoach("Double and bust. Best opening move was " + hand.openingAdvice + ".", false);
  } else {
    hand.result = "Double";
  }

  advanceHandOrResolve();
}

async function simSplit() {
  const hand = getCurrentHand();
  if (!simState.roundActive || !hand || simState.dealing || !canSplitCurrentHand()) return;

  if (!hand.firstDecisionMade) markDecision(hand, "Split");

  const first = makeHand([hand.cards[0]], hand.bet);
  const second = makeHand([hand.cards[1]], hand.bet);
  simState.hands = [first, second];
  simState.activeHandIndex = 0;

  updateSimulatorUI(false);
  await animatedDealCard("player", 0);
  await animatedDealCard("player", 1);

  simState.hands[0].openingAdvice = recommendedActionForHand(simState.hands[0]);
  simState.hands[1].openingAdvice = recommendedActionForHand(simState.hands[1]);
  setSimCoach("Split completed. Playing Hand 1 first.", true);
  updateSimulatorUI(false);
}

function advanceHandOrResolve() {
  const nextIndex = simState.hands.findIndex((hand, idx) => idx > simState.activeHandIndex && !hand.finished);
  if (nextIndex !== -1) {
    simState.activeHandIndex = nextIndex;
    const nextHand = getCurrentHand();
    if (!nextHand.openingAdvice) nextHand.openingAdvice = recommendedActionForHand(nextHand);
    setSimCoach("Now playing Hand " + (simState.activeHandIndex + 1) + ". Best opening move: " + nextHand.openingAdvice + ".", null);
    updateSimulatorUI(false);
    return;
  }
  resolveDealerAndSettle();
}

async function resolveDealerAndSettle() {
  simState.dealing = true;
  setSimRoundState("Dealer playing out the hand...");
  updateSimulatorUI(true);

  while (analyzeHand(simState.dealer).total < 17) {
    const card = drawSimCard();
    simState.dealer.push(card);
    updateSimulatorUI(true, { dealer: simState.dealer.length - 1 });
    await sleep(200);
  }

  simState.dealing = false;
  simState.roundActive = false;
  simState.roundSettled = true;
  simState.stats.handsPlayed += 1;

  const dealerInfo = analyzeHand(simState.dealer);
  const resultLines = [];
  let incorrectUsed = false;
  let correctUsed = false;

  simState.hands.forEach((hand, index) => {
    const info = analyzeHand(hand.cards);
    if (hand.openingAdviceFollowed === false) incorrectUsed = true;
    if (hand.openingAdviceFollowed === true) correctUsed = true;

    if (info.busted) {
      simState.chips -= hand.bet;
      simState.stats.losses += 1;
      hand.result = "Bust";
      resultLines.push("Hand " + (index + 1) + ": busted and lost " + hand.bet + " chips.");
      return;
    }

    if (dealerInfo.busted) {
      simState.chips += hand.bet;
      simState.stats.wins += 1;
      hand.result = "Win";
      resultLines.push("Hand " + (index + 1) + ": dealer busted, won " + hand.bet + " chips.");
      return;
    }

    if (info.total > dealerInfo.total) {
      simState.chips += hand.bet;
      simState.stats.wins += 1;
      hand.result = "Win";
      resultLines.push("Hand " + (index + 1) + ": won " + hand.bet + " chips.");
      return;
    }

    if (info.total < dealerInfo.total) {
      simState.chips -= hand.bet;
      simState.stats.losses += 1;
      hand.result = "Loss";
      resultLines.push("Hand " + (index + 1) + ": lost " + hand.bet + " chips.");
      return;
    }

    simState.stats.pushes += 1;
    hand.result = "Push";
    resultLines.push("Hand " + (index + 1) + ": push.");
  });

  if (incorrectUsed) {
    const missed = simState.hands.find(hand => hand.openingAdviceFollowed === false);
    setSimCoach("Round complete. At least one opening decision missed basic strategy. Key correction: " + missed.openingAdvice + ".", false);
  } else if (correctUsed) {
    setSimCoach("Round complete. Your opening decisions matched basic strategy.", true);
  } else {
    setSimCoach("Hand complete.");
  }

  setSimResult(resultLines.join(" "));
  setSimRoundState("Hand complete.");
  simState.currentBet = simState.baseBet;
  updateSimulatorUI(true);
}

function resetSimulatorChips() {
  simState.chips = Number(document.getElementById("chipStartSelect").value);
  simState.baseBet = Number(document.getElementById("betSelect").value);
  simState.currentBet = simState.baseBet;
  simState.hands = [];
  simState.dealer = [];
  simState.activeHandIndex = 0;
  simState.roundActive = false;
  simState.roundSettled = false;
  simState.dealing = false;
  resetSimulatorShoe();
  setSimCoach("Chips reset. Press Deal Now to start a new round.");
  setSimResult("No hand played yet.");
  setSimRoundState("Waiting for next hand.");
  updateSimulatorUI(false);
}

function resetSimulatorSession() {
  simState.stats = {
    handsPlayed: 0,
    wins: 0,
    losses: 0,
    pushes: 0,
    blackjacks: 0,
    correctMoves: 0,
    incorrectMoves: 0
  };
  setSimCoach("Session stats reset.");
  updateSimulatorUI(simState.roundSettled);
}
