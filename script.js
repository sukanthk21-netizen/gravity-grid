const SIZE = 9;
const MAP = [
  "#########",
  "#+++++++#",
  "#+.....+#",
  "#+.##..+#",
  "#+.....+#",
  "#+..#..+#",
  "#+.....+#",
  "#+++++++#",
  "#########"
];

const START = { x: 1, y: 1 };
const SHARD_STARTS = [{ x: 7, y: 1 }, { x: 1, y: 7 }, { x: 7, y: 7 }];
const PORTAL = { x: 4, y: 1 };
const GRAVITY_DIRECTIONS = [
  { name: "Down", arrow: "↓", x: 0, y: 1 },
  { name: "Left", arrow: "←", x: -1, y: 0 },
  { name: "Up", arrow: "↑", x: 0, y: -1 },
  { name: "Right", arrow: "→", x: 1, y: 0 }
];
const BALL_RADIUS = 0.28;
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
const replayButton = document.querySelector("#replay-button");

let player;
let velocity;
let heldInputs;
let shards;
let gravityIndex;
let moves;
let won;
let previousFrameTime;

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
    statusMessage.textContent = collectedCount === SHARD_STARTS.length
      ? "Step 3: All shards found. Reach the portal at the top."
      : collectedCount === 1
        ? "Step 2: Use the arrow keys to redirect gravity around obstacles."
        : "Great! One shard left. Follow the marked paths.";
  }
  return collectedAny;
}

function updateBallPosition() {
  const ball = board.querySelector(".player-ball");
  const firstTile = board.querySelector(".tile");
  if (!ball || !firstTile) return;

  const boardRect = board.getBoundingClientRect();
  const tileRect = firstTile.getBoundingClientRect();
  const gapX = Number.parseFloat(getComputedStyle(board).columnGap) || 0;
  const gapY = Number.parseFloat(getComputedStyle(board).rowGap) || 0;
  const centerX = tileRect.left - boardRect.left + tileRect.width / 2 + player.x * (tileRect.width + gapX);
  const centerY = tileRect.top - boardRect.top + tileRect.height / 2 + player.y * (tileRect.height + gapY);
  const diameter = Math.min(tileRect.width, tileRect.height) * 0.64;

  ball.style.width = `${diameter}px`;
  ball.style.height = `${diameter}px`;
  ball.style.left = `${centerX}px`;
  ball.style.top = `${centerY}px`;
}

function render() {
  board.replaceChildren();
  const shardsCollected = shards.filter(shard => shard.collected).length;

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.setAttribute("role", "gridcell");
      if (START.x === x && START.y === y) tile.classList.add("spawn-point");

      if (MAP[y][x] === "+") tile.classList.add("path");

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
          tile.setAttribute("aria-label", MAP[y][x] === "+" ? "Puzzle path" : "Open arena");
        }
      }

      board.append(tile);
    }
  }

  const ball = document.createElement("span");
  ball.className = "player-ball";
  ball.setAttribute("role", "img");
  ball.setAttribute("aria-label", "Player ball");
  board.append(ball);

  shardCount.innerHTML = `${shardsCollected} <span>/ ${SHARD_STARTS.length}</span>`;
  moveCount.textContent = String(moves);
  gravityLabel.textContent = GRAVITY_DIRECTIONS[gravityIndex].name;
  gravityArrow.textContent = GRAVITY_DIRECTIONS[gravityIndex].arrow;
  boardHint.textContent = won
    ? "LEVEL COMPLETE"
    : shardsCollected === SHARD_STARTS.length
      ? "PORTAL OPEN — REACH IT"
      : `${shardsCollected} / ${SHARD_STARTS.length} SHARDS`;
  board.classList.toggle("won", won);
  updateBallPosition();
}

function checkWin() {
  const allCollected = shards.every(shard => shard.collected);
  const distanceToPortal = Math.hypot(player.x - PORTAL.x, player.y - PORTAL.y);
  if (allCollected && distanceToPortal <= BALL_RADIUS + 0.15) {
    won = true;
    velocity.x = 0;
    velocity.y = 0;
    statusMessage.textContent = "Goal reached! Sector complete.";
    completionOverlay.hidden = false;
    replayButton.focus();
    return true;
  }
  if (!allCollected && distanceToPortal <= BALL_RADIUS + 0.15) {
    statusMessage.textContent = "The portal is locked. Collect all three shards first.";
  }
  return false;
}

function setGravity(directionIndex) {
  if (won) return;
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
  if (won) return;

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
  }

  const completed = checkWin();
  if (collected || completed) render();
  updateBallPosition();
}

function animate(timestamp) {
  if (previousFrameTime === undefined) previousFrameTime = timestamp;
  const deltaTime = Math.min((timestamp - previousFrameTime) / 1000, 0.05);
  previousFrameTime = timestamp;
  updatePhysics(deltaTime);
  window.requestAnimationFrame(animate);
}

function resetGame() {
  player = { ...START };
  velocity = { x: 0, y: 0 };
  heldInputs.clear();
  shards = SHARD_STARTS.map(shard => ({ ...shard, collected: false }));
  gravityIndex = 0;
  moves = 0;
  won = false;
  completionOverlay.hidden = true;
  statusMessage.textContent = "Step 1: Steer with WASD. Use arrow keys to set gravity.";
  render();
}

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  if (won && key !== "r") return;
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
document.querySelector("#reset-button").addEventListener("click", resetGame);
replayButton.addEventListener("click", resetGame);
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
resetGame();
window.requestAnimationFrame(animate);
window.addEventListener("resize", updateBallPosition);
