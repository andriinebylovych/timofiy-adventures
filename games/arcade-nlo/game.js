'use strict';

// Speeds are logical canvas pixels per second. Keep early levels welcoming.
const CONFIG = {
  width: 480, height: 720, playerSpeed: 280, playerWidth: 80,
  playerHeight: 60, playerY: 648, bulletSpeed: 430, fireInterval: 0.4,
  rows: 3, columns: 6, enemySize: 46, enemySpeed: 4,
  speedIncrease: 0.5, maxEnemySpeed: 10, drift: 9,
  bottom: 602, startingLives: 8, pointsPerEnemy: 100,
  enemyFireInterval: 5, enemyBulletSpeed: 70, enemyBulletRadius: 6, maxEnemyBullets: 2,
  healthPerLevel: 0.15,
  playerProtection: 2, bonusShieldDuration: 12, starInterval: 10,
  mineSpeed: 230, mineTop: 24, mineRadius: 160,
  starSpeed: 65, bonusFallSpeed: 65,
  playerTop: 460, playerBottom: 685, minPlayerScale: 0.5, maxPlayerScale: 3.2,
  playerScaleStep: 0.1, extraRowsPerLevel: 1,
  minEnemyScale: 0.5, maxEnemyScale: 2, enemyScaleStep: 0.1, enemyHealth: 4, playerDamage: 1,
};
// Fictional arcade variants, introduced one per level; enemy shots still cost one life.
const ENEMY_TYPES = [
  { name: 'Шахед', health: 1, speed: 1, size: 1, color: '#ff7474', filter: 'sepia(1) saturate(5) hue-rotate(315deg)' },
  { name: 'Герань', health: 1.25, speed: 0.9, size: 1.05, color: '#ff997e', filter: 'sepia(1) saturate(4) hue-rotate(325deg)' },
  { name: 'Зала', health: 1.5, speed: 1.15, size: 0.9, color: '#ff759b', filter: 'sepia(1) saturate(5) hue-rotate(300deg)' },
  { name: 'Вартовий', health: 2, speed: 0.75, size: 1.15, color: '#e65372', filter: 'sepia(1) saturate(6) hue-rotate(310deg) brightness(0.85)' },
];
const BOSS_NAMES = ['Багряний краб', 'Зоряний скат', 'Космічна фортеця'];
const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const ui = Object.fromEntries(['hud', 'score', 'lives', 'level', 'pause', 'overlay',
  'eyebrow', 'title', 'hero', 'message', 'play', 'tip', 'announcement', 'power']
  .map(id => [id, document.getElementById(id)]));
const artwork = {};
for (const name of ['player', 'shahed', 'jesus_v1', 'skeleton_god_v1']) {
  const img = new Image();
  img.onload = () => { artwork[name] = img; };
  img.onerror = () => { artwork[name] = null; };
  img.src = `assets/${name}.svg`;
}
const keys = new Set();
const stars = Array.from({ length: 85 }, () => ({
  x: Math.random() * CONFIG.width, y: Math.random() * CONFIG.height,
  radius: Math.random() * 1.5 + 0.5, opacity: Math.random() * 0.6 + 0.2,
}));
let state = 'menu';
let score = 0, lives = CONFIG.startingLives, level = 1;
let enemyScale = 1;
const pilots = [
  { x: 330, y: CONFIG.playerY, protection: 0, scale: 1, color: '#9af5ff', tint: 'hue-rotate(140deg)', rockets: 0, mines: 0,
    left: 'Numpad4', right: 'Numpad6', up: 'Numpad8', down: 'Numpad2' },
  { x: 150, y: CONFIG.playerY, protection: 0, scale: 1, color: '#e3adff', tint: 'hue-rotate(240deg)', rockets: 0, mines: 0,
    left: 'KeyZ', right: 'KeyC', up: 'KeyS', down: 'KeyX' },
];
let players = [pilots[0]];
let characterMode = 'ufo';
function playerLabel(player) { return characterMode === 'human' ? (player === pilots[0] ? 'Скелетик' : 'Ісус Христос') : (player === pilots[0] ? 'Блакитна' : 'Фіолетова'); }
function playerWidth() { return characterMode === 'human' ? 40 : CONFIG.playerWidth; }
function playerArt(player) { return characterMode === 'human' ? (player === pilots[0] ? 'skeleton_god_v1' : 'jesus_v1') : 'player'; }
const touchPointers = new Map();
let enemies = [], bullets = [], particles = [];
let fireTimer = 0, elapsed = 0, noticeTimer = 0, lastTime = null;
let enemyBullets = [], enemyFireTimer = 0;
let mines = [], blasts = [];
let shootingStars = [], bonuses = [], starTimer = 4, nextBonus = 'shield';

