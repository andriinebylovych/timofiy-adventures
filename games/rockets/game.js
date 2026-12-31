"use strict";

const CONFIG = {
  width: 800,
  height: 1200,
  playerSpeed: 390,
  rocketSpeed: 690,
  reloadSeconds: 2,
  rocketWidth: 48,
  rocketHeight: 75,
  platformWidth: 330,
  platformHeight: 132,
  platformBaseSpeed: 110,
  levelCelebrationSeconds: 2.7,
};

const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const levelLabel = document.querySelector("#level");
const scoreLabel = document.querySelector("#score");
const pauseButton = document.querySelector("#pause-button");
const message = document.querySelector("#game-message");
const startScreen = document.querySelector("#start-screen");
const controls = document.querySelector(".controls");
const secondPlayerControls = document.querySelector(".player-two");

const assets = {
  background: "assets/background.svg",
  enemy: "assets/enemy.svg",
  platform: "assets/platform.svg",
  blueRocket: "assets/rocket-blue.svg",
  orangeRocket: "assets/rocket-orange.svg",
};

const images = {};
const keysDown = new Set();
const pointersDown = new Map();
const heldActions = new Set();

const players = [
  { x: 220, color: "#168bdf", rocket: "blueRocket", reload: 0 },
  { x: 580, color: "#ff9b34", rocket: "orangeRocket", reload: 0 },
];

const platformTracks = [
  { startX: 90, centerY: 500, direction: 1, speed: 0.85 },
  { startX: 370, centerY: 580, direction: -1, speed: 0.72 },
  { startX: 220, centerY: 660, direction: 1, speed: 1.02 },
];

let rockets = [];
let enemies = [];
let particles = [];
let level = 1;
let score = 0;
let elapsed = 0;
let lastFrame = 0;
let paused = false;
let levelTransition = 0;
let gameReady = false;
let gameMode = 0;

const enemySize = { width: 88, height: 96 };
const platformRects = platformTracks.map((track) => ({
  x: track.startX,
  y: track.centerY,
  width: CONFIG.platformWidth,
  height: CONFIG.platformHeight,
}));

