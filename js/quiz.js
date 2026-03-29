let currentQuizSection = "hard";
let currentQuizSet = 1;
let quiz = [];
let qIndex = 0;
let score = 0;
const MAX_QUESTIONS = 10;

function initQuizPage() {
  const sectionSelect = document.getElementById("quizSection");
  const setSelect = document.getElementById("quizSetSelect");
  const modeGrid = document.getElementById("quizModeGrid");
  if (!sectionSelect || !setSelect || !modeGrid) return;

  sectionSelect.innerHTML = QUIZ_SECTIONS.map(section => `<option value="${section.id}">${section.label}</option>`).join("");
  setSelect.innerHTML = Array.from({ length: 6 }, (_, i) => `<option value="${i + 1}">Set ${i + 1}</option>`).join("");

  modeGrid.innerHTML = "";
  QUIZ_SECTIONS.forEach(section => {
    const button = document.createElement("button");
    button.innerHTML = `<strong>${section.label}</strong><br><span class="muted">${section.subtitle}</span>`;
    button.onclick = () => selectQuizSection(section.id);
    button.dataset.section = section.id;
    modeGrid.appendChild(button);
  });

  sectionSelect.addEventListener("change", e => selectQuizSection(e.target.value));
  setSelect.addEventListener("change", e => {
    currentQuizSet = Number(e.target.value);
    updateQuizMeta();
  });

  selectQuizSection(currentQuizSection);
  resetQuizCard();
}

function selectQuizSection(sectionId) {
  currentQuizSection = sectionId;
  document.getElementById("quizSection").value = sectionId;
  document.querySelectorAll("#quizModeGrid button").forEach(btn => {
    btn.classList.toggle("quiz-mode-active", btn.dataset.section === sectionId);
  });
  updateQuizMeta();
}

function updateQuizMeta() {
  const section = QUIZ_SECTIONS.find(item => item.id === currentQuizSection);
  const meta = document.getElementById("quizMeta");
  if (meta) meta.textContent = `${section.label} • Set ${currentQuizSet} • 10 generated questions`;
}

function resetQuizCard() {
  document.getElementById("quizCard").innerHTML = "Press Start";
  document.getElementById("feedback").textContent = "";
  document.getElementById("quizButtons").innerHTML = "";
  document.getElementById("quizCounter").textContent = "";
  document.getElementById("quizProgressBar").style.width = "0%";
}

function startQuiz() {
  quiz = generateQuestions(currentQuizSection, MAX_QUESTIONS, currentQuizSet);
  qIndex = 0;
  score = 0;
  showQuestion();
}

function restartCurrentQuiz() {
  startQuiz();
}

function nextQuizSet() {
  currentQuizSet = currentQuizSet === 6 ? 1 : currentQuizSet + 1;
  document.getElementById("quizSetSelect").value = String(currentQuizSet);
  updateQuizMeta();
  startQuiz();
}

function generateQuestions(section, count, setNo) {
  const output = [];
  const seen = new Set();

  while (output.length < count) {
    const q = generateQuestion(section, setNo, output.length);
    const key = JSON.stringify({
      prompt: q.prompt,
      answer: q.answer,
      tc: q.trueCount ?? null,
      cards: q.player ? q.player.join("|") + q.dealer : (q.cards || []).join("|")
    });
    if (seen.has(key)) continue;
    seen.add(key);
    output.push(q);
  }

  return output;
}

function generateQuestion(section, setNo, index) {
  if (section === "mixed") {
    const pool = ["hard", "soft", "pairs", "deviations", "count"];
    return generateQuestion(pool[(index + setNo - 1) % pool.length], setNo, index);
  }

  if (section === "count") {
    return generateCountQuestion(setNo, index);
  }

  if (section === "deviations") {
    return generateDeviationQuestion(setNo, index);
  }

  return generateStrategyQuestion(section, setNo, index);
}

