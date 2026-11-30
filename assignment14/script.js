
"use strict";

/* =========================================
   CYBER DEFENDER 2.0
   Assignment 14 - Game Part 2
   ========================================= */

// Game Configuration

const ROUNDS_PER_LEVEL = 10;
const POINTS_PER_CORRECT = 100;
const HEALTH_PENALTY = 20;
const MAX_HEALTH = 100;

const LEVELS = {
    1: {
        name: "Cybersecurity Fundamentals",
        description: "Identify common cybersecurity threats and legitimate network activity."
    },
    2: {
        name: "Security Operations Analyst",
        description: "Analyze realistic security alerts and select appropriate incident responses."
    },
    3: {
        name: "Incident Response Specialist",
        description: "Correlate security logs and investigate complex cybersecurity incidents."
    }
};

const ACTIONS = {
    allow: "ALLOW",
    block: "BLOCK",
    investigate: "INVESTIGATE"
};

const BASIC_LABELS = {
    allow: "✓ ALLOW",
    block: "⛔ BLOCK",
    investigate: "🔍 INVESTIGATE"
};

const ACTION_IDS = [
    "allow",
    "block",
    "investigate"
];

// DOM Helper

const $ = id => document.getElementById(id);

function setText(id, value) {
    $(id).textContent = value;
}

// Game State

const databases = {};

let gameReady = false;
let gameMode = "single";
let currentLevel = 1;
let currentScenarios = [];
let currentRound = 0;

let score = 0;
let health = MAX_HEALTH;
let correctAnswers = 0;
let incorrectAnswers = 0;

let campaignScore = 0;
let campaignCorrect = 0;
let campaignIncorrect = 0;
let completedLevels = [];

let missionHistory = [];
let campaignHistory = [];
let displayedOptions = [];

let answered = false;
let gameActive = false;

// =========================================
// LOAD SCENARIO DATABASES
// =========================================

async function loadDatabases() {

    try {

        for (let level = 1; level <= 3; level++) {

            const response = await fetch(
                `data/level${level}.json`
            );

            if (!response.ok) {
                throw new Error(
                    `Unable to load Level ${level}.`
                );
            }

            const data = await response.json();

            const scenarios = Array.isArray(data)
                ? data
                : data.scenarios;

            if (
                !Array.isArray(scenarios) ||
                scenarios.length < ROUNDS_PER_LEVEL
            ) {
                throw new Error(
                    `Level ${level} has insufficient scenarios.`
                );
            }

            databases[level] = scenarios.map(scenario => {

                const action = String(
                    scenario.action ??
                    scenario.correctAction ??
                    scenario.correctAnswer ??
                    scenario.answer ??
                    scenario.correct ??
                    ""
                ).trim().toLowerCase();

                if (!ACTION_IDS.includes(action)) {
                    throw new Error(
                        `Invalid correct action in Level ${level}, scenario ${scenario.id}.`
                    );
                }

                if (level > 1) {

                    if (
                        !Array.isArray(scenario.options) ||
                        scenario.options.length !== 3 ||
                        new Set(
                            scenario.options.map(option => option.id)
                        ).size !== 3 ||
                        !scenario.options.every(
                            option =>
                                ACTION_IDS.includes(option.id) &&
                                typeof option.label === "string"
                        )
                    ) {
                        throw new Error(
                            `Invalid response options in scenario ${scenario.id}.`
                        );
                    }
                }

                return {
                    ...scenario,
                    action: action,
                    title: scenario.title ?? "Security Event",
                    category: scenario.category ?? "Cybersecurity",
                    difficulty: scenario.difficulty ?? "Easy",
                    icon: scenario.icon ?? "🛡️",
                    description:
                        scenario.description ??
                        scenario.scenario ??
                        scenario.question ??
                        "",
                    explanation:
                        scenario.explanation ??
                        scenario.feedback ??
                        "Review the appropriate security response."
                };

            });

        }

        gameReady = true;

        $("start-button").disabled = false;

        for (let level = 1; level <= 3; level++) {
            $(`level${level}-button`).disabled = false;
        }

        setText(
            "loading-status",
            "✓ All security databases loaded. Ready for training."
        );

        $("loading-status").className =
            "loading-status success-text";

    } catch (error) {

        console.error(error);

        setText(
            "loading-status",
            `Database error: ${error.message} Run the game through a local web server.`
        );

        $("loading-status").className =
            "loading-status error-text";

    }

}

