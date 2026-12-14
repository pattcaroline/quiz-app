const BASE_URL = import.meta.env.BASE_URL;

const themeCheckbox = document.getElementById("theme-checkbox");
const themeHeaderContainer = document.getElementById("questions-theme");
const subjectFieldset = document.getElementById("subject-theme-fieldset");
const questionContainer = document.getElementById("question__container");
const answerOptionsFieldset = document.getElementById("answer-options");
const progress = document.getElementById("progress-bar");
const missingAnswer = document.getElementById("missing-answer");
const scoreContainer = document.getElementById("score__container");
const scoreCorrect = document.getElementById("score-correct");

const submitBtn = document.getElementById("submit-btn");
const nextQuestionBtn = document.getElementById("next-question-btn");
const playAgainBtn = document.getElementById("play-again-btn");

const screens = {
  welcome: document.getElementById("welcome"),
  questions: document.getElementById("questions"),
  score: document.getElementById("score"),
};

// STATE - changes while the app runs
let loadedQuizzes = [];
let currentQuiz = null;
let currentIndex = 0;
let score = 0;
let correctAnswerIndex = -1;
let userAnswer = null;
let isSubmitted = false;

missingAnswer.hidden = true;

/* ====================
   LIGHT and DARK THEME 
   ==================== */
function setTheme(theme) {
  if (theme === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    themeCheckbox.checked = true; // Moves slider to the right
  } else {
    document.documentElement.setAttribute("data-theme", "light");
    themeCheckbox.checked = false; //Moves slider to the left
  }
}

themeCheckbox.addEventListener("change", (e) => {
  const newTheme = e.target.checked ? "dark" : "light";
  setTheme(newTheme);
});

// Displaying Welcome Screen

function showScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.hidden = key !== name;
  });
}

