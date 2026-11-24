
"use strict";

// ========================================
// CYBER DEFENDER
// Assignment 13 - Game Prototype
// ========================================

// Game Configuration

const TOTAL_ROUNDS = 10;
const STARTING_HEALTH = 100;
const POINTS_PER_CORRECT = 100;
const HEALTH_PENALTY = 20;
const HIGH_SCORE_KEY = "cyberDefenderHighScore";

// Game Variables

let allScenarios = [];
let missionScenarios = [];
let missionHistory = [];

let currentRound = 0;
let score = 0;
let health = STARTING_HEALTH;
let correctAnswers = 0;
let incorrectAnswers = 0;
let highScore = 0;
let answered = false;
let gameActive = false;

// HTML Elements

const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const resultsScreen = document.getElementById("results-screen");

const startButton = document.getElementById("start-button");
const restartButton = document.getElementById("restart-button");
const nextButton = document.getElementById("next-button");
const playAgainButton = document.getElementById("play-again-button");
const instructionsButton = document.getElementById("instructions-button");

const loadingStatus = document.getElementById("loading-status");

const scoreDisplay = document.getElementById("score");
const healthDisplay = document.getElementById("health");
const roundDisplay = document.getElementById("round");
const accuracyDisplay = document.getElementById("accuracy");

const healthBar = document.getElementById("health-bar");
const healthStatus = document.getElementById("health-status");
const healthProgress = document.getElementById("health-progress");

const scenarioTitle = document.getElementById("scenario-title");
const scenarioIcon = document.getElementById("scenario-icon");
const scenarioCategory = document.getElementById("scenario-category");
const scenarioDifficulty = document.getElementById("scenario-difficulty");
const scenarioDescription = document.getElementById("scenario-description");

const incomingIcon = document.getElementById("incoming-icon");
const firewallIcon = document.getElementById("firewall-icon");
const networkMessage = document.getElementById("network-message");

const feedbackPanel = document.getElementById("feedback-panel");
const feedbackTitle = document.getElementById("feedback-title");
const feedbackResult = document.getElementById("feedback-result");
const feedbackExplanation = document.getElementById("feedback-explanation");

const activityLog = document.getElementById("activity-log");

const actionButtons = document.querySelectorAll(".action-button");

// ========================================
// LOAD JSON SCENARIOS
// ========================================

async function loadScenarios() {

    try {

        const response = await fetch("data/scenarios.json");

        if (!response.ok) {
            throw new Error("Unable to load scenario database.");
        }

        const data = await response.json();

        if (!Array.isArray(data.scenarios)) {
            throw new Error("Invalid scenario database.");
        }

        if (data.scenarios.length < TOTAL_ROUNDS) {
            throw new Error("Not enough security scenarios.");
        }

        allScenarios = data.scenarios;

        loadHighScore();

        startButton.disabled = false;

        loadingStatus.textContent =
            "SYSTEM READY | " +
            allScenarios.length +
            " security scenarios loaded.";

        loadingStatus.style.color = "#4ade80";

    } catch (error) {

        console.error("Scenario loading error:", error);

        loadingStatus.textContent =
            "Unable to load security scenarios. " +
            "Please run the game through a web server.";

        loadingStatus.style.color = "#f87171";

        startButton.disabled = true;
    }
}

// ========================================
// HIGH SCORE STORAGE
// ========================================

function loadHighScore() {

    try {

        const savedScore = localStorage.getItem(HIGH_SCORE_KEY);

        highScore = Math.max(
            0,
            Number(savedScore) || 0
        );

    } catch (error) {

        highScore = 0;

        console.warn("Local Storage is unavailable.");
    }
}

function saveHighScore() {

    if (score > highScore) {

        highScore = score;

        try {

            localStorage.setItem(
                HIGH_SCORE_KEY,
                String(highScore)
            );

        } catch (error) {

            console.warn("Unable to save high score.");
        }
    }
}

// ========================================
// RANDOMIZE SCENARIOS
// Fisher-Yates Shuffle
// ========================================

function shuffleScenarios(scenarios) {

    const shuffled = [...scenarios];

    for (let i = shuffled.length - 1; i > 0; i--) {

        const randomIndex = Math.floor(
            Math.random() * (i + 1)
        );

        [shuffled[i], shuffled[randomIndex]] =
            [shuffled[randomIndex], shuffled[i]];
    }

    return shuffled;
}

