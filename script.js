const openLetter = document.querySelector('#openLetter');
const letterSection = document.querySelector('#letter');
const musicToggle = document.querySelector('#musicToggle');
const musicLabel = musicToggle.querySelector('.music-label');

let pianoContext = null;
let pianoMaster = null;
let pianoTimer = null;
let pianoStep = 0;
let pianoMuted = false;

const pianoProgression = [
  [261.63, 329.63, 392.00, 493.88],
  [220.00, 261.63, 329.63, 392.00],
  [174.61, 220.00, 261.63, 349.23],
  [196.00, 246.94, 293.66, 392.00]
];

function createPianoVoice(frequency, startTime, duration, volume) {
  const oscillator = pianoContext.createOscillator();
  const overtone = pianoContext.createOscillator();
  const gain = pianoContext.createGain();
  const overtoneGain = pianoContext.createGain();

  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(frequency, startTime);
  oscillator.detune.setValueAtTime(-3, startTime);

  overtone.type = 'sine';
  overtone.frequency.setValueAtTime(frequency * 2, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.018);
  gain.gain.exponentialRampToValueAtTime(volume * 0.28, startTime + 0.9);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  overtoneGain.gain.setValueAtTime(volume * 0.16, startTime);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.7);

  oscillator.connect(gain);
  overtone.connect(overtoneGain);
  gain.connect(pianoMaster);
  overtoneGain.connect(pianoMaster);
  oscillator.start(startTime);
  overtone.start(startTime);
  oscillator.stop(startTime + duration + 0.05);
  overtone.stop(startTime + duration + 0.05);
}

function schedulePianoPhrase() {
  const now = pianoContext.currentTime;
  const chord = pianoProgression[pianoStep % pianoProgression.length];

  chord.forEach((frequency, index) => {
    createPianoVoice(frequency, now + index * 0.025, 4.8, 0.075);
  });

  const melody = [chord[3] * 2, chord[2] * 2, chord[1] * 2, chord[2] * 2];
  melody.forEach((frequency, index) => {
    createPianoVoice(frequency, now + 0.7 + index * 1.05, 1.65, 0.038);
  });

  pianoStep += 1;
}

async function startPiano() {
  if (!pianoContext) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    pianoContext = new AudioContext();
    pianoMaster = pianoContext.createGain();
    pianoMaster.gain.value = pianoMuted ? 0 : 0.58;

    const reverb = pianoContext.createDelay(1);
    const reverbGain = pianoContext.createGain();
    reverb.delayTime.value = 0.22;
    reverbGain.gain.value = 0.16;
    pianoMaster.connect(pianoContext.destination);
    pianoMaster.connect(reverb);
    reverb.connect(reverbGain);
    reverbGain.connect(pianoContext.destination);

    schedulePianoPhrase();
    pianoTimer = window.setInterval(schedulePianoPhrase, 4200);
  }

  await pianoContext.resume();
  musicToggle.hidden = false;
}

openLetter.addEventListener('click', () => {
  openLetter.setAttribute('aria-expanded', 'true');
  letterSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  startPiano();

  window.setTimeout(() => {
    letterSection.classList.add('visible');
  }, 180);

  createBurst();
});

const observer = new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) letterSection.classList.add('visible');
}, { threshold: 0.12 });

observer.observe(letterSection);

musicToggle.addEventListener('click', async () => {
  if (!pianoContext) {
    await startPiano();
  }

  pianoMuted = !pianoMuted;
  pianoMaster.gain.setTargetAtTime(pianoMuted ? 0 : 0.58, pianoContext.currentTime, 0.08);
  musicToggle.setAttribute('aria-pressed', String(pianoMuted));
  musicToggle.setAttribute('aria-label', pianoMuted ? 'Play piano music' : 'Mute piano music');
  musicLabel.textContent = pianoMuted ? 'Music off' : 'Music on';
});

const canvas = document.querySelector('#stars');
const context = canvas.getContext('2d');
let stars = [];

function resizeCanvas() {
  const scale = window.devicePixelRatio || 1;
  canvas.width = window.innerWidth * scale;
  canvas.height = window.innerHeight * scale;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  context.setTransform(scale, 0, 0, scale, 0, 0);

  stars = Array.from({ length: Math.min(110, Math.floor(window.innerWidth / 9)) }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    radius: Math.random() * 1.15 + 0.15,
    alpha: Math.random() * 0.65 + 0.15,
    speed: Math.random() * 0.008 + 0.002
  }));
}

function drawStars(time = 0) {
  context.clearRect(0, 0, window.innerWidth, window.innerHeight);

  stars.forEach((star, index) => {
    const twinkle = star.alpha + Math.sin(time * star.speed + index) * 0.18;
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fillStyle = `rgba(238, 224, 188, ${Math.max(0.05, twinkle)})`;
    context.fill();
  });

  requestAnimationFrame(drawStars);
}

function createBurst() {
  const rect = openLetter.getBoundingByClassName?.() || openLetter.getBoundingClientRect();
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + rect.height / 2;

  for (let i = 0; i < 26; i += 1) {
    const particle = document.createElement('span');
    particle.className = 'burst-particle';
    const angle = (Math.PI * 2 * i) / 26;
    const distance = 70 + Math.random() * 90;

    particle.style.cssText = `
      left:${originX}px;
      top:${originY}px;
      --tx:${Math.cos(angle) * distance}px;
      --ty:${Math.sin(angle) * distance}px;
      --delay:${Math.random() * 120}ms;
    `;

    document.body.appendChild(particle);
    particle.addEventListener('animationend', () => particle.remove());
  }
}