function loadImage(name, source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      images[name] = image;
      resolve();
    };
    image.onerror = () => reject(new Error(`Не вдалося завантажити зображення: ${source}`));
    image.src = source;
  });
}

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.round(bounds.width * pixelRatio));
  const height = Math.max(1, Math.round(bounds.height * pixelRatio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(width / CONFIG.width, 0, 0, height / CONFIG.height, 0, 0);
}

function createLevel(nextLevel) {
  level = nextLevel;
  const count = level === 1 ? 5 : level === 2 ? 8 : level === 3 ? 10 : Math.min(18, 10 + Math.floor((level - 3) / 2));
  const columns = Math.min(6, count);
  const rows = Math.ceil(count / columns);
  enemies = [];

  for (let i = 0; i < count; i += 1) {
    const row = Math.floor(i / columns);
    const column = i % columns;
    const rowCount = Math.min(columns, count - row * columns);
    const spacing = Math.min(145, 650 / rowCount);
    const rowWidth = (rowCount - 1) * spacing;
    const x = (CONFIG.width - rowWidth) / 2 + column * spacing;
    const tough = level >= 3 && (level === 3 ? i % 3 === 1 : (i + level) % Math.max(2, 4 - Math.floor((level - 3) / 3)) === 0);
    const hits = tough ? 2 + Math.floor(Math.max(0, level - 5) / 5) : 1;
    enemies.push({
      x,
      y: 120 + row * 90,
      hits,
      maxHits: hits,
      wobble: i * 1.7,
    });
  }

  rockets = [];
  levelLabel.textContent = String(level);
}

function launchRocket(playerIndex) {
  const player = players[playerIndex];
  if (!gameReady || !gameMode || (gameMode === 1 && playerIndex !== 0) || paused || levelTransition > 0 || player.reload > 0) return;
  player.reload = CONFIG.reloadSeconds;
  rockets.push({
    x: player.x,
    y: 1015,
    playerIndex,
    radius: 17,
    alive: true,
  });
}

function actionKey(playerIndex, action) {
  return `${playerIndex}:${action}`;
}

function setAction(playerIndex, action, isDown) {
  const key = actionKey(playerIndex, action);
  if (isDown) {
    if (action === "launch" && !heldActions.has(key)) launchRocket(playerIndex);
    heldActions.add(key);
  } else {
    heldActions.delete(key);
  }
}

function getMovement(playerIndex) {
  const leftKey = playerIndex === 0 ? "KeyA" : "Numpad4";
  const rightKey = playerIndex === 0 ? "KeyD" : "Numpad6";
  const left = keysDown.has(leftKey) || heldActions.has(actionKey(playerIndex, "left"));
  const right = keysDown.has(rightKey) || heldActions.has(actionKey(playerIndex, "right"));
  return Number(right) - Number(left);
}

function update(deltaTime) {
  if (paused || !gameReady || !gameMode) return;

  elapsed += deltaTime;
  if (levelTransition > 0) {
    levelTransition -= deltaTime;
    updateParticles(deltaTime);
    if (levelTransition <= 0) {
      createLevel(level + 1);
      message.hidden = true;
    }
    return;
  }

  const leftBoundary = 66;
  const rightBoundary = CONFIG.width - 66;
  const activePlayerCount = gameMode === 1 ? 1 : players.length;
  for (let i = 0; i < activePlayerCount; i += 1) {
    const player = players[i];
    const proposedX = player.x + getMovement(i) * CONFIG.playerSpeed * deltaTime;
    player.x = Math.max(leftBoundary, Math.min(proposedX, rightBoundary));
    player.reload = Math.max(0, player.reload - deltaTime);
  }

  for (let i = 0; i < platformTracks.length; i += 1) {
    const track = platformTracks[i];
    const rect = platformRects[i];
    const speedFactor = Math.min(1.7, 1 + (level - 1) * 0.08);
    rect.x += track.direction * CONFIG.platformBaseSpeed * track.speed * speedFactor * deltaTime;
    if (track.direction > 0 && rect.x >= CONFIG.width) {
      rect.x = -CONFIG.platformWidth;
    } else if (track.direction < 0 && rect.x + CONFIG.platformWidth <= 0) {
      rect.x = CONFIG.width;
    }
  }

  const speed = CONFIG.rocketSpeed * Math.min(1.35, 1 + (level - 1) * 0.018);
  for (const rocket of rockets) {
    rocket.y -= speed * deltaTime;
    if (rocket.y < -CONFIG.rocketHeight) rocket.alive = false;
    if (!rocket.alive) continue;

    for (const platform of platformRects) {
      const rocketX = rocket.x - CONFIG.rocketWidth / 2;
      if (rocket.y < platform.y + platform.height / 2 &&
          rocket.y + CONFIG.rocketHeight > platform.y - platform.height / 2 &&
          rocketX + CONFIG.rocketWidth > platform.x + 8 &&
          rocketX < platform.x + platform.width - 8) {
        rocket.alive = false;
        makeBurst(rocket.x, rocket.y + CONFIG.rocketHeight / 2, ["#fff35c", "#ff8e68", "#7ee7ff"], 10);
        break;
      }
    }
    if (!rocket.alive) continue;

    const target = enemies.find((enemy) =>
      Math.abs(rocket.x - enemy.x) < enemySize.width * 0.48 &&
      rocket.y < enemy.y + enemySize.height * 0.42 &&
      rocket.y + CONFIG.rocketHeight > enemy.y - enemySize.height * 0.42
    );
    if (target) {
      rocket.alive = false;
      target.hits -= 1;
      score += 10;
      scoreLabel.textContent = `${score} ⭐`;
      makeBurst(target.x, target.y, ["#ffdc58", "#ff82a8", "#8cecff", "#bd91ff"], 18);
      if (target.hits <= 0) {
        enemies.splice(enemies.indexOf(target), 1);
        makeBurst(target.x, target.y, ["#fff16c", "#ff92b7", "#70e5ff", "#93f1a2"], 15);
      }
    }
  }

  rockets = rockets.filter((rocket) => rocket.alive);
  updateParticles(deltaTime);

  if (enemies.length === 0) {
    levelTransition = CONFIG.levelCelebrationSeconds;
    message.innerHTML = `МОЛОДЦІ!<small>Команда зірочок летить далі!</small>`;
    message.hidden = false;
    for (let i = 0; i < 54; i += 1) {
      makeBurst(Math.random() * CONFIG.width, Math.random() * CONFIG.height, ["#fff16c", "#ff92b7", "#70e5ff", "#93f1a2", "#bd91ff"], 1);
    }
  }
}

function makeBurst(x, y, colors, amount) {
  for (let i = 0; i < amount; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 45 + Math.random() * 190;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.55 + Math.random() * 0.65,
      maxLife: 1.2,
      size: 5 + Math.random() * 9,
      color: colors[i % colors.length],
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 8,
    });
  }
}