// ========================================
// SCREEN MANAGEMENT
// ========================================

function showScreen(screen) {

    startScreen.hidden = true;
    gameScreen.hidden = true;
    resultsScreen.hidden = true;

    screen.hidden = false;
}

// ========================================
// START A NEW MISSION
// ========================================

function startMission() {

    if (allScenarios.length < TOTAL_ROUNDS) {
        return;
    }

    currentRound = 0;
    score = 0;
    health = STARTING_HEALTH;

    correctAnswers = 0;
    incorrectAnswers = 0;

    answered = false;
    gameActive = true;

    missionHistory = [];

    missionScenarios = shuffleScenarios(
        allScenarios
    ).slice(0, TOTAL_ROUNDS);

    activityLog.replaceChildren();

    addLog(
        "Mission initialized. Network protection active.",
        "info"
    );

    addLog(
        TOTAL_ROUNDS + " security events assigned.",
        "info"
    );

    showScreen(gameScreen);

    updateScoreboard();
    displayScenario();

    gameScreen.scrollIntoView({
        block: "start"
    });

    actionButtons[0].focus({
        preventScroll: true
    });
}

// ========================================
// DISPLAY CURRENT SCENARIO
// ========================================

function displayScenario() {

    if (
        currentRound >= missionScenarios.length ||
        health <= 0
    ) {

        endMission();
        return;
    }

    answered = false;

    const scenario = missionScenarios[currentRound];

    scenarioTitle.textContent = scenario.title;
    scenarioIcon.textContent = scenario.icon;

    scenarioCategory.textContent =
        "Category: " + scenario.category;

    scenarioDescription.textContent =
        scenario.description;

    scenarioDifficulty.textContent =
        scenario.difficulty.toUpperCase();

    scenarioDifficulty.className =
        "difficulty-badge " +
        scenario.difficulty.toLowerCase();

    incomingIcon.textContent = scenario.icon;
    firewallIcon.textContent = "🛡️";

    networkMessage.textContent =
        "Incoming event detected. Awaiting analyst decision...";

    networkMessage.style.color = "#38bdf8";

    feedbackPanel.hidden = true;

    feedbackPanel.classList.remove(
        "correct",
        "incorrect"
    );

    actionButtons.forEach(button => {

        button.disabled = false;
        button.classList.remove("selected");
    });

    updateScoreboard();

    addLog(
        "Event " + (currentRound + 1) +
        ": " + scenario.title,
        "info"
    );
}

// ========================================
// CALCULATE ACCURACY
// ========================================

function calculateAccuracy() {

    const totalAnswered =
        correctAnswers + incorrectAnswers;

    if (totalAnswered === 0) {
        return 0;
    }

    return Math.round(
        (correctAnswers / totalAnswered) * 100
    );
}

// ========================================
// UPDATE SCOREBOARD
// ========================================

function updateScoreboard() {

    scoreDisplay.textContent = score;

    healthDisplay.textContent =
        health + "%";

    roundDisplay.textContent =
        Math.min(currentRound + 1, TOTAL_ROUNDS) +
        " / " + TOTAL_ROUNDS;

    accuracyDisplay.textContent =
        calculateAccuracy() + "%";

    healthBar.style.width =
        health + "%";

    healthProgress.setAttribute(
        "aria-valuenow",
        health
    );

    healthBar.classList.remove(
        "warning",
        "critical"
    );

    if (health >= 80) {

        healthStatus.textContent = "SECURE";
        healthStatus.style.color = "#4ade80";
        healthDisplay.style.color = "#4ade80";

    } else if (health >= 40) {

        healthStatus.textContent = "WARNING";
        healthStatus.style.color = "#fbbf24";
        healthDisplay.style.color = "#fbbf24";

        healthBar.classList.add("warning");

    } else {

        healthStatus.textContent =
            health === 0
                ? "NETWORK OFFLINE"
                : "CRITICAL";

        healthStatus.style.color = "#f87171";
        healthDisplay.style.color = "#f87171";

        healthBar.classList.add("critical");
    }
}

// ========================================
// PROCESS PLAYER DECISION
// ========================================

