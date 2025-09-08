// ✅ Updated script.js with dynamic timer durations based on difficulty levels

let streak = 0;
let fastestAnswer = 999;
let questionStartTime = 0;
let correctCount = 0;
let startTime = Date.now();
let tickAudio, tickTockAudio, correctAudio, wrongAudio, levelupSound, clickSound;

// Initialize audio with error handling
try {
    tickAudio = new Audio('sounds/tick.mp3');
    tickTockAudio = new Audio('sounds/tictoc.mp3');
    correctAudio = new Audio('sounds/correct.mp3');
    wrongAudio = new Audio('sounds/wrong.mp3');
    levelupSound = new Audio('sounds/levelup.mp3');
    clickSound = new Audio('sounds/click.mp3');

    tickAudio.loop = true;
    tickTockAudio.loop = true;
} catch (e) {
    console.error("❌ Failed to load audio files. Please ensure audio files exist in 'sounds/' directory.", e);
}

let currentQuestion = 0;
let score = 0;
let questions = [];
let timerInterval;
let timeLeft = 30; // Will be set based on difficulty level
let hintUsed = false; // Initialize hintUsed variable

// Timer durations based on difficulty level
const TIMER_DURATIONS = {
    'easy': 30,
    'medium': 30,
    'hard': 30,
    'extreme': 60,
    'impossible': 120
};

// Get user data from localStorage with proper fallbacks
const level = localStorage.getItem('level') || 'easy';
const subject = localStorage.getItem('subject') || 'math';
const username = localStorage.getItem('username') || 'Anonymous';
const avatar = localStorage.getItem('avatar') || localStorage.getItem('selectedAvatar') || '👤';
const playerLevel = localStorage.getItem("playerLevel") || 0;

// Set initial timer duration based on level
let subj = subject ? subject.toLowerCase() : '';
let lvl = level ? level.toLowerCase() : '';

if (subj === 'math' || subj === 'maths') {
    if (lvl === 'easy') timeLeft = 15;
    else if (lvl === 'medium') timeLeft = 30;
    else if (lvl === 'hard') timeLeft = 45;
    else if (lvl === 'extreme') timeLeft = 60;
    else if (lvl === 'impossible') timeLeft = 120;
} else {
    if (lvl === 'easy') timeLeft = 15;
    else if (lvl === 'medium') timeLeft = 15;
    else if (lvl === 'hard') timeLeft = 15;
    else if (lvl === 'extreme') timeLeft = 30;
    else if (lvl === 'impossible') timeLeft = 45;
}

// Redirect if missing essential data
if (!subject || !username || !level) {
    alert('Session data missing. Redirecting to home page.');
    window.location.href = 'index.html';
}

// Initialize display elements
function initializeDisplay() {
    const displayUsername = document.getElementById('display-username');
    const displayAvatar = document.getElementById('display-avatar');
    const displaySubject = document.getElementById('display-subject');
    const currentLevelEl = document.getElementById('current-level');
    const scoreEl = document.getElementById('score');

    if (displayUsername) displayUsername.innerText = username;
    if (displayAvatar) displayAvatar.innerText = avatar;
    if (displaySubject) displaySubject.innerText = capitalize(subject);
    if (currentLevelEl) currentLevelEl.innerText = capitalize(level);
    if (scoreEl) scoreEl.innerText = '0';

    console.log('✅ Display initialized:', { username, avatar, subject, level, timerDuration: TIMER_DURATIONS[level.toLowerCase()] });
}

function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function applyTheme() {
    const themeColors = {
        math: '#2196f3',
        english: '#4caf50',
        science: '#9c27b0'
    };
    const root = document.documentElement;
    root.style.setProperty('--accent-color', themeColors[subject.toLowerCase()] || '#607d8b');
}