// =========================================
// RANDOMIZATION
// =========================================

function shuffleArray(array) {

    const shuffled = [...array];

    for (let i = shuffled.length - 1; i > 0; i--) {

        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [shuffled[i], shuffled[j]] =
            [shuffled[j], shuffled[i]];

    }

    return shuffled;

}

// =========================================
// SCREEN MANAGEMENT
// =========================================

function showScreen(screenId) {

    const screens = [
        "start-screen",
        "game-screen",
        "results-screen"
    ];

    screens.forEach(id => {
        $(id).hidden = id !== screenId;
    });

    window.scrollTo({
        top: 0,
        behavior: "auto"
    });

}

function returnToMenu() {

    gameActive = false;
    answered = false;

    showScreen("start-screen");

}

// =========================================
// START GAME
// =========================================

function startGame(level = 1, mode = "single") {

    if (!gameReady) {
        return;
    }

    gameMode = mode;

    campaignScore = 0;
    campaignCorrect = 0;
    campaignIncorrect = 0;

    completedLevels = [];
    campaignHistory = [];

    startLevel(level);

}

function startLevel(level) {

    currentLevel = level;

    currentScenarios = shuffleArray(
        databases[level]
    ).slice(0, ROUNDS_PER_LEVEL);

    currentRound = 0;

    score = 0;
    health = MAX_HEALTH;
    correctAnswers = 0;
    incorrectAnswers = 0;

    missionHistory = [];

    answered = false;
    gameActive = true;

    setText(
        "current-level-title",
        `Level ${level} - ${LEVELS[level].name}`
    );

    setText(
        "current-level-description",
        LEVELS[level].description
    );

    setText(
        "game-mode",
        gameMode === "campaign"
            ? "CAMPAIGN MODE"
            : "TRAINING MODE"
    );

    $("activity-log").replaceChildren();

    addActivity(
        `Level ${level} training mission initialized.`,
        "info"
    );

    addActivity(
        "Network integrity established at 100%.",
        "success"
    );

    updateCampaignProgress();

    showScreen("game-screen");

    renderScenario();

}

// =========================================
// CAMPAIGN PROGRESS
// =========================================

function updateCampaignProgress() {

    for (let level = 1; level <= 3; level++) {

        const step = $(`progress-level${level}`);

        step.className = "campaign-step";

        if (completedLevels.includes(level)) {

            step.classList.add("completed");

        } else if (level === currentLevel) {

            step.classList.add(
                health <= 0 ? "failed" : "active"
            );

        }

    }

}

// =========================================
// SCOREBOARD
// =========================================

function calculateAccuracy(correct, incorrect) {

    const total = correct + incorrect;

    if (total === 0) {
        return 0;
    }

    return Math.round(
        (correct / total) * 100
    );

}

function updateScoreboard() {

    setText("score", score.toLocaleString());

    setText("health", `${health}%`);

    setText(
        "round",
        `${currentRound + 1} / ${ROUNDS_PER_LEVEL}`
    );

    setText(
        "accuracy",
        `${calculateAccuracy(
            correctAnswers,
            incorrectAnswers
        )}%`
    );

    const totalScore = gameMode === "campaign"
        ? campaignScore + score
        : score;

    setText(
        "campaign-score",
        totalScore.toLocaleString()
    );

    $("health-bar").style.width = `${health}%`;

    $("health-progress").setAttribute(
        "aria-valuenow",
        health
    );

    $("health-bar").className = "health-bar";

    $("health").className = "";
    $("health-status").className = "";

    if (health > 60) {

        setText("health-status", "SECURE");

        $("health").classList.add("success-text");

        $("health-status").classList.add(
            "success-text"
        );

    } else if (health > 20) {

        setText("health-status", "AT RISK");

        $("health-bar").classList.add("warning");

        $("health").classList.add("warning-text");

        $("health-status").classList.add(
            "warning-text"
        );

    } else {

        setText(
            "health-status",
            health === 0
                ? "NETWORK COMPROMISED"
                : "CRITICAL"
        );

        $("health-bar").classList.add("danger");

        $("health").classList.add("error-text");

        $("health-status").classList.add(
            "error-text"
        );

    }

}