function handleDecision(selectedAction) {

    if (!gameActive || answered) {
        return;
    }

    answered = true;

    const scenario = missionScenarios[currentRound];

    const isCorrect =
        selectedAction === scenario.action;

    // Prevent multiple answers

    actionButtons.forEach(button => {

        button.disabled = true;

        if (button.dataset.action === selectedAction) {

            button.classList.add("selected");
        }
    });

    // Correct Decision

    if (isCorrect) {

        score += POINTS_PER_CORRECT;
        correctAnswers++;

        feedbackPanel.classList.add("correct");

        feedbackTitle.textContent =
            "✓ Correct Decision!";

        feedbackResult.textContent =
            "+100 points earned. Network protected.";

        firewallIcon.textContent = "🛡️";

        networkMessage.textContent =
            "SUCCESS: Security event handled correctly.";

        networkMessage.style.color = "#4ade80";

        addLog(
            "SUCCESS: " + scenario.title +
            " handled correctly. +100 points.",
            "correct"
        );

    } else {

        // Incorrect Decision

        incorrectAnswers++;

        health = Math.max(
            0,
            health - HEALTH_PENALTY
        );

        feedbackPanel.classList.add("incorrect");

        feedbackTitle.textContent =
            "✕ Incorrect Decision";

        feedbackResult.textContent =
            "Network health reduced by 20 percentage points. " +
            "The correct action was " +
            scenario.action.toUpperCase() + ".";

        firewallIcon.textContent = "⚠️";

        networkMessage.textContent =
            "WARNING: Incorrect security response detected.";

        networkMessage.style.color = "#f87171";

        addLog(
            "ERROR: " + scenario.title +
            " handled incorrectly. Network health -20%.",
            "incorrect"
        );
    }

    // Educational Feedback

    feedbackExplanation.textContent =
        scenario.explanation;

    feedbackPanel.hidden = false;

    // Save the player's decision

    missionHistory.push({

        title: scenario.title,
        category: scenario.category,
        description: scenario.description,
        selectedAction: selectedAction,
        correctAction: scenario.action,
        explanation: scenario.explanation,
        correct: isCorrect

    });

    updateScoreboard();

    // Determine next button text

    if (
        health <= 0 ||
        currentRound + 1 >= TOTAL_ROUNDS
    ) {

        nextButton.textContent =
            "VIEW MISSION RESULTS";

    } else {

        nextButton.textContent =
            "NEXT SECURITY EVENT";
    }

    feedbackPanel.scrollIntoView({
        block: "nearest"
    });

    nextButton.focus({
        preventScroll: true
    });
}

// ========================================
// NEXT SECURITY EVENT
// ========================================

function nextScenario() {

    if (!gameActive || !answered) {
        return;
    }

    currentRound++;

    if (
        health <= 0 ||
        currentRound >= TOTAL_ROUNDS
    ) {

        endMission();

    } else {

        displayScenario();

        document.querySelector(".scenario-panel")
            .scrollIntoView({
                block: "nearest"
            });

        actionButtons[0].focus({
            preventScroll: true
        });
    }
}

// ========================================
// ACTIVITY LOG
// ========================================

function addLog(message, type = "info") {

    const entry = document.createElement("li");

    const time = new Date().toLocaleTimeString();

    entry.className = type;

    entry.textContent =
        "[" + time + "] " + message;

    activityLog.prepend(entry);

    // Keep the latest 30 log entries

    while (activityLog.children.length > 30) {

        activityLog.removeChild(
            activityLog.lastElementChild
        );
    }
}

// ========================================
// PERFORMANCE RANKING
// ========================================

function getPerformanceRank() {

    if (health === 0) {
        return "Security Trainee";
    }

    if (score === 1000) {
        return "Elite Cyber Defender";
    }

    if (score >= 800) {
        return "Senior Security Analyst";
    }

    if (score >= 600) {
        return "Cybersecurity Specialist";
    }

    if (score >= 400) {
        return "Junior Security Analyst";
    }

    return "Security Trainee";
}

// ========================================
// END MISSION
// ========================================

