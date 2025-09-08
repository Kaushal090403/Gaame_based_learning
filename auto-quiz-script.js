// ✅ Auto Progressive Quiz Script - 20 Questions with Dynamic Difficulty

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
let timeLeft = 15;
let hintUsed = false;
let currentLevel = 'easy';
let currentLevelQuestions = [];

// Progressive difficulty configuration
const DIFFICULTY_CONFIG = {
    easy: { range: [1, 4], time: 15, icon: '🟢', name: 'Easy', class: 'level-easy' },
    medium: { range: [5, 8], time: 30, icon: '🟡', name: 'Medium', class: 'level-medium' },
    hard: { range: [9, 12], time: 45, icon: '🔴', name: 'Hard', class: 'level-hard' },
    extreme: { range: [13, 16], time: 60, icon: '🟠', name: 'Extreme', class: 'level-extreme' },
    impossible: { range: [17, 20], time: 120, icon: '⚫', name: 'Impossible', class: 'level-impossible' }
};

// Get user data from localStorage
const subject = localStorage.getItem('subject') || 'math';
const username = localStorage.getItem('username') || 'Anonymous';
const avatar = localStorage.getItem('avatar') || localStorage.getItem('selectedAvatar') || '👤';

// Redirect if missing essential data
if (!subject || !username) {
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
    if (currentLevelEl) currentLevelEl.innerText = capitalize(currentLevel);
    if (scoreEl) scoreEl.innerText = '0';

    console.log('✅ Auto Quiz Display initialized:', { username, avatar, subject });
}

function capitalize(text) {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
}

function getCurrentDifficulty() {
    const questionNum = currentQuestion + 1;

    for (const [level, config] of Object.entries(DIFFICULTY_CONFIG)) {
        if (questionNum >= config.range[0] && questionNum <= config.range[1]) {
            return { level, config };
        }
    }

    return { level: 'easy', config: DIFFICULTY_CONFIG.easy };
}

function updateLevelIndicators() {
    const { level, config } = getCurrentDifficulty();
    const questionNum = currentQuestion + 1;

    // Update current level display
    const currentLevelEl = document.getElementById('current-level');
    const currentLevelBadge = document.getElementById('current-level-badge');

    if (currentLevelEl) currentLevelEl.innerText = config.name;
    if (currentLevelBadge) {
        currentLevelBadge.textContent = `${config.icon} ${config.name}`;
        currentLevelBadge.className = `current-level-badge ${config.class}`;
    }

    // Update difficulty progress bar
    const difficultyProgress = document.getElementById('difficulty-progress');
    if (difficultyProgress) {
        const progress = (questionNum / 20) * 100;
        difficultyProgress.style.width = `${progress}%`;
    }

    currentLevel = level;
    timeLeft = config.time;

    console.log(`Question ${questionNum}: ${config.name} level, ${config.time}s timer`);
}

// Show level transition animation
function showLevelTransition(newLevel) {
    const transition = document.getElementById('level-transition');
    const title = document.getElementById('transition-title');
    const message = document.getElementById('transition-message');
    const progressBar = document.getElementById('transition-progress');

    const config = DIFFICULTY_CONFIG[newLevel];

    if (title) title.textContent = `Level Up! ${config.icon}`;
    if (message) message.textContent = `Now entering ${config.name} difficulty!`;
    if (progressBar) {
        const progress = (currentQuestion / 20) * 100;
        progressBar.style.width = `${progress}%`;
    }

    transition.classList.add('show');

    // Play level up sound
    if (levelupSound) levelupSound.play().catch(e => console.log('Audio play failed'));

    // Show confetti for level up
    if (typeof confetti !== 'undefined') {
        confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#667eea', '#764ba2', '#28a745', '#ffc107']
        });
    }

    setTimeout(() => {
        transition.classList.remove('show');
    }, 3000);
}

