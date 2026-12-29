const SIZE = 9;
const LEVELS = [
  {
    label: "LEVEL 01 / TUTORIAL",
    titleMain: "Learn to",
    titleAccent: "shift gravity.",
    description: "Collect three shards, then reach the portal. The side lanes are blocked mid-board, so weave through the center; marked lanes are safe.",
    startStatus: "Step 1: Steer with WASD. Use arrow keys to set gravity.",
    completionEyebrow: "TUTORIAL CLEARED",
    map: [
      "#########",
      "#+++++++#",
      "#+.....+#",
      "#+.##..+#",
      "##.....##",
      "#+..#..+#",
      "#+.....+#",
      "#+++++++#",
      "#########"
    ],
    start: { x: 1, y: 1 },
    shards: [{ x: 7, y: 1 }, { x: 1, y: 7 }, { x: 7, y: 7 }],
    hazards: [],
    portal: { x: 4, y: 1 },
    highlightAllPaths: false,
    isTutorial: true
  },
  {
    label: "LEVEL 02 / GRAVITY MAZE",
    titleMain: "Master the",
    titleAccent: "gravity maze.",
    description: "Four shards sit in separated chambers. Switch gravity to thread the narrow lanes, then time your crossing past the central patrol.",
    startStatus: "Level 02: Use gravity switches to navigate the maze. Watch the central patrol.",
    completionEyebrow: "MAZE CLEARED",
    map: [
      "#########",
      "#...#...#",
      "#.#.#.#.#",
      "#...#...#",
      "###...###",
      "#...#...#",
      "#...#...#",
      "#.......#",
      "#########"
    ],
    start: { x: 1, y: 1 },
    shards: [{ x: 3, y: 1 }, { x: 7, y: 1 }, { x: 1, y: 6 }, { x: 7, y: 6 }],
    hazards: [{ x: 4, y: 4, from: { x: 3, y: 4 }, to: { x: 5, y: 4 }, direction: 1, speed: 0.9 }],
    portal: { x: 4, y: 7 },
    highlightAllPaths: true,
    isTutorial: false
  },
  {
    label: "LEVEL 03 / TWIN PATROL",
    titleMain: "Survive the",
    titleAccent: "twin patrol.",
    description: "Collect five shards in a tighter maze. Two moving hazards patrol the only narrow crossings, so watch their timing before you commit.",
    startStatus: "Level 03: Find all five shards, time your crossings, and reach the lower portal.",
    completionEyebrow: "TWIN PATROL CLEARED",
    map: [
      "#########",
      "#...#...#",
      "#.#.#.#.#",
      "#.#...#.#",
      "#.###.#.#",
      "#.....#.#",
      "###.#...#",
      "#.......#",
      "#########"
    ],
    start: { x: 1, y: 1 },
    shards: [
      { x: 3, y: 1 },
      { x: 5, y: 1 },
      { x: 7, y: 3 },
      { x: 1, y: 5 },
      { x: 2, y: 7 }
    ],
    hazards: [
      { x: 3, y: 3, from: { x: 3, y: 3 }, to: { x: 5, y: 3 }, direction: 1, speed: 0.9 },
      { x: 5, y: 5, from: { x: 5, y: 5 }, to: { x: 5, y: 6 }, direction: 1, speed: 0.65 }
    ],
    portal: { x: 4, y: 7 },
    highlightAllPaths: true,
    isTutorial: false
  }
];

let currentLevelIndex = 0;
let currentLevel = LEVELS[currentLevelIndex];
const LEVEL_COMPLETION_SCORE = 1000;
const LEVEL_TIME_LIMIT = 60;
const scoredLevels = new Set();
let score = 0;
let timeRemaining = LEVEL_TIME_LIMIT;
let MAP = currentLevel.map;
let START = currentLevel.start;
let SHARD_STARTS = currentLevel.shards;
let HAZARDS = currentLevel.hazards;
let PORTAL = currentLevel.portal;
const GRAVITY_DIRECTIONS = [
  { name: "Down", arrow: "↓", x: 0, y: 1 },
  { name: "Left", arrow: "←", x: -1, y: 0 },
  { name: "Up", arrow: "↑", x: 0, y: -1 },
  { name: "Right", arrow: "→", x: 1, y: 0 }
];
const BALL_RADIUS = 0.32;
const HAZARD_RADIUS = 0.34;
const GRAVITY_ACCELERATION = 8;
const STEERING_ACCELERATION = 18;
const MAX_SPEED = 3.2;
const DRAG = 2.2;