function endMission() {

    gameActive = false;

    saveHighScore();

    showScreen(resultsScreen);

    const resultIcon =
        document.getElementById("result-icon");

    const resultTitle =
        document.getElementById("result-title");

    const resultMessage =
        document.getElementById("result-message");

    if (health === 0) {

        resultIcon.textContent = "⚠️";

        resultTitle.textContent =
            "Mission Failed";

        resultMessage.textContent =
            "Your network has been compromised. " +
            "Review your decisions and try another mission.";

    } else if (score === 1000) {

        resultIcon.textContent = "🏆";

        resultTitle.textContent =
            "Perfect Mission!";

        resultMessage.textContent =
            "Outstanding work! You correctly handled " +
            "every security event and maintained " +
            "100% network health.";

    } else {

        resultIcon.textContent = "🛡️";

        resultTitle.textContent =
            "Mission Complete";

        resultMessage.textContent =
            "You completed your cybersecurity mission. " +
            "Review your performance and continue " +
            "improving your security skills.";
    }

    // Display Final Statistics

    document.getElementById("final-score")
        .textContent = score + " / 1000";

    document.getElementById("final-accuracy")
        .textContent = calculateAccuracy() + "%";

    document.getElementById("final-correct")
        .textContent = correctAnswers;

    document.getElementById("final-incorrect")
        .textContent = incorrectAnswers;

    document.getElementById("final-health")
        .textContent = health + "%";

    document.getElementById("high-score")
        .textContent = highScore;

    document.getElementById("performance-rank")
        .textContent = getPerformanceRank();

    displayMissionReview();

    resultsScreen.scrollIntoView({
        block: "start"
    });

    playAgainButton.focus({
        preventScroll: true
    });
}

// ========================================
// DISPLAY MISSION REVIEW
// ========================================

function displayMissionReview() {

    const reviewContainer =
        document.getElementById("mission-review");

    reviewContainer.replaceChildren();

    missionHistory.forEach((event, index) => {

        const reviewItem =
            document.createElement("div");

        reviewItem.className =
            "review-item " +
            (event.correct ? "correct" : "incorrect");

        const heading =
            document.createElement("h3");

        heading.textContent =
            (event.correct ? "✓ " : "✕ ") +
            "Round " + (index + 1) +
            ": " + event.title;

        heading.style.color =
            event.correct ? "#4ade80" : "#f87171";

        const description =
            document.createElement("p");

        description.textContent =
            event.description;

        const playerDecision =
            document.createElement("p");

        playerDecision.textContent =
            "Your decision: " +
            event.selectedAction.toUpperCase();

        const correctDecision =
            document.createElement("p");

        correctDecision.textContent =
            "Correct decision: " +
            event.correctAction.toUpperCase();

        const explanation =
            document.createElement("p");

        explanation.textContent =
            "Explanation: " + event.explanation;

        reviewItem.append(
            heading,
            description,
            playerDecision,
            correctDecision,
            explanation
        );

        reviewContainer.appendChild(reviewItem);
    });
}

// ========================================
// RESTART MISSION
// ========================================

function restartMission() {

    const confirmed = window.confirm(
        "Restart your mission? " +
        "Your current progress will be lost."
    );

    if (confirmed) {

        startMission();
    }
}

// ========================================
// RETURN TO INSTRUCTIONS
// ========================================

function returnToInstructions() {

    gameActive = false;

    showScreen(startScreen);

    startScreen.scrollIntoView({
        block: "start"
    });

    startButton.focus({
        preventScroll: true
    });
}

// ========================================
// EVENT LISTENERS
// ========================================

startButton.addEventListener(
    "click",
    startMission
);

restartButton.addEventListener(
    "click",
    restartMission
);

nextButton.addEventListener(
    "click",
    nextScenario
);

playAgainButton.addEventListener(
    "click",
    startMission
);

instructionsButton.addEventListener(
    "click",
    returnToInstructions
);

actionButtons.forEach(button => {

    button.addEventListener("click", () => {

        handleDecision(button.dataset.action);
    });
});

// ========================================
// KEYBOARD CONTROLS
// ========================================

document.addEventListener("keydown", event => {

    if (
        !gameActive ||
        answered ||
        event.repeat ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
    ) {
        return;
    }

    switch (event.key) {

        case "1":
            handleDecision("allow");
            break;

        case "2":
            handleDecision("block");
            break;

        case "3":
            handleDecision("investigate");
            break;
    }
});

// ========================================
// INITIALIZE GAME
// ========================================

loadScenarios();