const style = document.createElement('style');
style.textContent = `
  .burst-particle {
    position: fixed;
    z-index: 20;
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: #efd99f;
    pointer-events: none;
    animation: burst 900ms var(--delay) cubic-bezier(.16,.75,.35,1) forwards;
  }
  @keyframes burst {
    0% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
    100% { opacity: 0; transform: translate(calc(-50% + var(--tx)), calc(-50% + var(--ty))) scale(.25); }
  }
`;
document.head.appendChild(style);

window.addEventListener('resize', resizeCanvas);
resizeCanvas();
drawStars();

const heartCanvas = document.querySelector('#heartCanvas');
const heartContext = heartCanvas.getContext('2d');
const heartDrawing = document.querySelector('#heartDrawing');
const heartStatus = document.querySelector('#heartStatus');
let drawingHeart = false;
let completedHeart = false;
let lastHeartPoint = null;
let drawnDistance = 0;

function drawHeartTemplate() {
  heartContext.clearRect(0, 0, heartCanvas.width, heartCanvas.height);
  heartContext.lineCap = 'round';
  heartContext.lineJoin = 'round';

  heartContext.beginPath();
  heartContext.moveTo(150, 165);
  heartContext.bezierCurveTo(127, 145, 72, 112, 48, 84);
  heartContext.bezierCurveTo(24, 56, 43, 28, 76, 28);
  heartContext.bezierCurveTo(112, 28, 137, 52, 150, 75);
  heartContext.strokeStyle = '#9a684a';
  heartContext.lineWidth = 4;
  heartContext.stroke();

  heartContext.beginPath();
  heartContext.moveTo(150, 165);
  heartContext.bezierCurveTo(173, 145, 228, 112, 252, 84);
  heartContext.bezierCurveTo(276, 56, 257, 28, 224, 28);
  heartContext.bezierCurveTo(188, 28, 163, 52, 150, 75);
  heartContext.setLineDash([7, 9]);
  heartContext.strokeStyle = 'rgba(154, 104, 74, 0.42)';
  heartContext.lineWidth = 3;
  heartContext.stroke();
  heartContext.setLineDash([]);
}

function getHeartPoint(event) {
  const rect = heartCanvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (heartCanvas.width / rect.width),
    y: (event.clientY - rect.top) * (heartCanvas.height / rect.height)
  };
}

function startHeartDrawing(event) {
  if (completedHeart) return;
  event.preventDefault();
  drawingHeart = true;
  heartCanvas.setPointerCapture?.(event.pointerId);
  lastHeartPoint = getHeartPoint(event);
}

function continueHeartDrawing(event) {
  if (!drawingHeart || completedHeart) return;

  const point = getHeartPoint(event);
  const distance = Math.hypot(point.x - lastHeartPoint.x, point.y - lastHeartPoint.y);

  if (point.x > 145) {
    drawnDistance += distance;
  }

  heartContext.beginPath();
  heartContext.moveTo(lastHeartPoint.x, lastHeartPoint.y);
  heartContext.lineTo(point.x, point.y);
  heartContext.setLineDash([]);
  heartContext.strokeStyle = '#a65a5b';
  heartContext.lineWidth = 4;
  heartContext.lineCap = 'round';
  heartContext.stroke();
  lastHeartPoint = point;

  if (drawnDistance > 145) {
    heartStatus.textContent = 'Keep drawing…';
  }

  if (drawnDistance > 250) {
    sealLetter();
  }
}

function stopHeartDrawing() {
  drawingHeart = false;
  lastHeartPoint = null;
}

function sealLetter() {
  if (completedHeart) return;
  completedHeart = true;
  stopHeartDrawing();
  heartDrawing.classList.add('completed');
  document.querySelector('.letter').classList.add('sealed');
  heartStatus.textContent = 'The letter is sealed';

  const rect = heartCanvas.getBoundingClientRect();
  const particles = 20;

  for (let i = 0; i < particles; i += 1) {
    const particle = document.createElement('span');
    particle.className = 'burst-particle';
    const angle = (Math.PI * 2 * i) / particles;
    const distance = 55 + Math.random() * 75;
    particle.style.cssText = `
      left:${rect.left + rect.width / 2}px;
      top:${rect.top + rect.height / 2}px;
      --tx:${Math.cos(angle) * distance}px;
      --ty:${Math.sin(angle) * distance}px;
      --delay:${Math.random() * 100}ms;
    `;
    document.body.appendChild(particle);
    particle.addEventListener('animationend', () => particle.remove());
  }
}

drawHeartTemplate();
heartCanvas.addEventListener('pointerdown', startHeartDrawing);
heartCanvas.addEventListener('pointermove', continueHeartDrawing);
heartCanvas.addEventListener('pointerup', stopHeartDrawing);
heartCanvas.addEventListener('pointercancel', stopHeartDrawing);
heartCanvas.addEventListener('pointerleave', stopHeartDrawing);
