/* ============================================================
   pixel caret — анимация
   Вращение | / - \ на крошечном холсте 20×24, увеличенном
   без сглаживания. Глитч квантован под пиксельную сетку.
   Все параметры — в CONFIG.
   ============================================================ */

const CONFIG = {
  frames: ['|', '/', '-', '\\'],
  frameMs: 90,             // скорость вращения каретки
  font: '15px monospace',  // реальный терминальный размер глифа
  glyphColor: '#f4f4f2',
  bloomColor: 'rgba(232, 232, 228, 0.5)',
  bloomFlickerMs: 200,     // дыхание белёсого ореола
  glitch: {
    minDelay: 1200,        // пауза между сбоями, мс
    maxDelay: 4500,
    minDur: 80,            // длительность одного сбоя, мс
    maxDur: 260,
    tickMs: 40,            // шаг перерисовки внутри сбоя
    dropoutChance: 0.25,   // шанс почти полного гашения глифа
  },
  // Размер пикселя подбирается под вьюпорт: каретка занимает
  // примерно targetShare от меньшей стороны экрана.
  scale: { targetShare: 0.55, minPx: 6, maxPx: 26 },
};

const COLS = 20;
const ROWS = 24;

const caretEl = document.getElementById('caret');
const glyphCanvas = document.getElementById('canvas-glyph');
const bloomCanvas = document.getElementById('canvas-bloom');
const glyphCtx = glyphCanvas.getContext('2d');
const bloomCtx = bloomCanvas.getContext('2d');

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let frameIndex = 0;

/* ---------- отрисовка ---------- */

function drawFrame() {
  const ch = CONFIG.frames[frameIndex];

  glyphCtx.clearRect(0, 0, COLS, ROWS);
  glyphCtx.font = CONFIG.font;
  glyphCtx.textAlign = 'center';
  glyphCtx.textBaseline = 'middle';
  glyphCtx.fillStyle = CONFIG.glyphColor;
  glyphCtx.fillText(ch, COLS / 2, ROWS / 2 + 1);

  // Белёсый ореол: тот же глиф, размноженный на соседние пиксели
  bloomCtx.clearRect(0, 0, COLS, ROWS);
  bloomCtx.font = CONFIG.font;
  bloomCtx.textAlign = 'center';
  bloomCtx.textBaseline = 'middle';
  bloomCtx.fillStyle = CONFIG.bloomColor;
  const cx = COLS / 2;
  const cy = ROWS / 2 + 1;
  bloomCtx.fillText(ch, cx - 1, cy);
  bloomCtx.fillText(ch, cx + 1, cy);
  bloomCtx.fillText(ch, cx, cy - 1);
  bloomCtx.fillText(ch, cx, cy + 1);
}

/* ---------- вращение ---------- */

drawFrame();

if (!reducedMotion) {
  setInterval(() => {
    frameIndex = (frameIndex + 1) % CONFIG.frames.length;
    drawFrame();
  }, CONFIG.frameMs);

  // Дыхание ореола
  setInterval(() => {
    bloomCanvas.style.opacity = (0.4 + Math.random() * 0.3).toFixed(2);
  }, CONFIG.bloomFlickerMs);
}

/* ---------- глитч, квантованный под пиксельную сетку ---------- */

function pxUnit() {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px'));
}

function scheduleGlitch() {
  const g = CONFIG.glitch;
  const delay = g.minDelay + Math.random() * (g.maxDelay - g.minDelay);
  setTimeout(runGlitch, delay);
}

function runGlitch() {
  const g = CONFIG.glitch;
  const px = pxUnit();
  const duration = g.minDur + Math.random() * (g.maxDur - g.minDur);
  const end = Date.now() + duration;

  const tick = setInterval(() => {
    // срез — целое число пиксельных рядов
    const y1 = Math.floor(Math.random() * 6) * 10;
    const y2 = y1 + 10 + Math.floor(Math.random() * 2) * 10;
    const dx = Math.floor(Math.random() * 3 - 1) * px;

    glyphCanvas.style.clipPath =
      `polygon(0 ${y1}%, 100% ${y1}%, 100% ${y2}%, 0 ${y2}%)`;
    glyphCanvas.style.transform = `translate(${dx}px, 0)`;
    glyphCanvas.style.opacity = Math.random() < g.dropoutChance ? '0.3' : '1';

    if (Date.now() > end) {
      clearInterval(tick);
      glyphCanvas.style.clipPath = 'none';
      glyphCanvas.style.transform = 'none';
      glyphCanvas.style.opacity = '1';
      scheduleGlitch();
    }
  }, g.tickMs);
}

if (!reducedMotion) {
  scheduleGlitch();
}

/* ---------- адаптивный масштаб ---------- */

function fitToViewport() {
  const s = CONFIG.scale;
  const side = Math.min(window.innerWidth, window.innerHeight);
  let px = Math.floor((side * s.targetShare) / ROWS);
  px = Math.max(s.minPx, Math.min(s.maxPx, px));
  // кратность 3 — чтобы субпиксельные R|G|B полосы делились ровно
  px = Math.max(3, px - (px % 3));
  document.documentElement.style.setProperty('--px', px);
}

fitToViewport();
window.addEventListener('resize', fitToViewport);