// =========================================
// DISPLAY SECURITY SCENARIO
// =========================================

function renderScenario() {

    const scenario = currentScenarios[currentRound];

    if (!scenario) {
        finishLevel();
        return;
    }

    answered = false;

    $("feedback-panel").hidden = true;

    $("feedback-panel").className =
        "panel feedback-panel";

    $("basic-scenario-panel").hidden =
        currentLevel !== 1;

    $("soc-panel").hidden =
        currentLevel === 1;

    setText(
        "incoming-icon",
        scenario.icon
    );

    setText("firewall-icon", "🛡️");

    setText(
        "network-message",
        "Incoming security event detected. Awaiting analyst response..."
    );

    $("network-message").className =
        "network-message";

    if (currentLevel === 1) {

        renderBasicScenario(scenario);

    } else {

        renderAdvancedScenario(scenario);

    }

    renderResponseButtons(scenario);

    updateScoreboard();

    addActivity(
        `Event ${currentRound + 1}: ${scenario.title}`,
        "info"
    );

}

// =========================================
// LEVEL 1 - ORIGINAL GAMEPLAY
// =========================================

function renderBasicScenario(scenario) {

    setText(
        "scenario-title",
        scenario.title
    );

    setText(
        "scenario-icon",
        scenario.icon
    );

    setText(
        "scenario-category",
        scenario.category
    );

    setText(
        "scenario-description",
        scenario.description
    );

    setText(
        "scenario-difficulty",
        scenario.difficulty.toUpperCase()
    );

    $("scenario-difficulty").className =
        `difficulty-badge ${scenario.difficulty.toLowerCase()}`;

    setText(
        "response-heading",
        "Select Your Security Response"
    );

    setText(
        "response-instructions",
        "Choose whether to allow, block, or investigate this security event."
    );

}

// =========================================
// LEVELS 2 AND 3 - SOC DASHBOARD
// =========================================

function renderAdvancedScenario(scenario) {

    setText("alert-source", scenario.source);

    setText("alert-title", scenario.title);

    setText(
        "alert-severity",
        scenario.severity.toUpperCase()
    );

    setText("alert-id", scenario.alertId);

    setText("alert-time", scenario.timestamp);

    setText("alert-status", "OPEN");

    setText(
        "alert-description",
        scenario.description
    );

    const severity =
        scenario.severity.toLowerCase();

    $("security-alert").className =
        `security-alert ${severity}`;

    $("alert-severity").className =
        `severity-badge ${severity}`;

    renderTechnicalDetails(scenario.details);

    $("evidence-panel").hidden =
        currentLevel !== 2;

    $("timeline-panel").hidden =
        currentLevel !== 3;

    if (currentLevel === 2) {

        renderEvidence(scenario.evidence);

    } else {

        renderTimeline(scenario.evidence);

    }

    setText(
        "response-heading",
        "Select Your Incident Response"
    );

    setText(
        "response-instructions",
        currentLevel === 2
            ? "Review the security notification and technical evidence before selecting a response."
            : "Correlate the security event logs and select the most appropriate incident response."
    );

}

// =========================================
// TECHNICAL DETAILS TABLE
// =========================================

function renderTechnicalDetails(details) {

    const table = $("incident-details");

    table.replaceChildren();

    Object.entries(details || {}).forEach(
        ([property, value]) => {

            const row = document.createElement("tr");

            const propertyCell =
                document.createElement("td");

            const valueCell =
                document.createElement("td");

            propertyCell.textContent = property;

            valueCell.textContent = value;

            row.append(
                propertyCell,
                valueCell
            );

            table.appendChild(row);

        }
    );

}

// =========================================
// LEVEL 2 ANALYST EVIDENCE
// =========================================