function randomStrategyHand(section) {
  let player = [];
  let dealer = createRandomCard();
  let valid = false;

  while (!valid) {
    if (section === "hard") {
      player = [createRandomCard(), createRandomCard()];
      const info = analyzeHand(player);
      valid = player.length === 2 && !info.soft && !isPair(player) && info.total >= 5 && info.total <= 20;
    } else if (section === "soft") {
      const other = ["2", "3", "4", "5", "6", "7", "8", "9"][Math.floor(Math.random() * 8)];
      player = [createCard("ace"), createCard(other)];
      valid = true;
    } else if (section === "pairs") {
      const pairOptions = ["ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "jack", "queen", "king"];
      const rank = pairOptions[Math.floor(Math.random() * pairOptions.length)];
      player = [createCard(rank), createCard(rank)];
      valid = true;
    }
  }

  return { player, dealer };
}

function generateStrategyQuestion(section, setNo, index) {
  let hand;
  let answer;
  do {
    hand = randomStrategyHand(section);
    answer = getRecommendedAction(hand.player, hand.dealer, null, { canDouble: true, canSplit: true });
  } while ((section === "pairs" && !isPair(hand.player)) || (section === "hard" && ["Split"].includes(answer)));

  return {
    type: section,
    prompt: formatHandLabel(hand.player, hand.dealer),
    player: hand.player,
    dealer: hand.dealer,
    answer,
    explanation: buildStrategyExplanation(hand.player, hand.dealer, answer)
  };
}

function generateDeviationQuestion(setNo, index) {
  const entry = DEVIATIONS[(index + setNo - 1) % DEVIATIONS.length];
  const suits = shuffle([...SUITS]);
  const player = [createCard(entry.player[0]), createCard(entry.player[1])];
  const dealer = createCard(entry.dealer);
  const trueCount = entry.compare === ">="
    ? entry.index + ((index + setNo) % 3)
    : entry.index - 1 - ((index + setNo) % 2);
  const answer = getRecommendedAction(player, dealer, trueCount, { canDouble: true, canSplit: true });

  return {
    type: "deviations",
    prompt: `${entry.hand} at TC ${trueCount >= 0 ? "+" : ""}${trueCount}`,
    player,
    dealer,
    trueCount,
    answer,
    explanation: entry.note
  };
}

function generateCountQuestion(setNo, index) {
  const length = 3 + ((index + setNo) % 4);
  let cards = [];
  let running = 0;

  while (cards.length === 0 || running < -3 || running > 3) {
    cards = Array.from({ length }, () => createRandomCard());
    running = cards.reduce((sum, card) => sum + getHiLoValue(card), 0);
  }

  const options = shuffle([-3, -2, -1, 0, 1, 2, 3]).slice(0, 4);
  if (!options.includes(running)) options[0] = running;

  return {
    type: "count",
    prompt: "What is the running count for these cards?",
    cards,
    answer: running,
    options: shuffle(options),
    explanation: `Low cards 2-6 are +1. Tens and aces are -1. 7-9 are 0.`
  };
}

function buildStrategyExplanation(player, dealer, answer) {
  const info = analyzeHand(player);
  const dealerVal = formatDealerValue(dealerUpValue(dealer));
  if (answer === "Split") return `This pair plays best as a split against dealer ${dealerVal}.`;
  if (answer === "Double") return `This is a value double against dealer ${dealerVal} on your first decision.`;
  if (answer === "Stand") return `Standing keeps the dealer under pressure with your ${info.soft ? "soft" : "hard"} ${info.total}.`;
  return `Hitting improves your expectation more than standing here.`;
}

function showQuestion() {
  const q = quiz[qIndex];
  const feedback = document.getElementById("feedback");
  feedback.textContent = "";
  feedback.className = "";

  document.getElementById("quizCounter").innerText = `${qIndex + 1}/${quiz.length}`;
  document.getElementById("quizProgressBar").style.width = `${(qIndex / quiz.length) * 100}%`;

  renderQuizPrompt(q);
  renderQuizButtons(q);
}

function renderQuizPrompt(q) {
  const card = document.getElementById("quizCard");
  if (q.type === "count") {
    card.innerHTML = `
      <div class="quiz-layout">
        <div class="center-text muted">${q.prompt}</div>
        <div class="quiz-hand-row">${q.cards.map(c => `<img class="quiz-card-img" src="${cardImage(c)}" alt="${c}">`).join("")}</div>
      </div>`;
    return;
  }

  const tcLine = q.trueCount === undefined ? "" : `<div class="center-text muted">True Count: ${q.trueCount >= 0 ? "+" : ""}${q.trueCount}</div>`;
  card.innerHTML = `
    <div class="quiz-layout">
      <div class="center-text muted">${q.prompt}</div>
      ${tcLine}
      <div>
        <div class="quiz-hand-label center-text">Player</div>
        <div class="quiz-hand-row">${q.player.map(c => `<img class="quiz-card-img" src="${cardImage(c)}" alt="${c}">`).join("")}</div>
      </div>
      <div class="quiz-vs center-text">VS</div>
      <div>
        <div class="quiz-hand-label center-text">Dealer Upcard</div>
        <div class="quiz-hand-row"><img class="quiz-card-img" src="${cardImage(q.dealer)}" alt="${q.dealer}"></div>
      </div>
    </div>`;
}

function renderQuizButtons(q) {
  const btns = document.getElementById("quizButtons");
  btns.innerHTML = "";
  const options = q.type === "count" ? q.options : ["Hit", "Stand", "Double", "Split"];

  options.forEach(option => {
    const b = document.createElement("button");
    b.innerText = option;
    b.onclick = () => answerQuestion(option, q.answer, q.explanation);
    btns.appendChild(b);
  });
}

function answerQuestion(choice, correct, explanation) {
  const fb = document.getElementById("feedback");
  const buttons = Array.from(document.querySelectorAll("#quizButtons button"));
  buttons.forEach(btn => {
    btn.disabled = true;
    if (String(btn.innerText) === String(correct)) btn.classList.add("answer-correct");
    if (String(btn.innerText) === String(choice) && String(choice) !== String(correct)) btn.classList.add("answer-wrong");
  });

  if (String(choice) === String(correct)) {
    fb.innerText = `Correct — ${explanation}`;
    fb.className = "correct";
    score += 1;
  } else {
    fb.innerText = `Incorrect — Correct answer: ${correct}. ${explanation}`;
    fb.className = "incorrect";
  }

  qIndex += 1;
  setTimeout(() => {
    if (qIndex >= quiz.length) {
      showQuizResults();
    } else {
      showQuestion();
    }
  }, 1100);
}

function showQuizResults() {
  document.getElementById("quizProgressBar").style.width = "100%";
  document.getElementById("quizCounter").innerText = `${quiz.length}/${quiz.length}`;
  document.getElementById("quizButtons").innerHTML = "";
  document.getElementById("feedback").className = score >= 8 ? "correct" : "incorrect";
  document.getElementById("feedback").innerText = score >= 8
    ? `Strong round — you scored ${score}/${quiz.length}.`
    : `Round complete — you scored ${score}/${quiz.length}. Restart or move to the next set.`;
  document.getElementById("quizCard").innerHTML = `<div class="quiz-summary">Final Score: ${score}/${quiz.length}</div>`;
}
