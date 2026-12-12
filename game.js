'use strict';

const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const COLORS = [
  null,
  '#4dd0e1', // I - cyan
  '#ffd54f', // O - yellow
  '#ba68c8', // T - purple
  '#81c784', // S - green
  '#e57373', // Z - red
  '#64b5f6', // J - pale blue
  '#ffb74d', // L - orange
  '#b0bec5', // Tuerca - acero
];

const COLORS_LIGHT = [
  null,
  '#00acc1', // I
  '#f9a825', // O
  '#8e24aa', // T
  '#43a047', // S
  '#e53935', // Z
  '#1e88e5', // J
  '#fb8c00', // L
  '#546e7a', // Tuerca
];

const PIECES = [
  null,
  [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]], // I
  [[2,2],[2,2]],                               // O
  [[0,3,0],[3,3,3],[0,0,0]],                  // T
  [[0,4,4],[4,4,0],[0,0,0]],                  // S
  [[5,5,0],[0,5,5],[0,0,0]],                  // Z
  [[6,0,0],[6,6,6],[0,0,0]],                  // J
  [[0,0,7],[7,7,7],[0,0,0]],                  // L
  [[8,8,8],[8,0,8],[8,8,8]],                  // Tuerca (agujero central)
];

const LINE_SCORES = [0, 100, 300, 500, 800];

/* ---- Skins visuales ----
   Cada skin aporta su paleta para el tema oscuro (colors) y el claro
   (colorsLight) — arrays 1-indexados con null inicial, como COLORS — y su
   propia función de pintado. render() recibe el contexto, así que sirve
   igual para #board y para #next-canvas. */
const SKINS = {
  retro: {
    name: 'Retro',
    colors: COLORS,
    colorsLight: COLORS_LIGHT,
    render(context, px, py, size, color) {
      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, size - 2, size - 2);
      // franja de brillo
      context.fillStyle = 'rgba(255,255,255,0.12)';
      context.fillRect(px + 1, py + 1, size - 2, 4);
    },
  },
  neon: {
    name: 'Neon',
    colors: [
      null,
      '#00f0ff', // I
      '#ffee00', // O
      '#c03cff', // T
      '#39ff6a', // S
      '#ff2d55', // Z
      '#2f8fff', // J
      '#ff9f1c', // L
      '#cdf6ff', // Tuerca
    ],
    colorsLight: [
      null,
      '#00c8ff', // I
      '#ffd400', // O
      '#a327e8', // T
      '#1fe659', // S
      '#ff1744', // Z
      '#1976ff', // J
      '#ff8c00', // L
      '#a9dbe8', // Tuerca
    ],
    render(context, px, py, size, color, alpha) {
      context.shadowColor = color;
      context.shadowBlur = Math.max(6, Math.round(size * 0.4));
      context.fillStyle = 'rgba(8,8,16,0.92)';
      context.fillRect(px + 2, py + 2, size - 4, size - 4);
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(px + 3, py + 3, size - 6, size - 6);
      // IMPORTANTE: sin esto la rejilla y todo lo posterior sale borroso
      context.shadowBlur = 0;
      context.shadowColor = 'transparent';
      // núcleo tenue, ya sin glow
      context.globalAlpha = alpha * 0.28;
      context.fillStyle = color;
      context.fillRect(px + 6, py + 6, size - 12, size - 12);
    },
  },
  pastel: {
    name: 'Pastel',
    colors: [
      null,
      '#a7e8f0', // I
      '#fdf0a0', // O
      '#d8b4f8', // T
      '#b9f3c2', // S
      '#ffb3ba', // Z
      '#a8c8f8', // J
      '#ffd6a5', // L
      '#dfe4ec', // Tuerca
    ],
    colorsLight: [
      null,
      '#7fd4e0', // I
      '#ecce7c', // O
      '#c39bea', // T
      '#8fd7a0', // S
      '#f29aa3', // Z
      '#8fb3e8', // J
      '#f2bd7e', // L
      '#b9c0cf', // Tuerca
    ],
    render(context, px, py, size, color, alpha) {
      const radius = Math.max(2, Math.round(size * 0.28));
      context.fillStyle = color;
      if (typeof context.roundRect === 'function') {
        context.beginPath();
        context.roundRect(px + 2, py + 2, size - 4, size - 4, radius);
        context.fill();
      } else {
        // bordes redondeados no disponibles: relleno plano
        context.fillRect(px + 2, py + 2, size - 4, size - 4);
      }
      // brillo suave arriba a la izquierda
      context.globalAlpha = alpha * 0.45;
      context.fillStyle = 'rgba(255,255,255,0.9)';
      context.fillRect(px + 5, py + 5, Math.max(2, Math.round(size * 0.32)), Math.max(2, Math.round(size * 0.12)));
    },
  },
  pixel: {
    name: 'Pixel art',
    colors: [
      null,
      '#2ec4b6', // I
      '#ffd60a', // O
      '#9d4edd', // T
      '#52b788', // S
      '#ef476f', // Z
      '#3a86ff', // J
      '#fb8500', // L
      '#8d99ae', // Tuerca
    ],
    colorsLight: [
      null,
      '#11867b', // I
      '#d9a400', // O
      '#7b2cbf', // T
      '#2d6a4f', // S
      '#c9184a', // Z
      '#1b4ed8', // J
      '#c05600', // L
      '#5c6b80', // Tuerca
    ],
    render(context, px, py, size, color) {
      context.fillStyle = color;
      context.fillRect(px, py, size, size);
      // patrón escalonado de píxeles
      const step = Math.max(3, Math.round(size / 5));
      const dot = Math.max(1, Math.round(size / 12));
      let iy = 0;
      for (let y = py + step; y < py + size - step / 2; y += step, iy++) {
        let ix = 0;
        for (let x = px + step; x < px + size - step / 2; x += step, ix++) {
          context.fillStyle = (ix + iy) % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';
          context.fillRect(x, y, dot, dot);
        }
      }
      // bordes marcados
      context.strokeStyle = 'rgba(0,0,0,0.55)';
      context.lineWidth = 2;
      context.strokeRect(px + 1, py + 1, size - 2, size - 2);
      context.fillStyle = 'rgba(255,255,255,0.3)';
      context.fillRect(px + 2, py + 2, size - 4, 2);
    },
  },
};