const board = document.querySelector("#game-board");
const shardCount = document.querySelector("#shard-count");
const moveCount = document.querySelector("#move-count");
const gravityLabel = document.querySelector("#gravity-label");
const gravityArrow = document.querySelector("#gravity-arrow");
const statusMessage = document.querySelector("#status-message");
const boardHint = document.querySelector("#board-hint");
const completionOverlay = document.querySelector("#completion-overlay");
const completionAction = document.querySelector("#completion-action");
const completionReplayButton = document.querySelector("#completion-replay-button");
const completionRestartButton = document.querySelector("#completion-restart-button");
const levelEyebrow = document.querySelector("#level-eyebrow");
const levelTitleMain = document.querySelector("#level-title-main");
const levelTitleAccent = document.querySelector("#level-title-accent");
const levelDescription = document.querySelector("#level-description");
const levelLabel = document.querySelector("#level-label");
const completionEyebrow = document.querySelector("#completion-eyebrow");
const completionTitle = document.querySelector("#completion-title");
const completionMessage = document.querySelector("#completion-message");
const completionIcon = document.querySelector("#completion-icon");
const completionScore = document.querySelector("#completion-score");
const scoreValue = document.querySelector("#score-value");
const timerValue = document.querySelector("#timer-value");
const hudLevelValue = document.querySelector("#hud-level-value");

let player;
let velocity;
let heldInputs;
let shards;
let gravityIndex;
let moves;
let won;
let lost;
let previousFrameTime;
let animationFrameId;
let boardMetrics;
let displayedTimerValue;
let playerBallElement;
let hazardElements = [];