function renderEvidence(evidence) {

    const list = $("evidence-list");

    list.replaceChildren();

    (evidence || []).forEach(item => {

        const li = document.createElement("li");

        li.textContent = item;

        list.appendChild(li);

    });

}

// =========================================
// LEVEL 3 SECURITY EVENT TIMELINE
// =========================================

function renderTimeline(evidence) {

    const terminal = $("incident-timeline");

    terminal.replaceChildren();

    (evidence || []).forEach(entry => {

        const line = document.createElement("div");

        const match = entry.match(
            /^\[([^\]]+)\]\s*([^:]+):\s*(.*)$/
        );

        if (match) {

            const time = document.createElement("span");

            time.className = "log-time";

            time.textContent = `[${match[1]}] `;

            const source =
                document.createElement("span");

            source.className = "log-source";

            source.textContent = `${match[2]}: `;

            const message =
                document.createTextNode(match[3]);

            line.append(
                time,
                source,
                message
            );

        } else {

            line.textContent = entry;

        }

        terminal.appendChild(line);

    });

}

// =========================================
// RESPONSE BUTTONS
// =========================================

function renderResponseButtons(scenario) {

    const container = $("action-buttons");

    container.className = "action-buttons";

    if (currentLevel === 1) {

        displayedOptions = ACTION_IDS.map(action => ({
            id: action,
            label: BASIC_LABELS[action]
        }));

    } else {

        container.classList.add(
            "advanced-actions"
        );

        displayedOptions = shuffleArray(
            scenario.options
        );

    }

    ACTION_IDS.forEach((slot, index) => {

        const button = $(`${slot}-button`);

        const option = displayedOptions[index];

        button.disabled = false;

        button.className =
            `action-button ${slot}-button`;

        button.dataset.action = option.id;

        setText(
            `${slot}-label`,
            option.label
        );

    });

}

// =========================================
// PLAYER DECISION
// =========================================

function submitDecision(selectedAction) {

    if (!gameActive || answered) {
        return;
    }

    if (!ACTION_IDS.includes(selectedAction)) {
        return;
    }

    answered = true;

    const scenario =
        currentScenarios[currentRound];

    const correctAction = scenario.action;

    const isCorrect =
        selectedAction === correctAction;

    const selectedOption =
        displayedOptions.find(
            option => option.id === selectedAction
        );

    const correctOption =
        displayedOptions.find(
            option => option.id === correctAction
        );

    if (isCorrect) {

        score += POINTS_PER_CORRECT;

        correctAnswers++;

        addActivity(
            `Correct response: +${POINTS_PER_CORRECT} points.`,
            "success"
        );

    } else {

        health = Math.max(
            0,
            health - HEALTH_PENALTY
        );

        incorrectAnswers++;

        addActivity(
            `Incorrect response: network health reduced by ${HEALTH_PENALTY} percentage points.`,
            "error"
        );

    }

    const historyEntry = {

        level: currentLevel,

        round: currentRound + 1,

        title: scenario.title,

        selectedAction: selectedAction,

        selectedLabel:
            selectedOption?.label ??
            ACTIONS[selectedAction],

        correctAction: correctAction,

        correctLabel:
            correctOption?.label ??
            ACTIONS[correctAction],

        isCorrect: isCorrect,

        explanation: scenario.explanation

    };

    missionHistory.push(historyEntry);

    updateResponseButtons(
        selectedAction,
        correctAction
    );

    updateNetworkMonitor(
        isCorrect,
        selectedAction
    );

    showFeedback(
        scenario,
        isCorrect,
        historyEntry.correctLabel
    );

    updateScoreboard();

    if (currentLevel > 1) {

        setText(
            "alert-status",
            isCorrect
                ? "RESPONSE ACCEPTED"
                : "RESPONSE NEEDS REVIEW"
        );

    }

    if (health <= 0) {

        setText(
            "next-button",
            "VIEW MISSION RESULTS"
        );

        addActivity(
            "Critical network failure. Mission terminated.",
            "error"
        );

    } else if (
        currentRound === ROUNDS_PER_LEVEL - 1
    ) {

        setText(
            "next-button",
            "VIEW MISSION RESULTS"
        );

    } else {

        setText(
            "next-button",
            "NEXT SECURITY EVENT"
        );

    }

    $("feedback-panel").scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });

}

