let quiz = [];
let qIndex = 0;
let score = 0;
const MAX_QUESTIONS = 10;

function startQuiz() {
  const type = document.getElementById("quizType").value;
  quiz = generateQuestions(type, MAX_QUESTIONS);
  qIndex = 0;
  score = 0;
  showQuestion();
}

function generateQuestions(type, count){
  let pool=[];
  if(type==="deviations") pool=STRATEGY.deviations;
  else pool=Object.entries(STRATEGY[type]);

  return pool.sort(()=>0.5-Math.random()).slice(0,count);
}

function showQuestion(){
  const q = quiz[qIndex];
  document.getElementById("feedback").innerText="";
  document.getElementById("quizCard").innerText=q.hand||q[0];

  const correct = q.dev||q[1];

  document.getElementById("quizCounter").innerText = `${qIndex+1}/${quiz.length}`;

  const btns=document.getElementById("quizButtons");
  btns.innerHTML="";

  ["Hit","Stand","Double","Split"].forEach(a=>{
    const b=document.createElement("button");
    b.innerText=a;
    b.onclick=()=>answer(a,correct);
    btns.appendChild(b);
  });
}

function answer(choice,correct){
  const fb=document.getElementById("feedback");
  if(choice===correct){
    fb.innerText="Correct!";
    fb.className="correct";
    score++;
  } else{
    fb.innerText=`Incorrect — Correct answer: ${correct}`;
    fb.className="incorrect";
  }

  qIndex++;
  setTimeout(()=>{
    if(qIndex>=quiz.length){
      document.getElementById("quizCard").innerText=`Final Score: ${score}/${quiz.length}`;
      document.getElementById("quizButtons").innerHTML="";
      document.getElementById("quizCounter").innerText="";
    } else showQuestion();
  },900);
}