function formatTime(seconds) {
  const totalSeconds = Math.ceil(Math.max(0, seconds));
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function updateTimerDisplay() {
  const formattedTime = formatTime(timeRemaining);
  if (formattedTime !== displayedTimerValue) {
    displayedTimerValue = formattedTime;
    timerValue.textContent = formattedTime;
  }
  timerValue.classList.toggle("urgent", timeRemaining <= 10);
}

function isWall(x, y) {
  return x < 0 || y < 0 || x >= SIZE || y >= SIZE || MAP[y][x] === "#";
}

function isPositionBlocked(x, y) {
  const minX = Math.floor(x - BALL_RADIUS + 0.5);
  const maxX = Math.floor(x + BALL_RADIUS + 0.5);
  const minY = Math.floor(y - BALL_RADIUS + 0.5);
  const maxY = Math.floor(y + BALL_RADIUS + 0.5);

  for (let tileY = minY; tileY <= maxY; tileY += 1) {
    for (let tileX = minX; tileX <= maxX; tileX += 1) {
      if (!isWall(tileX, tileY)) continue;
      const closestX = Math.max(tileX - 0.5, Math.min(x, tileX + 0.5));
      const closestY = Math.max(tileY - 0.5, Math.min(y, tileY + 0.5));
      const distanceX = x - closestX;
      const distanceY = y - closestY;
      if (distanceX * distanceX + distanceY * distanceY <= BALL_RADIUS * BALL_RADIUS) return true;
    }
  }
  return false;
}

function collectShards() {
  let collectedAny = false;
  for (const shard of shards) {
    if (shard.collected) continue;
    const distance = Math.hypot(player.x - shard.x, player.y - shard.y);
    if (distance <= BALL_RADIUS + 0.13) {
      shard.collected = true;
      collectedAny = true;
    }
  }
  if (collectedAny) {
    const collectedCount = shards.filter(shard => shard.collected).length;
    if (currentLevel.isTutorial) {
      statusMessage.textContent = collectedCount === SHARD_STARTS.length
        ? "Step 3: All shards found. Reach the portal at the top."
        : collectedCount === 1
          ? "Step 2: Use the arrow keys to redirect gravity around obstacles."
          : "Great! One shard left. Follow the marked paths.";
    } else {
      const shardsRemaining = SHARD_STARTS.length - collectedCount;
      statusMessage.textContent = shardsRemaining === 0
        ? "All shards found. Navigate to the portal in the lower center."
        : `Shard collected. ${shardsRemaining} remain in the maze.`;
    }
  }
  return collectedAny;
}

function updateBoardObjects() {
  const firstTile = board.firstElementChild;
  if (!playerBallElement || !firstTile) return;

  if (!boardMetrics) {
    const boardRect = board.getBoundingClientRect();
    const tileRect = firstTile.getBoundingClientRect();
    const gapX = Number.parseFloat(getComputedStyle(board).columnGap) || 0;
    const gapY = Number.parseFloat(getComputedStyle(board).rowGap) || 0;
    boardMetrics = {
      originX: tileRect.left - boardRect.left + tileRect.width / 2,
      originY: tileRect.top - boardRect.top + tileRect.height / 2,
      stepX: tileRect.width + gapX,
      stepY: tileRect.height + gapY,
      tileSize: Math.min(tileRect.width, tileRect.height)
    };
  }

  const placeObject = (element, x, y, scale) => {
    const centerX = boardMetrics.originX + x * boardMetrics.stepX;
    const centerY = boardMetrics.originY + y * boardMetrics.stepY;
    const diameter = boardMetrics.tileSize * scale;
    element.style.width = `${diameter}px`;
    element.style.height = `${diameter}px`;
    element.style.left = `${centerX}px`;
    element.style.top = `${centerY}px`;
  };

  placeObject(playerBallElement, player.x, player.y, 0.64);
  hazardElements.forEach((element, index) => {
    const hazard = HAZARDS[index];
    if (hazard) placeObject(element, hazard.x, hazard.y, 0.68);
  });
}

function render() {
  board.replaceChildren();
  boardMetrics = undefined;
  playerBallElement = undefined;
  hazardElements = [];
  const shardsCollected = shards.filter(shard => shard.collected).length;

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.setAttribute("role", "gridcell");
      if (START.x === x && START.y === y) tile.classList.add("spawn-point");

      const isPath = MAP[y][x] === "+" || (currentLevel.highlightAllPaths && MAP[y][x] !== "#");
      if (isPath) tile.classList.add("path");

      if (MAP[y][x] === "#") {
        tile.classList.add("wall");
        const isBoundary = x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1;
        tile.classList.add(isBoundary ? "boundary" : "obstacle");
        tile.setAttribute("aria-label", isBoundary ? "Arena boundary" : "Stationary obstacle");
      } else if (PORTAL.x === x && PORTAL.y === y) {
        tile.classList.add("portal");
        if (shardsCollected < SHARD_STARTS.length) tile.classList.add("locked");
        tile.textContent = "◎";
        tile.setAttribute("aria-label", shardsCollected === SHARD_STARTS.length
          ? "Goal: open portal"
          : "Locked goal: collect all energy shards to open the portal");
      } else {
        const shard = shards.find(item => item.x === x && item.y === y);
        if (shard && !shard.collected) {
          tile.classList.add("shard");
          tile.textContent = "✦";
          tile.setAttribute("aria-label", "Energy shard");
        } else {
          tile.setAttribute("aria-label", isPath ? "Puzzle path" : "Open arena");
        }
      }

      board.append(tile);
    }
  }

  const ball = document.createElement("span");
  ball.className = "player-ball";
  ball.setAttribute("role", "img");
  ball.setAttribute("aria-label", "Player ball");
  playerBallElement = ball;
  HAZARDS.forEach(() => {
    const hazard = document.createElement("span");
    hazard.className = "hazard-object";
    hazard.textContent = "✹";
    hazard.setAttribute("role", "img");
    hazard.setAttribute("aria-label", "Moving hazard. Contact ends the level.");
    hazardElements.push(hazard);
    board.append(hazard);
  });
  board.append(ball);

  shardCount.innerHTML = `${shardsCollected} <span>/ ${SHARD_STARTS.length}</span>`;
  moveCount.textContent = String(moves);
  scoreValue.textContent = score.toLocaleString();
  hudLevelValue.textContent = String(currentLevelIndex + 1).padStart(2, "0");
  updateTimerDisplay();
  gravityLabel.textContent = GRAVITY_DIRECTIONS[gravityIndex].name;
  gravityArrow.textContent = GRAVITY_DIRECTIONS[gravityIndex].arrow;
  boardHint.textContent = lost
    ? timeRemaining <= 0 ? "TIME UP — RUN OVER" : "HAZARD HIT — RUN OVER"
    : won
      ? "LEVEL COMPLETE"
    : shardsCollected === SHARD_STARTS.length
      ? "PORTAL OPEN — REACH IT"
      : `${shardsCollected} / ${SHARD_STARTS.length} SHARDS`;
  board.classList.toggle("won", won);
  board.classList.toggle("lost", lost);
  updateBoardObjects();
}