function updateParticles(deltaTime) {
  for (const particle of particles) {
    particle.x += particle.vx * deltaTime;
    particle.y += particle.vy * deltaTime;
    particle.vy += 90 * deltaTime;
    particle.rotation += particle.spin * deltaTime;
    particle.life -= deltaTime;
  }
  particles = particles.filter((particle) => particle.life > 0);
}

function draw() {
  context.clearRect(0, 0, CONFIG.width, CONFIG.height);
  context.drawImage(images.background, 0, 0, CONFIG.width, CONFIG.height);
  drawStars();
  drawEnemies();
  drawPlatforms();
  drawRockets();
  drawPlayers();
  drawParticles();
  if (paused) drawPauseOverlay();
}

function drawStars() {
  context.save();
  context.globalAlpha = 0.72;
  for (let i = 0; i < 20; i += 1) {
    const x = (i * 193 + 51) % CONFIG.width;
    const y = 52 + ((i * 113) % 310);
    const twinkle = 0.7 + 0.3 * Math.sin(elapsed * 2 + i);
    context.fillStyle = i % 2 ? "#fff6ae" : "#ffffff";
    context.globalAlpha = twinkle * 0.78;
    drawStar(x, y, 7, 4, 5);
  }
  context.restore();
}

function drawEnemies() {
  for (const enemy of enemies) {
    const bob = Math.sin(elapsed * 2 + enemy.wobble) * 4;
    context.drawImage(images.enemy, enemy.x - enemySize.width / 2, enemy.y - enemySize.height / 2 + bob, enemySize.width, enemySize.height);
    if (enemy.maxHits > 1) {
      for (let hit = 0; hit < enemy.maxHits; hit += 1) {
        context.beginPath();
        context.arc(enemy.x - 12 + hit * 24, enemy.y + 57, 7, 0, Math.PI * 2);
        context.fillStyle = hit < enemy.hits ? "#ff6388" : "#ffffffb0";
        context.fill();
        context.lineWidth = 2;
        context.strokeStyle = "#fff";
        context.stroke();
      }
    }
  }
}

function drawPlatforms() {
  for (const platform of platformRects) {
    context.drawImage(images.platform, platform.x, platform.y - platform.height / 2, platform.width, platform.height);
  }
}

function drawRockets() {
  for (const rocket of rockets) {
    const image = images[players[rocket.playerIndex].rocket];
    context.drawImage(image, rocket.x - CONFIG.rocketWidth / 2, rocket.y, CONFIG.rocketWidth, CONFIG.rocketHeight);
  }
}

function drawPlayers() {
  const activePlayerCount = gameMode === 1 ? 1 : players.length;
  for (let i = 0; i < activePlayerCount; i += 1) {
    const player = players[i];
    const baseY = 1087;
    context.save();
    context.translate(player.x, 0);
    context.fillStyle = "#314e73";
    context.beginPath();
    context.ellipse(0, 1143, 68, 13, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = player.color;
    roundedRect(-51, 1081, 102, 61, 17);
    context.fill();
    context.lineWidth = 6;
    context.strokeStyle = i === 0 ? "#145888" : "#a84d24";
    context.stroke();
    context.fillStyle = "#ffffff";
    roundedRect(-35, 1094, 70, 18, 9);
    context.fill();
    context.fillStyle = "#304e71";
    context.beginPath();
    context.arc(0, 1103, 6, 0, Math.PI * 2);
    context.fill();

    if (player.reload > 0) {
      const progress = 1 - player.reload / CONFIG.reloadSeconds;
      const height = CONFIG.rocketHeight * progress;
      context.drawImage(images[player.rocket], -CONFIG.rocketWidth / 2, baseY - height, CONFIG.rocketWidth, height);
      context.fillStyle = "#ffffff";
      context.font = "bold 23px Trebuchet MS, sans-serif";
      context.textAlign = "center";
      context.fillText("✨", 0, 1058);
    } else {
      context.drawImage(images[player.rocket], -CONFIG.rocketWidth / 2, baseY - CONFIG.rocketHeight, CONFIG.rocketWidth, CONFIG.rocketHeight);
    }

    context.fillStyle = "#fff";
    context.font = "bold 24px Trebuchet MS, sans-serif";
    context.textAlign = "center";
    context.fillText(i === 0 ? "1" : "2", 0, 1180);
    context.restore();
  }
}

function drawParticles() {
  for (const particle of particles) {
    const scale = Math.min(1, particle.life / 0.18);
    context.save();
    context.translate(particle.x, particle.y);
    context.rotate(particle.rotation);
    context.globalAlpha = Math.min(1, particle.life / 0.3);
    context.fillStyle = particle.color;
    drawStar(0, 0, particle.size * scale, particle.size * 0.45 * scale, 5);
    context.restore();
  }
}

function drawPauseOverlay() {
  context.fillStyle = "#273b6b82";
  context.fillRect(0, 0, CONFIG.width, CONFIG.height);
  context.fillStyle = "#fff";
  context.textAlign = "center";
  context.font = "bold 76px Trebuchet MS, sans-serif";
  context.fillText("ПАУЗА", CONFIG.width / 2, CONFIG.height / 2);
  context.font = "bold 28px Trebuchet MS, sans-serif";
  context.fillText("Натисніть Ⅱ, щоб продовжити", CONFIG.width / 2, CONFIG.height / 2 + 54);
}

function drawStar(x, y, outerRadius, innerRadius, points) {
  context.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const pointX = x + Math.cos(angle) * radius;
    const pointY = y + Math.sin(angle) * radius;
    if (i === 0) context.moveTo(pointX, pointY);
    else context.lineTo(pointX, pointY);
  }
  context.closePath();
  context.fill();
}