// =========================================
// RESPONSE BUTTON FEEDBACK
// =========================================

function updateResponseButtons(
    selectedAction,
    correctAction
) {

    ACTION_IDS.forEach(slot => {

        const button = $(`${slot}-button`);

        const action = button.dataset.action;

        button.disabled = true;

        if (action === correctAction) {

            button.classList.add("correct");

        }

        if (action === selectedAction) {

            button.classList.add("selected");

            if (selectedAction !== correctAction) {

                button.classList.add("incorrect");

            }

        }

    });

}

// =========================================
// NETWORK MONITOR FEEDBACK
// =========================================

function updateNetworkMonitor(
    isCorrect,
    selectedAction
) {

    const message = $("network-message");

    if (!isCorrect) {

        setText("firewall-icon", "⚠️");

        message.textContent =
            "Warning: inappropriate response detected. Network integrity reduced.";

        message.className =
            "network-message error-text";

        return;

    }

    message.className =
        "network-message success-text";

    switch (selectedAction) {

        case "allow":

            setText("firewall-icon", "✅");

            message.textContent =
                "Authorized activity permitted. Network integrity maintained.";

            break;

        case "block":

            setText("firewall-icon", "🛡️");

            message.textContent =
                "Protective response accepted. Threat containment initiated.";

            break;

        case "investigate":

            setText("firewall-icon", "🔍");

            message.textContent =
                "Investigation initiated. Security evidence retained for analysis.";

            break;

    }

}

// =========================================
// EDUCATIONAL FEEDBACK
// =========================================

function showFeedback(
    scenario,
    isCorrect,
    correctLabel
) {

    const panel = $("feedback-panel");

    panel.hidden = false;

    panel.className =
        `panel feedback-panel ${
            isCorrect ? "correct" : "incorrect"
        }`;

    setText(
        "feedback-title",
        isCorrect
            ? "✓ Correct Security Response"
            : "✗ Incorrect Security Response"
    );

    setText(
        "feedback-result",
        isCorrect
            ? `Excellent decision! +${POINTS_PER_CORRECT} points.`
            : `Network health reduced by ${HEALTH_PENALTY} percentage points.`
    );

    setText(
        "feedback-explanation",
        `Recommended response: ${correctLabel}. ${scenario.explanation}`
    );

}

// =========================================
// SECURITY ACTIVITY LOG
// =========================================

function addActivity(message, type = "info") {

    const list = $("activity-log");

    const item = document.createElement("li");

    const time = new Date().toLocaleTimeString(
        "en-US",
        {
            hour12: false
        }
    );

    item.className = type;

    item.textContent =
        `[${time}] ${message}`;

    list.prepend(item);

    while (list.children.length > 30) {

        list.removeChild(list.lastChild);

    }

}

// =========================================
// NEXT SECURITY EVENT
// =========================================

function nextScenario() {

    if (!gameActive || !answered) {
        return;
    }

    if (
        health <= 0 ||
        currentRound >= ROUNDS_PER_LEVEL - 1
    ) {

        finishLevel();

        return;

    }

    currentRound++;

    renderScenario();

    const panel = currentLevel === 1
        ? $("basic-scenario-panel")
        : $("soc-panel");

    panel.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}

// =========================================
// LOCAL STORAGE HIGH SCORES
// =========================================

function getHighScore(key) {

    try {

        return Number(
            localStorage.getItem(key)
        ) || 0;

    } catch (error) {

        return 0;

    }

}

function saveHighScore(key, value) {

    const previousScore = getHighScore(key);

    const highScore = Math.max(
        previousScore,
        value
    );

    try {

        localStorage.setItem(
            key,
            String(highScore)
        );

    } catch (error) {

        console.warn(
            "High score could not be saved."
        );

    }

    return highScore;

}

// =========================================
// PERFORMANCE RANKING
// =========================================