// ✅ Updated loadQuestions function to properly load from JSON files
async function loadQuestions() {
    // Show loading state
    const questionEl = document.getElementById('question');
    const optionsEl = document.getElementById('options');

    if (questionEl) questionEl.textContent = "Loading questions...";
    if (optionsEl) optionsEl.innerHTML = '';

    try {
        const filePath = `data/${subject.toLowerCase()}/${level.toLowerCase()}.json`;
        console.log(`🔄 Loading questions from: ${filePath}`);

        const response = await fetch(filePath);

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status} - Could not load ${filePath}`);
        }

        const data = await response.json();

        // Handle different JSON structures
        questions = Array.isArray(data) ? data : (data.questions || []);

        if (questions.length === 0) {
            throw new Error('No questions found in the file');
        }

        // Shuffle and limit to 10 questions
        shuffleArray(questions);
        questions = questions.slice(0, 10);

        console.log(`✅ Loaded ${questions.length} questions successfully`);

        // Reset question counter and start
        currentQuestion = 0;
        showQuestion();

    } catch (error) {
        console.error("❌ Error loading questions:", error);

        if (questionEl) {
            questionEl.innerHTML = `
                <div style="color: #dc3545; text-align: center;">
                    <h3>❌ Failed to load questions</h3>
                    <p>Could not load questions for <strong>${capitalize(subject)}</strong> - <strong>${capitalize(level)}</strong> level.</p>
                    <p style="font-size: 0.9em;">Please check if the file exists at: <code>data/${subject.toLowerCase()}/${level.toLowerCase()}.json</code></p>
                    <br>
                    <a href="index.html" class="home-button">🏠 Back to Home</a>
                </div>
            `;
        }
    }
}

function showQuestion() {
    clearInterval(timerInterval);
    questionStartTime = Date.now();

    // Stop all sounds before starting a new question
    if (tickAudio) {
        tickAudio.pause();
        tickAudio.currentTime = 0;
    }
    if (tickTockAudio) {
        tickTockAudio.pause();
        tickTockAudio.currentTime = 0;
    }

    // Reset timer based on difficulty level
    let subj = subject ? subject.toLowerCase() : '';
    let lvl = level ? level.toLowerCase() : '';

    if (subj === 'math' || subj === 'maths') {
        if (lvl === 'easy') timeLeft = 15;
        else if (lvl === 'medium') timeLeft = 30;
        else if (lvl === 'hard') timeLeft = 45;
        else if (lvl === 'extreme') timeLeft = 60;
        else if (lvl === 'impossible') timeLeft = 120;
    } else {
        if (lvl === 'easy') timeLeft = 15;
        else if (lvl === 'medium') timeLeft = 15;
        else if (lvl === 'hard') timeLeft = 15;
        else if (lvl === 'extreme') timeLeft = 30;
        else if (lvl === 'impossible') timeLeft = 45;
    }
    const timerText = document.getElementById('timer-text');
    const timerBar = document.getElementById('timer-bar');

    if (timerText) timerText.innerText = `${timeLeft}s`;
    if (timerBar) {
        timerBar.style.width = '100%';
        timerBar.classList.remove('timer-warning'); // Reset timer color
    }

    timerInterval = setInterval(updateTimer, 1000);

    const q = questions[currentQuestion];
    if (!q) {
        console.error("❌ No question found for the current index. Finishing quiz.");
        finishQuiz();
        return;
    }

    // Display question
    const questionEl = document.getElementById('question');
    if (questionEl) {
        questionEl.innerText = q.question;
        speak(q.question);
    }

    // Hide explanation box
    const explanationBox = document.getElementById("explanation-box");
    if (explanationBox) {
        explanationBox.style.display = "none";
        explanationBox.innerText = "";
    }

    // Create option buttons
    const optionsContainer = document.getElementById('options');
    if (optionsContainer) {
        optionsContainer.innerHTML = '';

        q.options.forEach(option => {
            const btn = document.createElement('button');
            btn.innerText = option;
            btn.className = 'option-btn';
            btn.style.opacity = 1;
            btn.disabled = false;
            btn.onclick = () => handleAnswer(btn, q.answer);
            optionsContainer.appendChild(btn);
        });
    }

    // Reset hint button
    const hintButton = document.getElementById('hintButton');
    if (hintButton) {
        hintUsed = false;
        hintButton.disabled = false;
        hintButton.textContent = '💡 Hint';
    }

    updateProgress();
    updateScore();
}

function handleAnswer(selectedButton, correctAnswer) {
    speechSynthesis.cancel();
    clearInterval(timerInterval);

    // Stop audio
    if (tickAudio) {
        tickAudio.pause();
        tickAudio.currentTime = 0;
    }
    if (tickTockAudio) {
        tickTockAudio.pause();
        tickTockAudio.currentTime = 0;
    }

    const selectedText = selectedButton.textContent.trim();
    const isCorrect = selectedText === correctAnswer;

    const responseTime = (Date.now() - questionStartTime) / 1000;
    if (responseTime < fastestAnswer) fastestAnswer = responseTime;

    // Disable all options and highlight correct answer
    const allOptions = document.querySelectorAll("#options button");
    allOptions.forEach(btn => {
        btn.disabled = true;
        if (btn.textContent.trim() === correctAnswer) {
            btn.classList.add("correct");
        }
    });

    if (isCorrect) {
        selectedButton.classList.add("correct");
        score++;
        correctCount++;
        streak++;

        if (correctAudio) correctAudio.play().catch(e => console.log('Audio play failed'));

        // Confetti animation
        if (typeof confetti !== 'undefined') {
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 }
            });
        }
        speak("Correct! Well done!");
    } else {
        selectedButton.classList.add("wrong");
        streak = 0;

        if (wrongAudio) wrongAudio.play().catch(e => console.log('Audio play failed'));
        speak("Oops! That's incorrect.");

        // Show wrong feedback
        const feedbackContainer = document.getElementById('feedback-container');
        if (feedbackContainer) {
            feedbackContainer.innerHTML = '<span class="wrong-feedback" style="color: #dc3545; font-size: 1.5em;">❌</span>';
            setTimeout(() => {
                feedbackContainer.innerHTML = '';
            }, 1000);
        }
    }

    updateScore();

    // Show explanation if available
    const explanationBox = document.getElementById("explanation-box");
    const currentQ = questions[currentQuestion];
    if (currentQ.explanation && explanationBox) {
        explanationBox.style.display = "block";
        explanationBox.innerText = `💡 Explanation: ${currentQ.explanation}`;
    }

    // Move to next question
    setTimeout(() => {
        if (explanationBox) explanationBox.style.display = "none";
        currentQuestion++;
        if (currentQuestion >= questions.length) {
            finishQuiz();
        } else {
            showQuestion();
        }
    }, 3000);
}

function updateTimer() {
    timeLeft--;
    const timerText = document.getElementById('timer-text');
    const timerBar = document.getElementById('timer-bar');

    // ✅ Set maxTime based on subject and level
    let maxTime = 30;
    let subj = subject ? subject.toLowerCase() : '';
    let lvl = level ? level.toLowerCase() : '';

    if (subj === 'math' || subj === 'maths') {
        if (lvl === 'easy') maxTime = 15;
        else if (lvl === 'medium') maxTime = 30;
        else if (lvl === 'hard') maxTime = 45;
        else if (lvl === 'extreme') maxTime = 60;
        else if (lvl === 'impossible') maxTime = 120;
    } else {
        if (lvl === 'easy') maxTime = 15;
        else if (lvl === 'medium') maxTime = 15;
        else if (lvl === 'hard') maxTime = 15;
        else if (lvl === 'extreme') maxTime = 30;
        else if (lvl === 'impossible') maxTime = 45;
    }
    if (subj === 'math' || subject === 'maths') {
        // Math-specific times
        if (lvl === 'easy') maxTime = 15;
        else if (lvl === 'medium') maxTime = 30;
        else if (lvl === 'hard') maxTime = 45;
        else if (lvl === 'extreme') maxTime = 60;
        else if (lvl === 'impossible') maxTime = 120;
    } else {
        // All other subjects
        if (lvl === 'easy') maxTime = 15;
        else if (lvl === 'medium') maxTime = 15;
        else if (lvl === 'hard') maxTime = 15;
        else if (lvl === 'extreme') maxTime = 30;
        else if (lvl === 'impossible') maxTime = 45;
    }

    if (timerText) timerText.innerText = `${timeLeft}s`;
    if (timerBar) {
        const percent = (timeLeft / maxTime) * 100;
        timerBar.style.width = percent + '%';

        if (timeLeft <= 10) {
            timerBar.classList.add('timer-warning');
            if (tickTockAudio && tickTockAudio.paused) {
                tickTockAudio.play().catch(e => console.error("Error playing tick-tock sound:", e));
            }
        } else {
            timerBar.classList.remove('timer-warning');
            if (tickTockAudio) {
                tickTockAudio.pause();
                tickTockAudio.currentTime = 0;
            }
        }
    }

    if (timeLeft <= 0) {
        clearInterval(timerInterval);
        autoSkipQuestion();
    }
}


function autoSkipQuestion() {
    speechSynthesis.cancel();

    // Stop all audio
    if (tickTockAudio) {
        tickTockAudio.pause();
        tickTockAudio.currentTime = 0;
    }
    if (tickAudio) {
        tickAudio.pause();
        tickAudio.currentTime = 0;
    }

    if (wrongAudio) wrongAudio.play().catch(e => console.log('Audio play failed'));
    speak("Time's up! The correct answer was highlighted.");

    const currentQ = questions[currentQuestion];
    const allOptions = document.querySelectorAll("#options button");
    allOptions.forEach(btn => {
        btn.disabled = true;
        if (btn.textContent.trim() === currentQ.answer) {
            btn.classList.add("correct");
        }
    });

    // Show explanation
    const explanationBox = document.getElementById("explanation-box");
    if (explanationBox && currentQ.explanation) {
        explanationBox.style.display = "block";
        explanationBox.innerText = `💡 Explanation: ${currentQ.explanation}`;
    }

    setTimeout(() => {
        if (explanationBox) explanationBox.style.display = "none";
        currentQuestion++;
        if (currentQuestion >= questions.length) {
            finishQuiz();
        } else {
            showQuestion();
        }
    }, 3000);
}

function updateProgress() {
    // Correctly update the progress bar and question number
    const progress = ((currentQuestion + 1) / questions.length) * 100;
    const progressBar = document.getElementById('progress');
    const questionCountText = document.getElementById('question-count');

    if (progressBar) {
        progressBar.style.width = progress + '%';
    }
    if (questionCountText) {
        questionCountText.innerText = `${currentQuestion + 1} / ${questions.length}`;
    }
}

function updateScore() {
    const scoreEl = document.getElementById('score');
    if (scoreEl) scoreEl.innerText = `${score}`;
}

function finishQuiz() {
    // Stop all audio
    if (tickAudio) {
        tickAudio.pause();
        tickAudio.currentTime = 0;
    }
    if (tickTockAudio) {
        tickTockAudio.pause();
        tickTockAudio.currentTime = 0;
    }

    clearInterval(timerInterval);

    // Final confetti
    if (typeof confetti !== 'undefined') {
        confetti({
            particleCount: 200,
            spread: 90,
            origin: { y: 0.6 }
        });
    }

    saveToLeaderboard();
    proceedToLeaderboard();
}

async function saveToLeaderboard() {
    const finalScore = score;
    const finalTime = Math.floor((Date.now() - startTime) / 1000);

    const leaderboard = JSON.parse(localStorage.getItem('leaderboard')) || [];
    const newEntry = {
        username: username,
        avatar: avatar, // ✅ Save avatar to leaderboard
        score: finalScore,
        time: finalTime,
        subject: subject,
        level: level,
        createdAt: new Date().toISOString()
    };

    leaderboard.push(newEntry);
    leaderboard.sort((a, b) => b.score - a.score || new Date(a.createdAt) - new Date(b.createdAt));
    const topScores = leaderboard.slice(0, 50);
    localStorage.setItem('leaderboard', JSON.stringify(topScores));
    localStorage.setItem('lastScore', finalScore); // Save last score for congratulations

    console.log("✅ Score saved to localStorage!", newEntry);
}

function speak(text) {
    try {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1;
        utterance.pitch = 1.2;
        speechSynthesis.speak(utterance);
    } catch (e) {
        console.log('Speech synthesis not available');
    }
}

const hintButton = document.getElementById('hintButton');
let hintUsedCount = 0; // Track how many times the hint was used
const maxHintsPerRound = 2; // Allow 2 hints per round

// Create a message area below the hint button
const hintMessage = document.createElement("div");
hintMessage.id = "hint-message";
hintMessage.style.marginTop = "8px";
hintMessage.style.color = "red";
hintMessage.style.fontSize = "14px";
if (hintButton) {
    hintButton.parentNode.insertBefore(hintMessage, hintButton.nextSibling);
}

if (hintButton) {
    hintButton.addEventListener("click", () => {
        if (hintUsedCount >= maxHintsPerRound) {
            hintMessage.textContent = `You have already used the hint button ${maxHintsPerRound} times this round.`;
            return;
        }

        const buttons = Array.from(document.querySelectorAll("#options button"));
        const currentQ = questions[currentQuestion];
        const wrongOptions = buttons.filter(btn => btn.textContent.trim() !== currentQ.answer);

        shuffleArray(wrongOptions);
        wrongOptions.slice(0, 2).forEach(btn => {
            btn.disabled = true;
            btn.style.opacity = 0.5;
        });

        hintUsedCount++; // Increment hint usage
        hintMessage.textContent = ""; // Clear any old message

        if (hintUsedCount >= maxHintsPerRound) {
            hintButton.textContent = "💡 All Hints Used";
        } else {
            hintButton.textContent = `💡 Hint Used (${hintUsedCount}/${maxHintsPerRound})`;
        }
    });
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

function proceedToLeaderboard() {
    setTimeout(() => {
        window.location.href = 'leaderboard.html?showRetry=true';
    }, 2000);
}

function checkAndSaveBadges() {
    let badges = JSON.parse(localStorage.getItem("achievements") || "[]");

    if (correctCount === questions.length && !badges.includes("🎯 Accuracy Master")) {
        badges.push("🎯 Accuracy Master");
        alert("🎯 New Badge: Accuracy Master!");
    }
    if (fastestAnswer < 5 && !badges.includes("🏃‍♂️ Speedster")) {
        badges.push("🏃‍♂️ Speedster");
        alert("🏃‍♂️ New Badge: Speedster!");
    }
    if (streak >= 3 && !badges.includes("📚 Streak Champ")) {
        badges.push("📚 Streak Champ");
        alert("📚 New Badge: Streak Champ!");
    }

    localStorage.setItem("achievements", JSON.stringify(badges));
}

// ✅ Dark mode toggle function
function toggleDarkMode() {
    document.body.classList.toggle("dark");
    localStorage.setItem("darkMode", document.body.classList.contains("dark"));
}

function startQuiz() {
    window.location.href = "quiz.html";
}

// Speak button event listener
const speakButton = document.getElementById("speak-btn");
if (speakButton) {
    speakButton.addEventListener("click", () => {
        if (questions[currentQuestion]) {
            speak(questions[currentQuestion].question);
        }
    });
}

// ✅ Initialize everything when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
    // Load dark mode preference
    const isDarkMode = localStorage.getItem("darkMode") === "true";
    if (isDarkMode) {
        document.body.classList.add("dark");
        const darkToggle = document.getElementById("darkToggle");
        if (darkToggle) {
            darkToggle.checked = true;
        }
    }

    // Load theme
    const theme = localStorage.getItem("theme");
    if (theme) {
        document.body.classList.add(`theme-${theme}`);
    }

    // Initialize display and load questions
    initializeDisplay();
    applyTheme();
    loadQuestions();

    console.log(`✅ Quiz application initialized successfully with ${TIMER_DURATIONS[level.toLowerCase()]} second timer for ${level} level`);
});