function moveHazards(deltaTime) {
  for (const hazard of HAZARDS) {
    const target = hazard.direction > 0 ? hazard.to : hazard.from;
    const distanceX = target.x - hazard.x;
    const distanceY = target.y - hazard.y;
    const distance = Math.hypot(distanceX, distanceY);
    const travel = hazard.speed * deltaTime;

    if (distance <= travel) {
      hazard.x = target.x;
      hazard.y = target.y;
      hazard.direction *= -1;
    } else {
      hazard.x += distanceX / distance * travel;
      hazard.y += distanceY / distance * travel;
    }
  }
}

function showCompletion(outcome) {
  completionOverlay.classList.toggle("won", outcome === "won");
  completionOverlay.classList.toggle("lost", outcome === "lost");
  completionOverlay.hidden = false;
  (completionAction.hidden ? completionReplayButton : completionAction).focus();
}

function hitHazard() {
  if (won || lost) return false;
  const touchingHazard = HAZARDS.some(hazard => (
    Math.hypot(player.x - hazard.x, player.y - hazard.y) <= BALL_RADIUS + HAZARD_RADIUS
  ));
  if (!touchingHazard) return false;

  lost = true;
  velocity.x = 0;
  velocity.y = 0;
  statusMessage.textContent = "Hazard hit! Restart the level and try another route.";
  completionEyebrow.textContent = "HAZARD HIT";
  completionIcon.textContent = "×";
  completionTitle.textContent = `Level ${String(currentLevelIndex + 1).padStart(2, "0")} failed.`;
  completionMessage.textContent = "Your ball touched a hazard. Restart and find a safer path.";
  completionScore.textContent = `No points this time · Total score: ${score.toLocaleString()}`;
  completionAction.hidden = true;
  completionReplayButton.hidden = false;
  completionReplayButton.textContent = `Replay Level ${String(currentLevelIndex + 1).padStart(2, "0")} ↻`;
  showCompletion("lost");
  return true;
}

function timeOut() {
  lost = true;
  velocity.x = 0;
  velocity.y = 0;
  statusMessage.textContent = "Time's up! Restart the level and try again.";
  completionEyebrow.textContent = "TIME UP";
  completionIcon.textContent = "×";
  completionTitle.textContent = `Level ${String(currentLevelIndex + 1).padStart(2, "0")} failed.`;
  completionMessage.textContent = "The countdown reached zero. Retry this level to try again.";
  completionScore.textContent = `No points this time · Total score: ${score.toLocaleString()}`;
  completionAction.hidden = true;
  completionReplayButton.hidden = false;
  completionReplayButton.textContent = `Replay Level ${String(currentLevelIndex + 1).padStart(2, "0")} ↻`;
  showCompletion("lost");
}