function clearControls() {
  keys.clear(); touchPointers.clear();
  document.querySelectorAll('.held').forEach(button => button.classList.remove('held'));
}
function touchHeld(player, action) {
  return [...touchPointers.values()].some(touch => touch.player === player && touch.action === action);
}
function firePlayer(player) {
  bullets.push({ x: player.x, y: player.y - CONFIG.playerHeight * player.scale / 2,
    damage: shotDamage(player), color: player.color });
  for (let i = 0; i < player.rockets; i++) {
    const rocket = rocketPosition(player, i);
    bullets.push({ x: rocket.x, y: rocket.y - 16, damage: shotDamage(player), color: player.color });
  }
}
function buildTouchControls() {
  const container = document.getElementById('pilot-controls');
  container.replaceChildren();
  // Reverse visual order: purple on the left, blue on the right.
  for (const player of [...players].reverse()) {
    const pad = document.createElement('section');
    pad.className = 'pilot-pad'; pad.style.setProperty('--pilot-color', player.color);
    pad.innerHTML = `<h2>${playerLabel(player)}</h2><div class="pad-buttons"></div>`;
    for (const [action, label] of [['left','←'], ['up','↑'], ['right','→'], ['down','↓'], ['bomb','Бомба']]) {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = label; button.className = action;
      button.setAttribute('aria-label', `${label} — ${playerLabel(player)}`);
      button.addEventListener('pointerdown', event => {
        if (state !== 'playing') return;
        event.preventDefault(); button.setPointerCapture(event.pointerId);
        touchPointers.set(event.pointerId, {player, action, button}); button.classList.add('held');
        if (action === 'bomb') launchMines(player);
      });
      const release = event => {
        touchPointers.delete(event.pointerId);
        if (![...touchPointers.values()].some(touch => touch.button === button)) button.classList.remove('held');
      };
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(type, release);
      button.addEventListener('contextmenu', event => event.preventDefault());
      // Keyboard activation for accessibility; pointer actions already run on pointerdown.
      button.addEventListener('click', event => {
        if (event.detail !== 0 || state !== 'playing') return;
        if (action === 'bomb') launchMines(player);
      });
      pad.querySelector('.pad-buttons').append(button);
    }
    container.append(pad);
  }
  document.getElementById('touch-controls').hidden = false;
}
document.querySelectorAll('[data-resize]').forEach(button => button.addEventListener('click', () => {
  window.dispatchEvent(new KeyboardEvent('keydown', {code: button.dataset.resize}));
}));
document.getElementById('new-game').addEventListener('click', () => {
  state = 'menu'; clearControls();
  ui.hud.hidden = true; ui.announcement.textContent = '';
  ui.overlay.hidden = false; ui.overlay.classList.remove('compact');
  ui.title.textContent = 'Космічний друг'; ui.message.textContent = 'Обери команду та вирушай до зірок!';
  ui.play.textContent = '▶ Грати'; ui.hero.hidden = false; ui.tip.hidden = false;
  document.getElementById('player-choice').hidden = false;
  document.getElementById('character-choice').hidden = false;
  document.getElementById('touch-controls').hidden = true;
});