function getPerformanceRank(
    earnedScore,
    maximumScore,
    failed
) {

    if (failed) {
        return "Security Trainee";
    }

    const percentage =
        (earnedScore / maximumScore) * 100;

    if (percentage === 100) {

        return "Elite Cyber Defender";

    } else if (percentage >= 80) {

        return "Senior Security Analyst";

    } else if (percentage >= 60) {

        return "Cybersecurity Specialist";

    } else if (percentage >= 40) {

        return "Junior Security Analyst";

    }

    return "Security Trainee";

}

// =========================================
// FINISH LEVEL
// =========================================

function finishLevel() {

    if (!gameActive) {
        return;
    }

    gameActive = false;

    const failed = health <= 0;

    const levelPassed =
        !failed &&
        missionHistory.length === ROUNDS_PER_LEVEL;

    if (
        levelPassed &&
        !completedLevels.includes(currentLevel)
    ) {

        completedLevels.push(currentLevel);

    }

    if (gameMode === "campaign") {

        campaignScore += score;

        campaignCorrect += correctAnswers;

        campaignIncorrect += incorrectAnswers;

        campaignHistory.push(
            ...missionHistory
        );

    }

    const levelHighScore = saveHighScore(
        `cyberDefenderV2_level${currentLevel}`,
        score
    );

    setText("final-score", score);

    setText(
        "final-accuracy",
        `${calculateAccuracy(
            correctAnswers,
            incorrectAnswers
        )}%`
    );

    setText(
        "final-correct",
        correctAnswers
    );

    setText(
        "final-incorrect",
        incorrectAnswers
    );

    setText(
        "final-health",
        `${health}%`
    );

    setText(
        "high-score",
        levelHighScore
    );

    const campaignFinished =
        gameMode === "campaign" &&
        completedLevels.length === 3;

    const canAdvance =
        gameMode === "campaign" &&
        levelPassed &&
        currentLevel < 3;

    $("next-level-button").hidden =
        !canAdvance;

    if (canAdvance) {

        setText(
            "next-level-button",
            `CONTINUE TO LEVEL ${currentLevel + 1}`
        );

    }

    if (failed) {

        setText("result-icon", "⚠️");

        setText(
            "result-title",
            "Mission Failed"
        );

        setText(
            "result-message",
            "Network integrity reached 0%. Review your decisions and try the mission again."
        );

    } else if (campaignFinished) {

        setText("result-icon", "🏆");

        setText(
            "result-title",
            "Training Campaign Complete!"
        );

        setText(
            "result-message",
            "Congratulations! You successfully completed all three cybersecurity training levels."
        );

    } else {

        setText("result-icon", "🎖️");

        setText(
            "result-title",
            `Level ${currentLevel} Complete!`
        );

        setText(
            "result-message",
            canAdvance
                ? "Mission successful. You are ready to advance to the next training level."
                : "Mission successful. Review your performance and educational feedback."
        );

    }

    $("campaign-results").hidden =
        gameMode !== "campaign";

    if (gameMode === "campaign") {

        renderCampaignResults(
            campaignFinished || failed
        );

    }

    const rank = campaignFinished

        ? getPerformanceRank(
            campaignScore,
            3000,
            false
        )

        : getPerformanceRank(
            score,
            1000,
            failed
        );

    setText(
        "performance-rank",
        rank
    );

    renderMissionReview(
        campaignFinished ||
        (gameMode === "campaign" && failed)
            ? campaignHistory
            : missionHistory
    );

    updateCampaignProgress();

    showScreen("results-screen");

}

// =========================================
// CAMPAIGN RESULTS
// =========================================

function renderCampaignResults(campaignEnded) {

    setText(
        "final-campaign-score",
        `${campaignScore.toLocaleString()} / 3,000`
    );

    setText(
        "levels-completed",
        `${completedLevels.length} / 3`
    );

    setText(
        "campaign-accuracy",
        `${calculateAccuracy(
            campaignCorrect,
            campaignIncorrect
        )}%`
    );

    const key = "cyberDefenderV2_campaign";

    const highScore = campaignEnded

        ? saveHighScore(
            key,
            campaignScore
        )

        : getHighScore(key);

    setText(
        "campaign-high-score",
        highScore.toLocaleString()
    );

}

// =========================================
// SECURITY DECISION REVIEW
// =========================================