function checkWin() {
  if (lost || won) return false;
  const allCollected = shards.every(shard => shard.collected);
  const distanceToPortal = Math.hypot(player.x - PORTAL.x, player.y - PORTAL.y);
  if (allCollected && distanceToPortal <= BALL_RADIUS + 0.15) {
    won = true;
    velocity.x = 0;
    velocity.y = 0;
    const earnedBonus = !scoredLevels.has(currentLevelIndex);
    if (earnedBonus) {
      scoredLevels.add(currentLevelIndex);
      score += LEVEL_COMPLETION_SCORE;
    }
    statusMessage.textContent = `Level ${String(currentLevelIndex + 1).padStart(2, "0")} complete!`;
    completionEyebrow.textContent = currentLevel.completionEyebrow;
    completionIcon.textContent = "✓";
    completionTitle.textContent = `Level ${String(currentLevelIndex + 1).padStart(2, "0")} complete.`;
    completionMessage.textContent = "You collected every shard and reached the portal.";
    completionScore.textContent = earnedBonus
      ? `+${LEVEL_COMPLETION_SCORE.toLocaleString()} points · Total score: ${score.toLocaleString()}`
      : `Level bonus already earned · Total score: ${score.toLocaleString()}`;
    const hasNextLevel = currentLevelIndex + 1 < LEVELS.length;
    completionAction.hidden = !hasNextLevel;
    if (hasNextLevel) {
      completionAction.innerHTML = `Continue to Level ${String(currentLevelIndex + 2).padStart(2, "0")} <span>→</span>`;
    }
    completionReplayButton.hidden = false;
    completionReplayButton.textContent = `Replay Level ${String(currentLevelIndex + 1).padStart(2, "0")} ↻`;
    showCompletion("won");
    return true;
  }
  if (!allCollected && distanceToPortal <= BALL_RADIUS + 0.15) {
    statusMessage.textContent = `The portal is locked. Collect all ${SHARD_STARTS.length} shards first.`;
  }
  return false;
}

function setGravity(directionIndex) {
  if (won || lost) return;
  if (gravityIndex === directionIndex) return;
  gravityIndex = directionIndex;
  moves += 1;
  statusMessage.textContent = `Gravity set to ${GRAVITY_DIRECTIONS[gravityIndex].name.toLowerCase()}.`;
  render();
}

function cycleGravity() {
  setGravity((gravityIndex + 1) % GRAVITY_DIRECTIONS.length);
}

function addMove() {
  moves += 1;
  moveCount.textContent = String(moves);
}

function getSteeringInput() {
  const x = Number(heldInputs.has("d") || heldInputs.has("right"))
    - Number(heldInputs.has("a") || heldInputs.has("left"));
  const y = Number(heldInputs.has("s") || heldInputs.has("down"))
    - Number(heldInputs.has("w") || heldInputs.has("up"));
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x, y };
}

function updatePhysics(deltaTime) {
  if (won || lost) return;

  timeRemaining = Math.max(0, timeRemaining - deltaTime);
  updateTimerDisplay();
  if (timeRemaining === 0) {
    timeOut();
    render();
    return;
  }

  moveHazards(deltaTime);
  const gravity = GRAVITY_DIRECTIONS[gravityIndex];
  const input = getSteeringInput();
  velocity.x += (gravity.x * GRAVITY_ACCELERATION + input.x * STEERING_ACCELERATION) * deltaTime;
  velocity.y += (gravity.y * GRAVITY_ACCELERATION + input.y * STEERING_ACCELERATION) * deltaTime;
  velocity.x *= Math.exp(-DRAG * deltaTime);
  velocity.y *= Math.exp(-DRAG * deltaTime);

  const speed = Math.hypot(velocity.x, velocity.y);
  if (speed > MAX_SPEED) {
    velocity.x = velocity.x / speed * MAX_SPEED;
    velocity.y = velocity.y / speed * MAX_SPEED;
  }

  const maxStep = 0.12;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(velocity.x), Math.abs(velocity.y)) * deltaTime / maxStep));
  const stepTime = deltaTime / steps;
  let collected = false;

  for (let step = 0; step < steps; step += 1) {
    const nextX = player.x + velocity.x * stepTime;
    if (isPositionBlocked(nextX, player.y)) velocity.x = 0;
    else player.x = nextX;

    const nextY = player.y + velocity.y * stepTime;
    if (isPositionBlocked(player.x, nextY)) velocity.y = 0;
    else player.y = nextY;

    collected = collectShards() || collected;
    if (hitHazard()) {
      render();
      return;
    }
  }

  const completed = checkWin();
  if (collected || completed) render();
  updateBoardObjects();
}

