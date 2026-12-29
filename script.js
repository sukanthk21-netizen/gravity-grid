const SIZE = 9;
const MAP = [
  "#########",
  "#.......#",
  "#.#...#.#",
  "#.#.#.#.#",
  "#...#...#",
  "###.#.###",
  "#.......#",
  "#.......#",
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
const GRAVITY_INTERVAL = 320;

const board = document.querySelector("#game-board");
const shardCount = document.querySelector("#shard-count");
const moveCount = document.querySelector("#move-count");
const gravityLabel = document.querySelector("#gravity-label");
const gravityArrow = document.querySelector("#gravity-arrow");
const statusMessage = document.querySelector("#status-message");
const boardHint = document.querySelector("#board-hint");

let player;
let shards;
let gravityIndex;
let moves;
let won;

function isWall(x, y) {
  return x < 0 || y < 0 || x >= SIZE || y >= SIZE || MAP[y][x] === "#";
}

function collectShard() {
  const shard = shards.find(item => !item.collected && item.x === player.x && item.y === player.y);
  if (shard) {
    shard.collected = true;
    statusMessage.textContent = "Energy shard secured. Keep going!";
  }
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

      if (MAP[y][x] === "#") {
        tile.classList.add("wall");
        tile.setAttribute("aria-label", "Wall");
      } else if (player.x === x && player.y === y) {
        tile.classList.add("player");
        tile.setAttribute("aria-label", START.x === x && START.y === y ? "Player ball at starting position" : "Player ball");
        const icon = document.createElement("span");
        icon.className = "player-icon";
        tile.append(icon);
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
          tile.setAttribute("aria-label", "Empty space");
        }
      }

      board.append(tile);
    }
  }

  shardCount.innerHTML = `${shardsCollected} <span>/ ${SHARD_STARTS.length}</span>`;
  moveCount.textContent = String(moves);
  gravityLabel.textContent = GRAVITY_DIRECTIONS[gravityIndex].name;
  gravityArrow.textContent = GRAVITY_DIRECTIONS[gravityIndex].arrow;
  boardHint.textContent = won ? "GOAL REACHED" : shardsCollected === SHARD_STARTS.length ? "GOAL OPEN — REACH PORTAL" : "GOAL: COLLECT 3 SHARDS";
  board.classList.toggle("won", won);
}

function attemptMove(dx, dy) {
  if (won) return;
  const nextX = player.x + dx;
  const nextY = player.y + dy;
  if (isWall(nextX, nextY)) return;

  player.x = nextX;
  player.y = nextY;
  moves += 1;
  collectShard();
  checkWin();
  render();
}

function applyGravity() {
  if (won) return;
  const gravity = GRAVITY_DIRECTIONS[gravityIndex];
  if (isWall(player.x + gravity.x, player.y + gravity.y)) return;
  player.x += gravity.x;
  player.y += gravity.y;
  collectShard();
  checkWin();
  render();
}

function switchGravity() {
  if (won) return;
  setGravity((gravityIndex + 1) % GRAVITY_DIRECTIONS.length);
}

function setGravity(directionIndex) {
  if (won) return;
  if (gravityIndex === directionIndex) {
    statusMessage.textContent = `Gravity is already ${GRAVITY_DIRECTIONS[gravityIndex].name.toLowerCase()}.`;
    return;
  }
  gravityIndex = directionIndex;
  moves += 1;
  statusMessage.textContent = `Gravity set to ${GRAVITY_DIRECTIONS[gravityIndex].name.toLowerCase()}.`;
  render();
}

function checkWin() {
  const allCollected = shards.every(shard => shard.collected);
  if (allCollected && player.x === PORTAL.x && player.y === PORTAL.y) {
    won = true;
    statusMessage.textContent = "Goal reached! Sector complete.";
  } else if (player.x === PORTAL.x && player.y === PORTAL.y && !allCollected) {
    statusMessage.textContent = "The portal needs all three energy shards.";
  }
}

function resetGame() {
  player = { ...START };
  shards = SHARD_STARTS.map(shard => ({ ...shard, collected: false }));
  gravityIndex = 0;
  moves = 0;
  won = false;
  statusMessage.textContent = "Use WASD to steer, arrow keys to set gravity, and Space to cycle.";
  render();
}

document.addEventListener("keydown", event => {
  const key = event.key.toLowerCase();
  const gravityKeys = {
    arrowdown: 0,
    arrowleft: 1,
    arrowup: 2,
    arrowright: 3
  };
  const movement = {
    w: [0, -1],
    s: [0, 1],
    a: [-1, 0],
    d: [1, 0]
  }[key];

  if (Object.prototype.hasOwnProperty.call(gravityKeys, key)) {
    event.preventDefault();
    setGravity(gravityKeys[key]);
  } else if (movement) {
    event.preventDefault();
    attemptMove(movement[0], movement[1]);
  } else if (key === " " || key === "spacebar") {
    event.preventDefault();
    switchGravity();
  } else if (key === "r") {
    resetGame();
  }
});

document.querySelector("#shift-button").addEventListener("click", switchGravity);
document.querySelector("#reset-button").addEventListener("click", resetGame);
document.querySelectorAll("[data-move]").forEach(button => {
  button.addEventListener("click", () => {
    const movement = {
      up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]
    }[button.dataset.move];
    attemptMove(movement[0], movement[1]);
  });
});

resetGame();
window.setInterval(applyGravity, GRAVITY_INTERVAL);