function shotDamage(player) { return CONFIG.playerDamage * player.scale; }
function droneHealth(enemy) {
  if (enemy?.boss) return (200 + (Math.floor(level / 2) - 1) * 75) * (enemy.superBoss ? 2 : 1);
  const type = enemy ? ENEMY_TYPES[enemy.type] : ENEMY_TYPES[0];
  return CONFIG.enemyHealth * enemyScale * type.health * (1 + (level - 1) * CONFIG.healthPerLevel);
}
function enemySize(enemy) { if (enemy.boss) return enemy.superBoss ? 180 : 150; return CONFIG.enemySize * enemyScale * ENEMY_TYPES[enemy.type].size; }
function updateHud() {
  ui.power.textContent = `СИЛА: ${players.map(player => `${player === pilots[0] ? 'П' : 'Л'} ${shotDamage(player).toFixed(1)}`).join(' / ')} · БАЗОВА МІЦНІСТЬ: ${droneHealth().toFixed(1)}`;
  ui.score.textContent = score.toLocaleString('uk-UA');
  ui.lives.textContent = `♥ ${lives} / ${CONFIG.startingLives}`;
  ui.lives.setAttribute('aria-label', `Життя: ${lives}`);
  ui.level.textContent = String(level).padStart(2, '0');
}
function spawnLevel() {
  enemies = [];
  bullets = [];
  enemyBullets = []; enemyFireTimer = 0;
  if (level % 5 === 0 || level % 2 === 0) {
    const superBoss = level % 5 === 0;
    const variant = superBoss ? 2 : (level / 2 - 1) % BOSS_NAMES.length;
    enemies.push({ boss: true, superBoss, variant, type: 0, row: 0, x: 240, y: 190,
      baseX: 240, phase: 0, age: 0, health: 1, hitFlash: 0 });
    ui.announcement.textContent = superBoss ? 'Супербос: Багряний імператор!' : `Бос: ${BOSS_NAMES[variant]}!`;
    noticeTimer = 3; updateHud(); return;
  }
  const rows = CONFIG.rows + (level - 1) * CONFIG.extraRowsPerLevel;
  // Extra rows enter from above instead of starting closer to the player.
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < CONFIG.columns; col++) {
      enemies.push({ baseX: 55 + col * 74, x: 55 + col * 74,
        y: 119 + (row - (rows - CONFIG.rows)) * 65, row, phase: row * 0.5, type: (row * CONFIG.columns + col) % Math.min(level, ENEMY_TYPES.length), health: 1, hitFlash: 0 });
    }
  }
  ui.announcement.textContent = level === 1 ? 'Вперед, маленький пілоте! ✦' : `Чудово! Рівень ${level} ✦`;
  noticeTimer = 2.5;
  updateHud();
}
function startGame() {
  const count = Number(document.querySelector('input[name="players"]:checked').value);
  players = pilots.slice(0, count);
  characterMode = document.querySelector('input[name="characters"]:checked').value;
  document.getElementById('player-choice').hidden = true;
  document.getElementById('character-choice').hidden = true;
  buildTouchControls();
  document.getElementById('left-size-controls').hidden = count === 1;
  score = 0; lives = CONFIG.startingLives; level = 1;
  mines = []; blasts = [];
  shootingStars = []; bonuses = []; starTimer = 4; nextBonus = 'shield';
  fireTimer = 0; elapsed = 0; enemyScale = 1;
  players.forEach((player, index) => {
    player.x = players.length === 1 ? 240 : index === 0 ? 330 : 150;
    player.y = CONFIG.playerY; player.scale = 1; player.protection = 0; player.rockets = 0; player.mines = 0;
  });
  particles = []; clearControls();
  state = 'playing';
  ui.overlay.hidden = true; ui.hud.hidden = false;
  ui.pause.textContent = 'Ⅱ'; ui.pause.setAttribute('aria-label', 'Пауза');
  spawnLevel();
  canvas.focus();
}
function showOverlay(title, message, button) {
  ui.overlay.classList.add('compact');
  ui.overlay.hidden = false;
  ui.eyebrow.textContent = 'КОСМІЧНИЙ ДРУГ';
  ui.title.textContent = title;
  ui.message.textContent = message;
  ui.play.textContent = button;
  ui.hero.hidden = true; ui.tip.hidden = true;
  ui.play.focus();
}
function pauseGame() {
  if (state !== 'playing') return;
  state = 'paused'; clearControls();
  ui.announcement.textContent = '';
  ui.pause.textContent = '▶'; ui.pause.setAttribute('aria-label', 'Продовжити');
  showOverlay('Перепочинемо?', 'Зірки зачекають на тебе.', '▶ Продовжити');
}
function resumeGame() {
  state = 'playing'; clearControls();
  ui.overlay.hidden = true;
  ui.pause.textContent = 'Ⅱ'; ui.pause.setAttribute('aria-label', 'Пауза');
  canvas.focus();
}
function gameOver() {
  state = 'over'; clearControls(); ui.announcement.textContent = '';
  ui.hud.hidden = true;
  document.getElementById('player-choice').hidden = false;
  document.getElementById('character-choice').hidden = false;
  showOverlay('Політ завершено!', `Твій рахунок: ${score.toLocaleString('uk-UA')}. Спробуємо ще?`, '↻ Грати знову');
}
ui.play.addEventListener('click', () => state === 'paused' ? resumeGame() : startGame());
ui.pause.addEventListener('click', () => state === 'paused' ? resumeGame() : pauseGame());
// Physical keypad codes work with Num Lock on or off and in any keyboard layout.
window.addEventListener('keydown', event => {
  if (state === 'playing' && !event.ctrlKey && !event.metaKey && !event.altKey &&
      (event.code === 'NumpadAdd' || event.key === '+' || event.code === 'KeyR')) {
    event.preventDefault();
    if (!event.repeat) launchMines(players.find(player => player === pilots[event.code === 'KeyR' ? 1 : 0]));
  }
  if (['Numpad4', 'Numpad6', 'Numpad8', 'Numpad2', 'KeyZ', 'KeyC', 'KeyS', 'KeyX'].includes(event.code) && state === 'playing' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    keys.add(event.code);
  }
  if (state === 'playing' && !event.ctrlKey && !event.metaKey && !event.altKey &&
      ['Numpad3', 'NumpadDecimal', 'KeyI', 'KeyK', 'KeyW', 'KeyA'].includes(event.code)) {
    event.preventDefault();
    if (!event.repeat) {
      if (['Numpad3', 'NumpadDecimal', 'KeyI', 'KeyK'].includes(event.code)) {
        const player = pilots[['KeyI', 'KeyK'].includes(event.code) ? 1 : 0];
        if (!players.includes(player)) return;
        const step = ['Numpad3', 'KeyI'].includes(event.code) ? CONFIG.playerScaleStep : -CONFIG.playerScaleStep;
        player.scale = Math.max(CONFIG.minPlayerScale, Math.min(CONFIG.maxPlayerScale,
          Math.round((player.scale + step) * 10) / 10));
        clampPlayer(player);
      } else {
        const step = event.code === 'KeyW' ? CONFIG.enemyScaleStep : -CONFIG.enemyScaleStep;
        enemyScale = Math.max(CONFIG.minEnemyScale, Math.min(CONFIG.maxEnemyScale,
          Math.round((enemyScale + step) * 10) / 10));
        enemies.forEach(positionEnemy);
      }
      updateHud();
    }
  }
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', pauseGame);
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

function burst(x, y) {
  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * Math.PI * 2;
    particles.push({ x, y, vx: Math.cos(angle) * (35 + Math.random() * 65),
      vy: Math.sin(angle) * (35 + Math.random() * 65), life: 0.55,
      color: ['#ffe693', '#8ef6e1', '#c5a4ff'][i % 3] });
  }
}
function clampPlayer(player) {
  const halfWidth = playerWidth() * player.scale / 2;
  const halfHeight = CONFIG.playerHeight * player.scale / 2;
  player.x = Math.max(halfWidth + 4, Math.min(CONFIG.width - halfWidth - 4, player.x));
  player.y = Math.max(CONFIG.playerTop + halfHeight, Math.min(CONFIG.playerBottom - halfHeight, player.y));
}
function positionEnemy(enemy) {
  if (enemy.boss) {
    const t = enemy.age;
    enemy.x = 240 + Math.sin(t * [0.45, 0.65, 0.3][enemy.variant]) * [115, 130, 80][enemy.variant];
    enemy.y = 190 + Math.sin(t * [0.7, 1.1, 0.4][enemy.variant]) * [20, 40, 12][enemy.variant];
    return;
  }
  const margin = enemySize(enemy) / 2 + 9;
  const x = enemy.baseX + Math.sin(elapsed * 0.65 + enemy.phase) * CONFIG.drift;
  enemy.x = Math.max(margin, Math.min(CONFIG.width - margin, x));
}
function update(dt) {
  if (state !== 'playing') return;
  elapsed += dt;
  for (const player of players) {
    player.protection = Math.max(0, player.protection - dt);
    const direction = Number(keys.has(player.right) || touchHeld(player, 'right')) - Number(keys.has(player.left) || touchHeld(player, 'left'));
    const vertical = Number(keys.has(player.down) || touchHeld(player, 'down')) - Number(keys.has(player.up) || touchHeld(player, 'up'));
    const distance = CONFIG.playerSpeed * dt / (Math.hypot(direction, vertical) || 1);
    player.x += direction * distance; player.y += vertical * distance;
    clampPlayer(player);
  }
  fireTimer += dt;
  while (fireTimer >= CONFIG.fireInterval) {
    fireTimer -= CONFIG.fireInterval;
    for (const player of players) firePlayer(player);
  }
  for (const bullet of bullets) bullet.y -= CONFIG.bulletSpeed * dt;
  const speed = Math.min(CONFIG.maxEnemySpeed, CONFIG.enemySpeed + (level - 1) * CONFIG.speedIncrease);
  for (const enemy of enemies) {
    if (enemy.boss) enemy.age += dt;
    else enemy.y += speed * ENEMY_TYPES[enemy.type].speed * dt;
    enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    positionEnemy(enemy);
  }
  updateBonuses(dt);
  updateMines(dt);
  // Generous rectangular hitboxes make aiming forgiving for small children.
  for (const bullet of bullets) {
    if (bullet.dead) continue;
    for (const enemy of enemies) {
      if (!enemy.dead && Math.abs(bullet.x - enemy.x) < enemySize(enemy) / 2 + 5 &&
          Math.abs(bullet.y - enemy.y) < enemySize(enemy) / 2 + 9) {
        bullet.dead = true;
        // Store remaining health as a fraction so resizing preserves existing damage.
        enemy.health = Math.max(0, enemy.health - bullet.damage / droneHealth(enemy));
        enemy.hitFlash = 0.15;
        if (enemy.health <= 0.000001) {
          enemy.dead = true;
          score += enemy.superBoss ? 2000 : enemy.boss ? 1000 : CONFIG.pointsPerEnemy; burst(enemy.x, enemy.y); updateHud();
        }
        break;
      }
    }
  }
  for (const enemy of enemies) {
    if (!enemy.dead && enemy.y + enemySize(enemy) / 2 >= CONFIG.bottom) {
      enemy.dead = true; lives = Math.max(0, lives - 1); updateHud();
      if (lives === 0) { gameOver(); break; }
    }
  }
  enemies = enemies.filter(enemy => !enemy.dead);
  bullets = bullets.filter(bullet => !bullet.dead && bullet.y > -20);
  if (state === 'playing') updateEnemyShots(dt);
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  particles = particles.filter(p => p.life > 0);
  noticeTimer -= dt;
  if (noticeTimer <= 0) ui.announcement.textContent = '';
  if (state === 'playing' && enemies.length === 0) { level++; spawnLevel(); }
}
function updateEnemyShots(dt) {
  // One drone fires at a time, straight down, leaving plenty of time to dodge.
  for (const bullet of enemyBullets) {
    bullet.y += CONFIG.enemyBulletSpeed * dt;
    for (const player of players) {
      const hit = Math.abs(bullet.x - player.x) < playerWidth() * player.scale * 0.35 + CONFIG.enemyBulletRadius &&
        Math.abs(bullet.y - player.y) < CONFIG.playerHeight * player.scale * 0.3 + CONFIG.enemyBulletRadius;
      if (!hit) continue;
      bullet.dead = true;
      if (player.protection === 0) {
        lives = Math.max(0, lives - 1);
        player.rockets = Math.max(0, player.rockets - 1);
        player.protection = CONFIG.playerProtection;
        burst(player.x, player.y); updateHud();
        if (lives === 0) gameOver();
      }
      // A single enemy bullet can hit only one ship, even when they overlap.
      break;
    }
    if (state !== 'playing') break;
  }
  enemyBullets = enemyBullets.filter(bullet => !bullet.dead && bullet.y < CONFIG.height + 20);
  if (state !== 'playing' || enemies.length === 0) return;
  enemyFireTimer += dt;
  if (enemyFireTimer >= CONFIG.enemyFireInterval) {
    enemyFireTimer %= CONFIG.enemyFireInterval;
    if (enemyBullets.length >= CONFIG.maxEnemyBullets) return;
    const visibleEnemies = enemies.filter(enemy => enemy.y >= 100);
    if (visibleEnemies.length === 0) return;
    const shooter = visibleEnemies[Math.floor(Math.random() * visibleEnemies.length)];
    const offsets = shooter.boss ? [-35, 35] : [0];
    for (const offset of offsets) {
      if (enemyBullets.length >= CONFIG.maxEnemyBullets) break;
      enemyBullets.push({ x: shooter.x + offset, y: shooter.y + enemySize(shooter) / 2 });
    }
  }
}
// Bonuses survive level changes, but reset with a new game. Only play time counts.
function rocketPosition(player, index) {
  // Arrange helpers in short rows above their owner; keep the whole row on screen.
  const columns = Math.min(6, player.rockets);
  const row = Math.floor(index / columns);
  const count = Math.min(columns, player.rockets - row * columns);
  const width = (count - 1) * 28;
  const left = Math.max(14, Math.min(CONFIG.width - 14 - width, player.x - width / 2));
  return {
    x: left + (index % columns) * 28,
    y: Math.max(100, player.y - CONFIG.playerHeight * player.scale / 2 - 24 - row * 40),
  };
}
function updateBonuses(dt) {
  starTimer -= dt;
  if (starTimer <= 0) {
    shootingStars.push({ x: CONFIG.width + 25, y: 300 + Math.random() * 45, type: nextBonus });
    nextBonus = nextBonus === 'shield' ? 'rocket' : nextBonus === 'rocket' ? 'mine' : nextBonus === 'mine' ? 'life' : 'shield';
    starTimer = CONFIG.starInterval;
  }
  for (const star of shootingStars) {
    star.x -= CONFIG.starSpeed * dt; star.y += 9 * dt;
    for (const bullet of bullets) {
      if (!bullet.dead && !star.dead && Math.abs(bullet.x - star.x) < 27 && Math.abs(bullet.y - star.y) < 30) {
        bullet.dead = true; star.dead = true; burst(star.x, star.y);
        bonuses.push({ x: Math.max(24, Math.min(CONFIG.width - 24, star.x)), y: star.y, type: star.type });
      }
    }
  }
  shootingStars = shootingStars.filter(star => !star.dead && star.x > -40);
  for (const bonus of bonuses) {
    bonus.y += CONFIG.bonusFallSpeed * dt;
    const collector = players.find(player =>
      Math.abs(bonus.x - player.x) < playerWidth() * player.scale / 2 + 15 &&
      Math.abs(bonus.y - player.y) < CONFIG.playerHeight * player.scale / 2 + 15);
    if (!collector) continue;
    bonus.dead = true;
    if (bonus.type === 'shield') {
      players.forEach(player => { player.protection = Math.max(player.protection, CONFIG.bonusShieldDuration); });
      ui.announcement.textContent = 'Щит для обох на 12 секунд!';
    } else if (bonus.type === 'rocket') {
      collector.rockets++;
      ui.announcement.textContent = `Ще одна ракета! Разом: ${collector.rockets}`;
    } else if (bonus.type === 'life') {
      lives++;
      updateHud();
      ui.announcement.textContent = '+1 спільне життя! ♥';
    } else {
      collector.mines++;
      ui.announcement.textContent = `Бомба готова! Натисни ${collector === players[0] ? '+' : 'R'}`;
    }
    noticeTimer = 2.5;
  }
  bonuses = bonuses.filter(bonus => !bonus.dead && bonus.y < CONFIG.height + 30);
}
function launchMines(player) {
  if (!player || state !== 'playing') return;
  if (player.mines === 0) return;
  player.mines--;
  mines.push({ x: player.x, y: player.y - CONFIG.playerHeight * player.scale / 2 - 15,
    color: player.color });
}
function updateMines(dt) {
  blasts.forEach(blast => { blast.life -= dt; });
  blasts = blasts.filter(blast => blast.life > 0);
  for (const mine of mines) {
    const previousY = mine.y;
    mine.y = Math.max(CONFIG.mineTop, mine.y - CONFIG.mineSpeed * dt);
    // Check the traveled segment so a bomb cannot skip a drone between frames.
    const contact = enemies.filter(enemy => !enemy.dead &&
      Math.abs(enemy.x - mine.x) < enemySize(enemy) / 2 + 10 &&
      enemy.y + enemySize(enemy) / 2 + 10 >= mine.y &&
      enemy.y - enemySize(enemy) / 2 - 10 <= previousY)
      .sort((a, b) => b.y - a.y)[0];
    if (!contact) continue; // Wait at the top until a drone reaches the mine.
    mine.dead = true;
    blasts.push({ x: contact.x, y: contact.y, life: 0.6 });
    for (const enemy of enemies) {
      if (!enemy.dead && enemy.row === contact.row && Math.abs(enemy.x - contact.x) <= CONFIG.mineRadius) {
        if (enemy.boss) {
          enemy.health = Math.max(0, enemy.health - 20 / droneHealth(enemy));
          enemy.hitFlash = 0.15;
          if (enemy.health > 0.000001) continue;
        }
        enemy.dead = true; score += enemy.superBoss ? 2000 : enemy.boss ? 1000 : CONFIG.pointsPerEnemy; burst(enemy.x, enemy.y);
      }
    }
    updateHud();
  }
  mines = mines.filter(mine => !mine.dead);
}
function drawMine(x, y, color = '#ffd078') {
  circle(x, y, 11, '#263451');
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y - 10); ctx.quadraticCurveTo(x + 3, y - 20, x + 12, y - 17); ctx.stroke();
  circle(x + 12, y - 17, 3, '#fff0a0');
}
function drawMines() {
  for (const mine of mines) drawMine(mine.x, mine.y, mine.color);
  for (const blast of blasts) {
    ctx.save(); ctx.globalAlpha = blast.life / 0.6;
    ctx.fillStyle = '#ffe59355'; ctx.beginPath();
    ctx.ellipse(blast.x, blast.y, CONFIG.mineRadius * (1 - blast.life / 0.6), 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe593'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.ellipse(blast.x, blast.y, CONFIG.mineRadius * (1 - blast.life / 0.6), 24, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}
function drawRocket(x, y, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#ffce78'; ctx.beginPath(); ctx.moveTo(-5, 12); ctx.lineTo(0, 23); ctx.lineTo(5, 12); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(9, 5);
  ctx.lineTo(12, 15); ctx.lineTo(-12, 15); ctx.lineTo(-9, 5); ctx.closePath(); ctx.fill();
  circle(0, -1, 4, '#183451'); ctx.restore();
}
function drawBonuses() {
  for (const star of shootingStars) {
    ctx.save(); ctx.translate(star.x, star.y); ctx.rotate(elapsed * 0.6);
    ctx.fillStyle = '#ffe68b'; ctx.shadowColor = '#ffdf78'; ctx.shadowBlur = 15;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5 - Math.PI / 2, radius = i % 2 === 0 ? 23 : 11;
      ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  for (const bonus of bonuses) {
    circle(bonus.x, bonus.y, 21, '#112a50');
    ctx.strokeStyle = bonus.type === 'life' ? '#ff8da8' : bonus.type === 'shield' ? '#9af5ff' : '#ffce78'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(bonus.x, bonus.y, 21, 0, Math.PI * 2); ctx.stroke();
    if (bonus.type === 'life') {
      ctx.save(); ctx.translate(bonus.x, bonus.y);
      ctx.fillStyle = '#ff8da8'; ctx.beginPath(); ctx.moveTo(0, 13);
      ctx.bezierCurveTo(-25, -2, -12, -20, 0, -8);
      ctx.bezierCurveTo(12, -20, 25, -2, 0, 13); ctx.fill(); ctx.restore();
      continue;
    }
    if (bonus.type === 'mine') { drawMine(bonus.x, bonus.y); continue; }
    if (bonus.type === 'rocket') { drawRocket(bonus.x, bonus.y, '#ffce78'); continue; }
    ctx.fillStyle = '#9af5ff'; ctx.beginPath(); ctx.moveTo(bonus.x - 11, bonus.y - 10);
    ctx.lineTo(bonus.x + 11, bonus.y - 10); ctx.lineTo(bonus.x + 9, bonus.y + 5);
    ctx.lineTo(bonus.x, bonus.y + 14); ctx.lineTo(bonus.x - 9, bonus.y + 5); ctx.closePath(); ctx.fill();
  }
}
function circle(x, y, radius, color) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
}
function drawShip(name, x, y, width, height) {
  if (artwork[name]) { ctx.drawImage(artwork[name], x - width / 2, y - height / 2, width, height); return; }
  // Local images may be unavailable: keep the game playable with friendly shapes.
  if (name === 'jesus_v1' || name === 'skeleton_god_v1') {
    circle(x, y - height * 0.3, width * 0.23, '#efd1ac');
    ctx.fillStyle = name === 'jesus_v1' ? '#fff0cd' : '#b98253';
    ctx.fillRect(x - width * 0.3, y - height * 0.1, width * 0.6, height * 0.55);
  } else if (name === 'player') {
    circle(x, y - height * 0.12, width * 0.26, '#9aeeff');
    circle(x, y - height * 0.06, width * 0.18, '#8fe25f');
    ctx.fillStyle = '#ffcf68'; ctx.beginPath(); ctx.ellipse(x, y + height * 0.2, width * 0.47, height * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    circle(x - width * 0.07, y - height * 0.1, width * 0.025, '#16345c');
    circle(x + width * 0.07, y - height * 0.1, width * 0.025, '#16345c');
  } else {
    ctx.fillStyle = '#9daebe'; ctx.beginPath(); ctx.moveTo(x, y + height / 2);
    ctx.lineTo(x - width / 2, y - height / 4); ctx.lineTo(x, y - height / 8);
    ctx.lineTo(x + width / 2, y - height / 4); ctx.closePath(); ctx.fill();
  }
}
// Local Canvas artwork: three recognizable silhouettes with friendly robot faces.
function drawBoss(enemy) {
  ctx.save(); ctx.translate(enemy.x, enemy.y);
  if (enemy.superBoss) {
    ctx.scale(1.2, 1.2);
    ctx.strokeStyle = '#ffcf73'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 73, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffcf73'; ctx.beginPath(); ctx.moveTo(-30, -47);
    ctx.lineTo(-34, -72); ctx.lineTo(-12, -58); ctx.lineTo(0, -75);
    ctx.lineTo(12, -58); ctx.lineTo(34, -72); ctx.lineTo(30, -47); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = enemy.hitFlash > 0 ? '#fff0ce' : ['#ce435e', '#e2594e', '#9e3b60'][enemy.variant];
  ctx.strokeStyle = '#ffaaa4'; ctx.lineWidth = 3;
  if (enemy.variant === 0) {
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 30, -15); ctx.lineTo(side * 70, -45);
      ctx.lineTo(side * 72, 28); ctx.lineTo(side * 50, 12); ctx.lineTo(side * 28, 28);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, 0, 43, 51, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (enemy.variant === 1) {
    ctx.beginPath(); ctx.moveTo(0, -62); ctx.lineTo(73, 28); ctx.lineTo(25, 12);
    ctx.lineTo(0, 65); ctx.lineTo(-25, 12); ctx.lineTo(-73, 28); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ffdc97'; ctx.beginPath(); ctx.moveTo(-50, 14); ctx.lineTo(0, -27); ctx.lineTo(50, 14); ctx.stroke();
  } else {
    ctx.fillRect(-50, -46, 100, 98); ctx.strokeRect(-50, -46, 100, 98);
    for (const side of [-1, 1]) {
      ctx.fillRect(side * 58 - 12, -60, 24, 120); ctx.strokeRect(side * 58 - 12, -60, 24, 120);
      circle(side * 58, 37, 7, '#ffce78');
    }
    ctx.fillStyle = '#fa7585'; ctx.fillRect(-32, -62, 64, 18);
  }
  for (const x of [-16, 16]) { circle(x, -10, 10, '#fff0dc'); circle(x, -8, 4, '#293955'); }
  ctx.strokeStyle = '#431e41'; ctx.beginPath(); ctx.moveTo(-12, 17); ctx.quadraticCurveTo(0, 24, 12, 17); ctx.stroke();
  for (const x of [-25, 25]) { circle(x, 48, 6, '#ffd885'); }
  ctx.restore();
  ctx.fillStyle = '#172643'; ctx.fillRect(65, 88, 350, 12);
  ctx.fillStyle = '#ff788a'; ctx.fillRect(65, 88, 350 * enemy.health, 12);
  ctx.strokeStyle = '#ffd0d5'; ctx.lineWidth = 1; ctx.strokeRect(65, 88, 350, 12);
  ctx.fillStyle = '#ffe4dc'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${enemy.superBoss ? 'Багряний імператор' : BOSS_NAMES[enemy.variant]} · ${Math.ceil(enemy.health * droneHealth(enemy))} / ${droneHealth(enemy)}`, 240, 119);
}
function drawBackground() {
  const gradient = ctx.createLinearGradient(0, 0, 480, 720);
  gradient.addColorStop(0, '#101b43'); gradient.addColorStop(0.6, '#173b72'); gradient.addColorStop(1, '#122952');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 480, 720);
  circle(515, 365, 144, '#547cc51a'); circle(479, 328, 31, '#0b255e25');
  circle(442, 426, 43, '#0b255e25'); circle(65, 470, 36, '#86bdff0c');
  for (const star of stars) {
    ctx.globalAlpha = star.opacity; circle(star.x, star.y, star.radius, '#c3e4ff');
  }
  ctx.globalAlpha = 1;
  for (const [x, y] of [[47, 320], [398, 503], [380, 86], [105, 570]]) {
    ctx.fillStyle = '#9adfffa0'; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 2, y - 2);
    ctx.lineTo(x + 6, y); ctx.lineTo(x + 2, y + 2); ctx.lineTo(x, y + 6);
    ctx.lineTo(x - 2, y + 2); ctx.lineTo(x - 6, y); ctx.lineTo(x - 2, y - 2); ctx.fill();
  }
}
function draw() {
  drawBackground();
  if (state === 'menu') {
    // Draw the supplied SVG on canvas, aligned with the responsive menu's hero slot.
    const rect = ui.hero.getBoundingClientRect(), bounds = canvas.getBoundingClientRect();
    const scale = CONFIG.width / bounds.width;
    const x = (rect.x + rect.width / 2 - bounds.x) * scale;
    const y = (rect.y + rect.height / 2 - bounds.y) * scale;
    const height = Math.min(135, rect.height * scale);
    if (document.querySelector('input[name="characters"]:checked').value === 'human') {
      drawShip('jesus_v1', x - height * 0.45, y, height * 2 / 3, height);
      drawShip('skeleton_god_v1', x + height * 0.45, y, height * 2 / 3, height);
    } else drawShip('player', x, y, height * 4 / 3, height);
    return;
  }
  ctx.strokeStyle = '#f5a7d55c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(25, CONFIG.bottom); ctx.lineTo(455, CONFIG.bottom); ctx.stroke();
  for (const enemy of enemies) {
    if (enemy.boss) { drawBoss(enemy); continue; }
    const size = enemySize(enemy), type = ENEMY_TYPES[enemy.type];
    if (level > 1) {
      // Armor grows with the level; its glow fades as the drone takes damage.
      ctx.save(); ctx.globalAlpha = 0.25 + enemy.health * 0.5;
      ctx.strokeStyle = type.color; ctx.lineWidth = Math.min(5, 1 + (level - 1) * 0.4);
      ctx.beginPath(); ctx.ellipse(enemy.x, enemy.y, size / 2 + 5, size / 2 + 5, 0, 0, Math.PI * 2); ctx.stroke();
      const marks = Math.min(12, level - 1);
      for (let i = 0; i < marks; i++) {
        const angle = i / marks * Math.PI * 2;
        circle(enemy.x + Math.cos(angle) * (size / 2 + 5), enemy.y + Math.sin(angle) * (size / 2 + 5), 2, type.color);
      }
      ctx.restore();
    }
    ctx.save(); ctx.filter = type.filter;
    drawShip('shahed', enemy.x, enemy.y, size, size); ctx.restore();
    // Distinct markings supplement color: twin lights, swept wings, or armored core.
    if (enemy.type === 1) {
      circle(enemy.x - size * 0.16, enemy.y, 3, type.color);
      circle(enemy.x + size * 0.16, enemy.y, 3, type.color);
    } else if (enemy.type === 2) {
      ctx.strokeStyle = type.color; ctx.lineWidth = 3; ctx.beginPath();
      ctx.moveTo(enemy.x - size * 0.4, enemy.y - size * 0.2);
      ctx.lineTo(enemy.x, enemy.y + size * 0.25);
      ctx.lineTo(enemy.x + size * 0.4, enemy.y - size * 0.2); ctx.stroke();
    } else if (enemy.type === 3) {
      ctx.fillStyle = type.color; ctx.fillRect(enemy.x - 5, enemy.y - size * 0.2, 10, size * 0.4);
    }
    const barWidth = Math.max(22, size * 0.7), barY = enemy.y - size / 2 - 8;
    ctx.fillStyle = '#0b173a'; ctx.fillRect(enemy.x - barWidth / 2, barY, barWidth, 4);
    ctx.fillStyle = enemy.hitFlash > 0 ? '#ffffff' : (enemy.health > 0.5 ? '#aee45c' : '#ffd078');
    ctx.fillRect(enemy.x - barWidth / 2, barY, barWidth * enemy.health, 4);
  }
  ctx.save(); ctx.shadowBlur = 12; ctx.shadowColor = '#8fffea'; ctx.fillStyle = '#caff9b';
  for (const bullet of bullets) {
    ctx.fillStyle = bullet.color; ctx.shadowColor = bullet.color;
    const width = 3 + bullet.damage * 3;
    ctx.fillRect(bullet.x - width / 2, bullet.y - 9, width, 18);
  }
  ctx.restore();
  ctx.save(); ctx.shadowBlur = 10; ctx.shadowColor = '#ffac7a';
  for (const bullet of enemyBullets) {
    circle(bullet.x, bullet.y, CONFIG.enemyBulletRadius, '#ffac7a');
    circle(bullet.x, bullet.y, 2.5, '#fff2d0');
  }
  ctx.restore();
  for (const player of players) {
    if (player.protection > 0) {
      ctx.strokeStyle = player.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(player.x, player.y, playerWidth() * player.scale / 2 + 7,
        CONFIG.playerHeight * player.scale / 2 + 6, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save(); ctx.filter = characterMode === 'ufo' ? player.tint : 'none';
    drawShip(playerArt(player), player.x, player.y, playerWidth() * player.scale, CONFIG.playerHeight * player.scale);
    ctx.restore();
    if (player.mines > 0) {
      const x = Math.max(16, Math.min(CONFIG.width - 16, player.x + playerWidth() * player.scale / 2 + 16));
      drawMine(x, player.y, player.color);
      ctx.fillStyle = player.color; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(`×${player.mines}`, x, player.y + 26);
    }
    for (let i = 0; i < player.rockets; i++) {
      const rocket = rocketPosition(player, i);
      drawRocket(rocket.x, rocket.y, player.color);
    }
  }
  drawBonuses();
  drawMines();
  for (const p of particles) { ctx.globalAlpha = p.life / 0.55; circle(p.x, p.y, 3, p.color); }
  ctx.globalAlpha = 1;
}
// Clamp long frames so a slow computer cannot suddenly rush the enemies forward.
function frame(timestamp) {
  const dt = lastTime === null ? 0 : Math.min((timestamp - lastTime) / 1000, 0.05);
  lastTime = timestamp;
  if (state === 'playing') update(dt);
  draw(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