// Loading data from data.json to populate markup on welcome page
async function loadData() {
  try {
    const response = await fetch(`${BASE_URL}data.json`);
    if (!response.ok) {
      throw new Error(`Error loading file! Status: ${response.status}`);
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.log("Failed to fetch data: ", error.message);
    return { quizzes: [] };
  }
}

async function init() {
  const { quizzes } = await loadData();
  loadedQuizzes = quizzes;

  renderSubjects(quizzes);

  subjectFieldset.addEventListener("change", handleSubjectSelected);
}

// Render all Subjects on Welcome screen
function renderSubjects(quizzes) {
  subjectFieldset.insertAdjacentHTML(
    "beforeend",
    quizzes
      .map((quiz) => {
        const name = quiz.title.toLowerCase();
        return `
      <label class="subject__item">
        <input type="radio" name="subject" value="${name}" />
        <div class="subject-icon__container ${name}">
          <img src="${BASE_URL}${quiz.icon}" alt=""/>
            
        </div>
        <span class="preset-4">${quiz.title}</span>
      </label>
    `;
      })
      .join(""),
  );
}

// Welcome page -> Handling THEME clicked by USER
function handleSubjectSelected(e) {
  if (e.target.type !== "radio") return;
  startQuiz(e.target.value);
}

// Questions page -> Handling OPTION chosen by USER from ANSWERS displayed
function handleOptionSelected(e) {
  if (isSubmitted || e.target.type !== "radio") return;

  userAnswer = Number(e.target.value);
  missingAnswer.hidden = true;
}

// Render Quiz Header (Icon and Selected Subject)
function renderQuizHeader(quiz, container = themeHeaderContainer) {
  const subject = quiz.title.toLowerCase();

  container.innerHTML = `
    <div class="header__logo">
      <div class="theme-image-bg ${subject}">
          <img src="${BASE_URL}${quiz.icon}" alt="" />
       </div>
      <p class="preset-4">${quiz.title}</p>
    </div>
  `;
}

// Render each Question from Selected Subject on Questions screen

function renderQuestion() {
  const questions = currentQuiz.questions;
  const question = questions[currentIndex];

  questionContainer.querySelector(".question__container--text")?.remove();
  questionContainer.insertAdjacentHTML(
    "afterbegin",
    `
          <div class="question__container--text">
            <span class="preset-6">Question ${currentIndex + 1} of ${questions.length}</span>
            <p class="preset-3 question-phrase"></p>
          </div>`,
  );

  questionContainer.querySelector(".question-phrase").textContent =
    question.question;

  renderOptions(question.options, question.answer);
  renderProgressBar();

  // Reset state for the next question
  userAnswer = null;
  isSubmitted = false;
  answerOptionsFieldset.disabled = false;
  missingAnswer.hidden = true;
}

function renderOptions(options, correctAnswerString) {
  //Remove existing options
  answerOptionsFieldset
    .querySelectorAll(".answer-option__item")
    .forEach((el) => el.remove());

  // Using DocumentFragment to insert all options in one single DOM update
  const fragment = document.createDocumentFragment();

  options.forEach((option, index) => {
    const letter = String.fromCharCode(65 + index);
    const label = document.createElement("label");
    label.className = "answer-option__item";
    label.innerHTML = `
      <input type="radio" name="option" value="${index}" />
      <div class="letter-option">
        <div class="letter-option__bg">
          <p class="preset-4 letter-option__letter">${letter}</p>
        </div>
        <span class="preset-4"></span>
      </div>
      `;

    //Inject the option via textContent
    label.querySelector("span").textContent = option;

    fragment.appendChild(label);
  });

  answerOptionsFieldset.append(fragment);

  correctAnswerIndex = options.indexOf(correctAnswerString);

  // ===> This rendering option won't display the HTML tag inside the answers options
  // answerOptionsFieldset.insertAdjacentHTML(
  //   "afterbegin",
  //   options
  //     .map((option, index) => {
  //       const letter = String.fromCharCode(65 + index);
  //       return `
  //         <label class="answer-option__item">
  //           <input type="radio" name="option" value="${index}" />
  //           <div class="letter-option">
  //             <div class="letter-option__bg">
  //               <p class="preset-4 letter-option__letter">${letter}</p>
  //             </div>
  //             <span class="preset-4">${option}</span>
  //           </div>
  //         </label>`;
  //     })
  //     .join(""),
  // );
}

function startQuiz(subject) {
  currentQuiz = loadedQuizzes.find(
    (quiz) => quiz.title.toLowerCase() === subject,
  );

  currentIndex = 0;

  showScreen("questions");
  renderQuizHeader(currentQuiz);
  renderQuestion();

  isSubmitted = false;

  submitBtn.hidden = false;
  nextQuestionBtn.hidden = true;
}

function renderProgressBar() {
  if (currentIndex < currentQuiz.questions.length) {
    progress.value = currentIndex + 1;
    progress.max = currentQuiz.questions.length;
  }
}

function checkAnswer(userAnswer) {
  const errorIcon = `
      <img
        src="${BASE_URL}assets/images/icon-error.svg"
        alt="incorrect icon"
        class="icon-check"
      />
    `;

  const correctIcon = `
      <img
        src="${BASE_URL}assets/images/icon-correct.svg"
        alt="correct icon"
        class="icon-check"
      />
    `;

  // selecting the label that has the correcAnswerIndex to apply styling
  const correctInputLabel = document
    .querySelector(`input[name="option"][value="${correctAnswerIndex}"]`)
    ?.closest("label");

  if (userAnswer === correctAnswerIndex) {
    score++;

    // Adding CSS styles to the correct label and if incorrect adding style to the userAnswer selected incorrect styling
    correctInputLabel?.classList.add("option-correct");
    correctInputLabel.insertAdjacentHTML("beforeend", correctIcon);
  } else {
    const wrongUserInput = document
      .querySelector(`input[name="option"][value="${userAnswer}"]`)
      ?.closest("label");

    wrongUserInput?.classList.add("option-incorrect");
    wrongUserInput.insertAdjacentHTML("beforeend", errorIcon);

    correctInputLabel.insertAdjacentHTML("beforeend", correctIcon);
  }

  isSubmitted = true;
  answerOptionsFieldset.disabled = true;
}

function renderScore(score) {
  const scoreSubject = document.getElementById("score-subject");
  const scoreTotal = document.getElementById("score-total");

  renderQuizHeader(currentQuiz, scoreSubject);

  scoreCorrect.textContent = score;
  scoreTotal.textContent = `out of ${currentQuiz.questions.length}`;
}

function nextQuestion() {
  if (!isSubmitted) return; //if submitted is false, don't show next question

  const isLastQuestion = currentIndex === currentQuiz.questions.length - 1;

  if (isLastQuestion) {
    renderScore(score);
    showScreen("score");
    return;
  }

  currentIndex++;
  renderQuestion();

  submitBtn.hidden = false;
  nextQuestionBtn.hidden = true;
}

function resetQuiz() {
  currentIndex = 0;
  score = 0;
  userAnswer = null;
  correctAnswerIndex = -1;
  isSubmitted = false;
  submitBtn.hidden = false;
  nextQuestionBtn.hidden = true;
  answerOptionsFieldset.disabled = false;

  // clear any previous user selected subject
  subjectFieldset
    .querySelectorAll('input[name="subject"]')
    .forEach((input) => (input.checked = false));

  // removes all existing child nodes inside themeHeaderContainer
  themeHeaderContainer.replaceChildren();

  showScreen("welcome");
}

// Submit button
submitBtn.addEventListener("click", (e) => {
  // 1. check if user has selected any answer
  if (userAnswer === null) {
    missingAnswer.hidden = false;
    return;
  }

  // 2. check if user clicked submit button
  if (isSubmitted) return;

  // 3. calls function to check if answer is correct or incorrect
  checkAnswer(userAnswer);

  // 4. hide Submit button and show Next Question button
  submitBtn.hidden = true;
  nextQuestionBtn.hidden = false;

  // 5. check if user is at the last question to display correct/ incorrect
  const isLastQuestion = currentIndex === currentQuiz.questions.length - 1;

  nextQuestionBtn.textContent = isLastQuestion
    ? "View Results"
    : "Next Question";
});

nextQuestionBtn.addEventListener("click", nextQuestion);

playAgainBtn.addEventListener("click", resetQuiz);

answerOptionsFieldset.addEventListener("change", handleOptionSelected);

// Calling functions to display Welcome Section & Initialize loadData()

showScreen("welcome");
init();