const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayScore = document.getElementById('overlay-score');
const restartBtn = document.getElementById('restart-btn');
const themeToggle = document.getElementById('theme-toggle');

/* ---- Skins: DOM y estado ---- */
const skinSelect = document.getElementById('skin-select');
let currentSkin = 'retro';

let board, current, next, score, lines, level, paused, gameOver, lastTime, dropAccum, dropInterval, animId;

function createBoard() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill(0));
}

function randomPiece() {
  const type = Math.floor(Math.random() * 8) + 1;
  const shape = PIECES[type].map(row => [...row]);
  return { type, shape, x: Math.floor(COLS / 2) - Math.floor(shape[0].length / 2), y: 0 };
}

function collide(shape, ox, oy) {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = ox + c;
      const ny = oy + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
      if (ny >= 0 && board[ny][nx]) return true;
    }
  }
  return false;
}

function rotateCW(shape) {
  const rows = shape.length, cols = shape[0].length;
  const result = Array.from({ length: cols }, () => new Array(rows).fill(0));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      result[c][rows - 1 - r] = shape[r][c];
  return result;
}

function tryRotate() {
  const rotated = rotateCW(current.shape);
  const kicks = [0, -1, 1, -2, 2];
  for (const kick of kicks) {
    if (!collide(rotated, current.x + kick, current.y)) {
      current.shape = rotated;
      current.x += kick;
      return;
    }
  }
}

function merge() {
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        board[current.y + r][current.x + c] = current.shape[r][c];
}

function clearLines() {
  let cleared = 0;
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r].every(v => v !== 0)) {
      board.splice(r, 1);
      board.unshift(new Array(COLS).fill(0));
      cleared++;
      r++;
    }
  }
  if (cleared) {
    lines += cleared;
    score += (LINE_SCORES[cleared] || 0) * level;
    level = Math.floor(lines / 10) + 1;
    dropInterval = Math.max(100, 1000 - (level - 1) * 90);
    updateHUD();
  }
}

function ghostY() {
  let gy = current.y;
  while (!collide(current.shape, current.x, gy + 1)) gy++;
  return gy;
}

function hardDrop() {
  const gy = ghostY();
  score += (gy - current.y) * 2;
  current.y = gy;
  lockPiece();
}

function softDrop() {
  if (!collide(current.shape, current.x, current.y + 1)) {
    current.y++;
    score += 1;
    updateHUD();
  } else {
    lockPiece();
  }
}

function lockPiece() {
  merge();
  clearLines();
  spawn();
}

function spawn() {
  current = next;
  next = randomPiece();
  if (collide(current.shape, current.x, current.y)) {
    endGame();
  }
  drawNext();
}