function roundedRect(x, y, width, height, radius) {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function frame(timestamp) {
  if (!lastFrame) lastFrame = timestamp;
  const deltaTime = Math.min((timestamp - lastFrame) / 1000, 0.05);
  lastFrame = timestamp;
  update(deltaTime);
  draw();
  requestAnimationFrame(frame);
}

function handleKeyDown(event) {
  const recognized = ["KeyA", "KeyD", "KeyW", "Numpad4", "Numpad6", "Numpad8", "NumpadAdd"].includes(event.code) ||
    event.key === "+";
  if (!recognized) return;
  event.preventDefault();
  keysDown.add(event.code);
  if (!event.repeat && ["KeyW", "Numpad8", "NumpadAdd"].includes(event.code)) {
    launchRocket(event.code === "KeyW" ? 0 : 1);
  } else if (!event.repeat && event.key === "+") {
    launchRocket(1);
  }
}

function handleKeyUp(event) {
  keysDown.delete(event.code);
}

function installControls() {
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("blur", () => {
    keysDown.clear();
    heldActions.clear();
    pointersDown.clear();
    document.querySelectorAll(".is-pressed").forEach((button) => button.classList.remove("is-pressed"));
  });

  document.querySelectorAll("[data-player][data-action]").forEach((button) => {
    const playerIndex = Number(button.dataset.player);
    const action = button.dataset.action;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      pointersDown.set(event.pointerId, { playerIndex, action, button });
      button.classList.add("is-pressed");
      setAction(playerIndex, action, true);
    });
    const release = (event) => {
      const pointer = pointersDown.get(event.pointerId);
      if (!pointer) return;
      pointersDown.delete(event.pointerId);
      button.classList.remove("is-pressed");
      const stillHeld = [...pointersDown.values()].some((item) => item.playerIndex === playerIndex && item.action === action);
      if (!stillHeld) setAction(playerIndex, action, false);
    };
    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);
    button.addEventListener("lostpointercapture", release);
  });

  pauseButton.addEventListener("click", () => {
    paused = !paused;
    pauseButton.textContent = paused ? "▶" : "Ⅱ";
    pauseButton.setAttribute("aria-label", paused ? "Продовжити гру" : "Пауза");
    pauseButton.title = paused ? "Продовжити" : "Пауза";
  });

  startScreen.querySelectorAll("[data-game-mode]").forEach((button) => {
    button.addEventListener("click", () => {
      gameMode = Number(button.dataset.gameMode);
      secondPlayerControls.hidden = gameMode === 1;
      controls.classList.toggle("single-player", gameMode === 1);
      startScreen.hidden = true;
    });
  });
}

async function startGame() {
  try {
    await Promise.all(Object.entries(assets).map(([name, source]) => loadImage(name, source)));
    gameReady = true;
    createLevel(1);
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    installControls();
    requestAnimationFrame(frame);
  } catch (error) {
    console.error(error);
    message.innerHTML = `Ой! Зображення не завантажилося.<small>Перевірте, чи всі файли гри поруч.</small>`;
    message.hidden = false;
  }
}

startGame();