function renderMissionReview(history) {

    const container = $("mission-review");

    container.replaceChildren();

    history.forEach(entry => {

        const article =
            document.createElement("article");

        article.className =
            `review-item ${
                entry.isCorrect
                    ? "correct"
                    : "incorrect"
            }`;

        const heading =
            document.createElement("h4");

        heading.textContent =
            `Level ${entry.level} | Event ${entry.round}: ${entry.title}`;

        const status =
            document.createElement("p");

        status.className = "review-status";

        status.textContent =
            entry.isCorrect
                ? "✓ Correct decision"
                : "✗ Incorrect decision";

        const selected =
            createReviewLine(
                "Your response: ",
                entry.selectedLabel
            );

        const correct =
            createReviewLine(
                "Recommended response: ",
                entry.correctLabel
            );

        const explanation =
            createReviewLine(
                "Explanation: ",
                entry.explanation
            );

        article.append(
            heading,
            status,
            selected,
            correct,
            explanation
        );

        container.appendChild(article);

    });

}

function createReviewLine(label, value) {

    const paragraph =
        document.createElement("p");

    const strong =
        document.createElement("strong");

    strong.textContent = label;

    paragraph.append(
        strong,
        document.createTextNode(value)
    );

    return paragraph;

}

// =========================================
// CAMPAIGN LEVEL ADVANCEMENT
// =========================================

function advanceLevel() {

    if (
        gameMode !== "campaign" ||
        gameActive ||
        health <= 0 ||
        currentLevel >= 3 ||
        !completedLevels.includes(currentLevel)
    ) {

        return;

    }

    startLevel(currentLevel + 1);

}

// =========================================
// RESTART AND REPLAY
// =========================================

function restartMission() {

    if (
        !window.confirm(
            "Restart this mission? Current level progress will be lost."
        )
    ) {

        return;

    }

    startLevel(currentLevel);

}

function playAgain() {

    if (gameMode === "campaign") {

        startGame(1, "campaign");

    } else {

        startGame(currentLevel, "single");

    }

}

// =========================================
// EVENT LISTENERS
// =========================================

function initializeEventListeners() {

    $("start-button").addEventListener(
        "click",
        () => startGame(1, "campaign")
    );

    for (let level = 1; level <= 3; level++) {

        $(`level${level}-button`).addEventListener(
            "click",
            () => startGame(level, "single")
        );

    }

    ACTION_IDS.forEach(slot => {

        const button = $(`${slot}-button`);

        button.addEventListener(
            "click",
            () => submitDecision(
                button.dataset.action
            )
        );

    });

    $("next-button").addEventListener(
        "click",
        nextScenario
    );

    $("next-level-button").addEventListener(
        "click",
        advanceLevel
    );

    $("restart-button").addEventListener(
        "click",
        restartMission
    );

    $("exit-button").addEventListener(
        "click",
        () => {

            if (
                window.confirm(
                    "Return to level selection? Current mission progress will be lost."
                )
            ) {

                returnToMenu();

            }

        }
    );

    $("play-again-button").addEventListener(
        "click",
        playAgain
    );

    $("instructions-button").addEventListener(
        "click",
        returnToMenu
    );

    // Keyboard Controls

    document.addEventListener(
        "keydown",
        event => {

            if (
                !gameActive ||
                event.repeat ||
                event.ctrlKey ||
                event.altKey ||
                event.metaKey
            ) {

                return;

            }

            if (
                event.target.matches(
                    "input, textarea, select, [contenteditable]"
                )
            ) {

                return;

            }

            if (
                !answered &&
                ["1", "2", "3"].includes(event.key)
            ) {

                event.preventDefault();

                const index =
                    Number(event.key) - 1;

                const option =
                    displayedOptions[index];

                if (option) {

                    submitDecision(option.id);

                }

            } else if (
                answered &&
                event.key === "Enter" &&
                !event.target.closest("button, a")
            ) {

                event.preventDefault();

                nextScenario();

            }

        }
    );

}

// =========================================
// INITIALIZE GAME
// =========================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        initializeEventListeners();

        loadDatabases();

    }
);