// ✅ Load questions from all difficulty levels
async function loadAllQuestions() {
    const questionEl = document.getElementById('question');
    const optionsEl = document.getElementById('options');

    if (questionEl) questionEl.textContent = "Loading questions...";
    if (optionsEl) optionsEl.innerHTML = '';

    try {
        console.log(`🔄 Loading questions for all difficulty levels in ${subject}...`);

        const allQuestions = {
            easy: [],
            medium: [],
            hard: [],
            extreme: [],
            impossible: []
        };

        // Load questions from all difficulty files
        for (const level of Object.keys(allQuestions)) {
            const filePath = `data/${subject.toLowerCase()}/${level}.json`;

            try {
                const response = await fetch(filePath);
                if (!response.ok) {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }

                const data = await response.json();
                const levelQuestions = Array.isArray(data) ? data : (data.questions || []);

                // Shuffle and take 4 questions from each level
                shuffleArray(levelQuestions);
                allQuestions[level] = levelQuestions.slice(0, 4);

                console.log(`✅ Loaded ${allQuestions[level].length} questions for ${level} level`);

            } catch (error) {
                console.error(`❌ Error loading ${level} questions:`, error);
                // Create fallback questions if file doesn't exist
                allQuestions[level] = createFallbackQuestions(level, 4);
            }
        }

        // Combine questions in the correct order: 4 easy, 4 medium, 4 hard, 4 extreme, 4 impossible
        questions = [
            ...allQuestions.easy,
            ...allQuestions.medium,
            ...allQuestions.hard,
            ...allQuestions.extreme,
            ...allQuestions.impossible
        ];

        console.log(`✅ Total questions loaded: ${questions.length}`);

        if (questions.length < 20) {
            // Fill remaining slots with random questions from available ones
            while (questions.length < 20) {
                const availableQuestions = Object.values(allQuestions).flat();
                if (availableQuestions.length > 0) {
                    shuffleArray(availableQuestions);
                    questions.push(availableQuestions[0]);
                } else {
                    break;
                }
            }
        }

        // Ensure we have exactly 20 questions
        questions = questions.slice(0, 20);

        // Reset and start
        currentQuestion = 0;
        showQuestion();

    } catch (error) {
        console.error("❌ Error loading questions:", error);

        if (questionEl) {
            questionEl.innerHTML = `
                <div style="color: #dc3545; text-align: center;">
                    <h3>❌ Failed to load questions</h3>
                    <p>Could not load questions for <strong>${capitalize(subject)}</strong> auto mode.</p>
                    <p style="font-size: 0.9em;">Please check if question files exist in the data folder.</p>
                    <br>
                    <a href="index.html" class="home-button">🏠 Back to Home</a>
                </div>
            `;
        }
    }
}

function createFallbackQuestions(level, count) {
    const fallbackQuestions = [];
    for (let i = 0; i < count; i++) {
        fallbackQuestions.push({
            question: `Sample ${capitalize(level)} Question ${i + 1} for ${capitalize(subject)}`,
            options: ["Option A", "Option B", "Option C", "Option D"],
            answer: "Option A",
            explanation: `This is a fallback question for ${level} difficulty.`
        });
    }
    return fallbackQuestions;
}

function showQuestion() {
    clearInterval(timerInterval);
    questionStartTime = Date.now();

    // Stop all sounds
    if (tickAudio) {
        tickAudio.pause();
        tickAudio.currentTime = 0;
    }
    if (tickTockAudio) {
        tickTockAudio.pause();
        tickTockAudio.currentTime = 0;
    }

    // Check if we need to show level transition
    const questionNum = currentQuestion + 1;
    const { level: newLevel } = getCurrentDifficulty();

    // Show transition when entering a new difficulty level
    if ((questionNum === 5 && newLevel === 'medium') ||
        (questionNum === 9 && newLevel === 'hard') ||
        (questionNum === 13 && newLevel === 'extreme') ||
        (questionNum === 17 && newLevel === 'impossible')) {

        showLevelTransition(newLevel);
    }

    // Update level indicators and timer
    updateLevelIndicators();

    const timerText = document.getElementById('timer-text');
    const timerBar = document.getElementById('timer-bar');

    if (timerText) timerText.innerText = `${timeLeft}s`;
    if (timerBar) {
        timerBar.style.width = '100%';
        timerBar.classList.remove('timer-warning');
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
                particleCount: 100,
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

    const { config } = getCurrentDifficulty();
    const maxTime = config.time;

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

    saveToAutoLeaderboard();
    proceedToAutoLeaderboard();
}

async function saveToAutoLeaderboard() {
    const finalScore = score;
    const finalTime = Math.floor((Date.now() - startTime) / 1000);

    // Use separate leaderboard for auto mode
    const autoLeaderboard = JSON.parse(localStorage.getItem('autoLeaderboard')) || [];
    const newEntry = {
        username: username,
        avatar: avatar,
        score: finalScore,
        totalQuestions: 20,
        time: finalTime,
        subject: subject,
        mode: 'auto',
        createdAt: new Date().toISOString()
    };

    autoLeaderboard.push(newEntry);
    autoLeaderboard.sort((a, b) => b.score - a.score || new Date(a.createdAt) - new Date(b.createdAt));
    const topScores = autoLeaderboard.slice(0, 50);
    localStorage.setItem('autoLeaderboard', JSON.stringify(topScores));
    localStorage.setItem('lastAutoScore', finalScore);

    console.log("✅ Auto mode score saved to localStorage!", newEntry);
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

// Hint system
const hintButton = document.getElementById('hintButton');
let hintUsedCount = 0;
const maxHintsPerRound = 3; // Allow more hints for longer quiz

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

        hintUsedCount++;
        hintMessage.textContent = "";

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

function proceedToAutoLeaderboard() {
    setTimeout(() => {
        window.location.href = 'auto-leaderboard.html?showRetry=true';
    }, 2000);
}

function toggleDarkMode() {
    document.body.classList.toggle("dark");
    localStorage.setItem("darkMode", document.body.classList.contains("dark"));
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

// Initialize everything when DOM is loaded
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
    loadAllQuestions();

    console.log(`✅ Auto Progressive Quiz initialized successfully with 20 questions`);
});