function animate(timestamp) {
  animationFrameId = undefined;
  if (won || lost) {
    previousFrameTime = undefined;
    return;
  }
  if (previousFrameTime === undefined) previousFrameTime = timestamp;
  const deltaTime = Math.min((timestamp - previousFrameTime) / 1000, 0.05);
  previousFrameTime = timestamp;
  updatePhysics(deltaTime);
  if (won || lost) previousFrameTime = undefined;
  else animationFrameId = window.requestAnimationFrame(animate);
}

function startAnimation() {
  if (animationFrameId !== undefined) return;
  previousFrameTime = undefined;
  animationFrameId = window.requestAnimationFrame(animate);
}

function loadLevel(levelIndex) {
  currentLevelIndex = levelIndex;
  currentLevel = LEVELS[currentLevelIndex];
  MAP = currentLevel.map;
  START = currentLevel.start;
  SHARD_STARTS = currentLevel.shards;
  HAZARDS = currentLevel.hazards.map(hazard => ({
    ...hazard,
    from: { ...hazard.from },
    to: { ...hazard.to }
  }));
  PORTAL = currentLevel.portal;
  document.title = `Gravity Grid — Level ${String(currentLevelIndex + 1).padStart(2, "0")}`;
  levelEyebrow.textContent = currentLevel.label;
  levelTitleMain.textContent = currentLevel.titleMain;
  levelTitleAccent.textContent = currentLevel.titleAccent;
  levelDescription.textContent = currentLevel.description;
  levelLabel.textContent = `${currentLevel.label.split(" / ")[0]} / 09 × 09`;
  player = { ...START };
  velocity = { x: 0, y: 0 };
  heldInputs.clear();
  shards = SHARD_STARTS.map(shard => ({ ...shard, collected: false }));
  gravityIndex = 0;
  moves = 0;
  timeRemaining = LEVEL_TIME_LIMIT;
  won = false;
  lost = false;
  completionOverlay.classList.remove("won", "lost");
  completionAction.hidden = false;
  completionReplayButton.hidden = true;
  completionOverlay.hidden = true;
  statusMessage.textContent = currentLevel.startStatus;
  render();
  startAnimation();
}

function resetGame() {
  loadLevel(currentLevelIndex);
}

function restartRun() {
  score = 0;
  scoredLevels.clear();
  loadLevel(0);
}

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  if ((won || lost) && key !== "r") return;
  const gravityKeys = { arrowdown: 0, arrowleft: 1, arrowup: 2, arrowright: 3 };

  if (Object.prototype.hasOwnProperty.call(gravityKeys, key)) {
    event.preventDefault();
    setGravity(gravityKeys[key]);
  } else if (["w", "a", "s", "d"].includes(key)) {
    event.preventDefault();
    if (!heldInputs.has(key)) addMove();
    heldInputs.add(key);
  } else if (key === " " || key === "spacebar") {
    event.preventDefault();
    if (!event.repeat) cycleGravity();
  } else if (key === "r") {
    resetGame();
  }
});

document.addEventListener("keyup", event => {
  heldInputs.delete(event.key.toLowerCase());
});
window.addEventListener("blur", () => heldInputs.clear());

document.querySelector("#shift-button").addEventListener("click", cycleGravity);
document.querySelector("#reset-button").addEventListener("click", restartRun);
completionRestartButton.addEventListener("click", restartRun);
completionAction.addEventListener("click", () => loadLevel(currentLevelIndex + 1));
completionReplayButton.addEventListener("click", resetGame);
document.querySelectorAll("[data-move]").forEach(button => {
  const input = button.dataset.move;
  const startInput = event => {
    event.preventDefault();
    if (!heldInputs.has(input)) addMove();
    heldInputs.add(input);
    if (button.setPointerCapture && event.pointerId !== undefined) button.setPointerCapture(event.pointerId);
  };
  const stopInput = () => heldInputs.delete(input);

  button.addEventListener("pointerdown", startInput);
  button.addEventListener("pointerup", stopInput);
  button.addEventListener("pointercancel", stopInput);
  button.addEventListener("lostpointercapture", stopInput);
  button.addEventListener("click", event => {
    if (event.detail !== 0) return;
    startInput(event);
    window.setTimeout(stopInput, 160);
  });
});

heldInputs = new Set();
loadLevel(currentLevelIndex);
window.addEventListener("resize", () => {
  boardMetrics = undefined;
  updateBoardObjects();
});