function updateHUD() {
  scoreEl.textContent = score.toLocaleString();
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function drawBlock(context, x, y, colorIndex, size, alpha) {
  if (!colorIndex) return;
  const skin = SKINS[currentSkin] || SKINS.retro;
  const palette = document.documentElement.dataset.theme === 'light' ? skin.colorsLight : skin.colors;
  const color = palette[colorIndex] || COLORS[colorIndex];
  const a = alpha ?? 1;
  context.globalAlpha = a;
  skin.render(context, x * size, y * size, size, color, a);
  context.globalAlpha = 1;
}

function drawGrid() {
  // en Neon la rejilla casi desaparece para que luzca el glow
  if (currentSkin === 'neon') ctx.strokeStyle = 'rgba(120, 230, 255, 0.07)';
  else ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--grid').trim();
  ctx.lineWidth = 0.5;
  for (let c = 1; c < COLS; c++) {
    ctx.beginPath();
    ctx.moveTo(c * BLOCK, 0);
    ctx.lineTo(c * BLOCK, ROWS * BLOCK);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r++) {
    ctx.beginPath();
    ctx.moveTo(0, r * BLOCK);
    ctx.lineTo(COLS * BLOCK, r * BLOCK);
    ctx.stroke();
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawGrid();

  // board
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      drawBlock(ctx, c, r, board[r][c], BLOCK);

  // ghost
  const gy = ghostY();
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      if (current.shape[r][c])
        drawBlock(ctx, current.x + c, gy + r, current.shape[r][c], BLOCK, 0.35);

  // current piece
  for (let r = 0; r < current.shape.length; r++)
    for (let c = 0; c < current.shape[r].length; c++)
      drawBlock(ctx, current.x + c, current.y + r, current.shape[r][c], BLOCK);
}

function drawNext() {
  const NB = 30;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const shape = next.shape;
  const offX = Math.floor((4 - shape[0].length) / 2);
  const offY = Math.floor((4 - shape.length) / 2);
  for (let r = 0; r < shape.length; r++)
    for (let c = 0; c < shape[r].length; c++)
      drawBlock(nextCtx, offX + c, offY + r, shape[r][c], NB);
}

function endGame() {
  gameOver = true;
  cancelAnimationFrame(animId);
  overlayTitle.textContent = 'GAME OVER';
  overlayScore.textContent = `Puntuación: ${score.toLocaleString()}`;
  overlay.classList.remove('hidden');
}

function togglePause() {
  if (gameOver) return;
  paused = !paused;
  if (!paused) {
    lastTime = performance.now();
    loop(lastTime);
  } else {
    cancelAnimationFrame(animId);
    overlayTitle.textContent = 'PAUSA';
    overlayScore.textContent = '';
    overlay.classList.remove('hidden');
  }
}

function loop(ts) {
  const dt = ts - lastTime;
  lastTime = ts;
  dropAccum += dt;
  if (dropAccum >= dropInterval) {
    dropAccum = 0;
    if (!collide(current.shape, current.x, current.y + 1)) {
      current.y++;
    } else {
      lockPiece();
    }
  }
  draw();
  animId = requestAnimationFrame(loop);
}

function init() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  paused = false;
  gameOver = false;
  dropInterval = 1000;
  dropAccum = 0;
  lastTime = performance.now();
  next = randomPiece();
  spawn();
  updateHUD();
  overlay.classList.add('hidden');
  cancelAnimationFrame(animId);
  animId = requestAnimationFrame(loop);
}

document.addEventListener('keydown', e => {
  if (e.target === skinSelect) return; // las flechas del selector de skin no juegan
  if (e.code === 'KeyP') { togglePause(); return; }
  if (paused || gameOver) return;
  switch (e.code) {
    case 'ArrowLeft':
      if (!collide(current.shape, current.x - 1, current.y)) current.x--;
      break;
    case 'ArrowRight':
      if (!collide(current.shape, current.x + 1, current.y)) current.x++;
      break;
    case 'ArrowDown':
      softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      tryRotate();
      break;
    case 'Space':
      e.preventDefault();
      hardDrop();
      break;
  }
  updateHUD();
});

restartBtn.addEventListener('click', init);

function applyTheme(theme) {
  const light = theme === 'light';
  if (light) document.documentElement.dataset.theme = 'light';
  else delete document.documentElement.dataset.theme;
  themeToggle.setAttribute('aria-checked', String(light));
  themeToggle.textContent = light ? '☾ Modo oscuro' : '☀ Modo claro';
  // el bucle está detenido en pausa / game over: repintar explícitamente
  if (current && next) { draw(); drawNext(); }
}

themeToggle.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('tetris-theme', theme); } catch (e) {}
  applyTheme(theme);
  themeToggle.blur(); // evita que Espacio vuelva a activar el botón
});

let savedTheme = null;
try { savedTheme = localStorage.getItem('tetris-theme'); } catch (e) {}
applyTheme(savedTheme === 'light' ? 'light' : 'dark');

/* ---- Skins: aplicación y persistencia ---- */
function isSkin(skin) {
  return typeof skin === 'string' && Object.prototype.hasOwnProperty.call(SKINS, skin);
}

function applySkin(skin) {
  currentSkin = isSkin(skin) ? skin : 'retro';
  // normaliza lo guardado: un valor inválido no se queda pegado
  if (currentSkin !== skin) {
    try { localStorage.setItem('tetris-skin', currentSkin); } catch (e) {}
  }
  // el CSS usa data-skin para cambiar --board-bg (Neon exige fondo negro)
  document.documentElement.dataset.skin = currentSkin;
  skinSelect.value = currentSkin;
  // el bucle está detenido en pausa / game over: repintar explícitamente
  if (current && next) { draw(); drawNext(); }
}

skinSelect.addEventListener('change', () => {
  const skin = isSkin(skinSelect.value) ? skinSelect.value : 'retro';
  try { localStorage.setItem('tetris-skin', skin); } catch (e) {}
  applySkin(skin);
  skinSelect.blur(); // evita que las teclas de juego actúen sobre el selector
});

let savedSkin = null;
try { savedSkin = localStorage.getItem('tetris-skin'); } catch (e) {}
applySkin(savedSkin);

init();
