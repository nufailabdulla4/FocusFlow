const timerEl = document.getElementById("timer");
const statusEl = document.getElementById("status");
const quoteEl = document.getElementById("quote");
const progressEl = document.getElementById("progress");
const ringWrap = document.getElementById("ringWrap");
const taskEl = document.getElementById("task");
const countEl = document.getElementById("count");
const minutesEl = document.getElementById("minutes");
const streakEl = document.getElementById("streak");
const startBtn = document.getElementById("start");
const pauseBtn = document.getElementById("pause");
const resetBtn = document.getElementById("reset");
const modeBtns = document.querySelectorAll(".mode");
const canvas = document.getElementById("confetti");
const ctx = canvas.getContext("2d");

const CIRCUMFERENCE = 2 * Math.PI * 88;
progressEl.style.strokeDasharray = CIRCUMFERENCE;

const quotes = [
  "Small steps every day build big results.",
  "Focus on progress, not perfection.",
  "Deep work today, freedom tomorrow.",
  "You don't have to be great to start, but you have to start.",
  "One session at a time. You've got this!",
  "Discipline is choosing what you want most over what you want now.",
  "Great things never came from comfort zones.",
  "Done is better than perfect."
];

let totalSeconds = 25 * 60;
let remaining = totalSeconds;
let currentLabel = "Focus";
let interval = null;
let endTime = null;

// ---------- Saved stats ----------
let stats = JSON.parse(localStorage.getItem("focusflow") || '{"sessions":0,"minutes":0,"streak":0}');

function saveStats() {
  localStorage.setItem("focusflow", JSON.stringify(stats));
  countEl.textContent = stats.sessions;
  minutesEl.textContent = stats.minutes;
  streakEl.textContent = stats.streak;
}

// ---------- Rendering ----------
function render() {
  const m = String(Math.floor(remaining / 60)).padStart(2, "0");
  const s = String(remaining % 60).padStart(2, "0");
  timerEl.textContent = `${m}:${s}`;
  document.title = `${m}:${s} - FocusFlow`;

  const fraction = remaining / totalSeconds;
  progressEl.style.strokeDashoffset = CIRCUMFERENCE * (1 - fraction);
}

// ---------- Timer logic ----------
function start() {
  if (interval) return;
  endTime = Date.now() + remaining * 1000;
  ringWrap.classList.add("running");
  const task = taskEl.value.trim();
  statusEl.textContent = task ? `Working on: ${task}` : `${currentLabel} in progress`;

  interval = setInterval(() => {
    remaining = Math.max(0, Math.round((endTime - Date.now()) / 1000));
    render();
    if (remaining <= 0) finish();
  }, 250);
}

function pause() {
  if (!interval) return;
  clearInterval(interval);
  interval = null;
  ringWrap.classList.remove("running");
  statusEl.textContent = "Paused";
}

function reset() {
  clearInterval(interval);
  interval = null;
  ringWrap.classList.remove("running");
  remaining = totalSeconds;
  statusEl.textContent = `Ready for ${currentLabel}`;
  render();
}

function finish() {
  clearInterval(interval);
  interval = null;
  ringWrap.classList.remove("running");

  if (currentLabel === "Focus") {
    stats.sessions++;
    stats.streak++;
    stats.minutes += totalSeconds / 60;
    saveStats();
    statusEl.textContent = "Great work! Take a break 🎉";
  } else {
    statusEl.textContent = "Break over. Ready to focus?";
  }

  playSound();
  launchConfetti();
}

// ---------- Sound (no audio file needed) ----------
function playSound() {
  try {
    const audio = new (window.AudioContext || window.webkitAudioContext)();
    [523, 659, 784].forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = freq;
      osc.type = "sine";
      gain.gain.setValueAtTime(0.2, audio.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.18 + 0.4);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(audio.currentTime + i * 0.18);
      osc.stop(audio.currentTime + i * 0.18 + 0.4);
    });
  } catch (e) {}
}

// ---------- Confetti ----------
let pieces = [];
let confettiRunning = false;

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function launchConfetti() {
  const colors = ["#ff6a88", "#ffd200", "#00f5a0", "#00d9f5", "#a18cd1", "#ff99ac"];
  for (let i = 0; i < 160; i++) {
    pieces.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.4,
      size: 6 + Math.random() * 7,
      color: colors[Math.floor(Math.random() * colors.length)],
      speed: 2 + Math.random() * 4,
      drift: (Math.random() - 0.5) * 3,
      rot: Math.random() * 360,
      spin: (Math.random() - 0.5) * 12
    });
  }
  if (!confettiRunning) {
    confettiRunning = true;
    animateConfetti();
  }
}

function animateConfetti() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  pieces.forEach((p) => {
    p.y += p.speed;
    p.x += p.drift;
    p.rot += p.spin;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate((p.rot * Math.PI) / 180);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    ctx.restore();
  });
  pieces = pieces.filter((p) => p.y < canvas.height + 30);

  if (pieces.length) {
    requestAnimationFrame(animateConfetti);
  } else {
    confettiRunning = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
}

// ---------- Modes ----------
modeBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    modeBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    currentLabel = btn.dataset.label;
    totalSeconds = Number(btn.dataset.minutes) * 60;
    document.body.dataset.mode = btn.dataset.mode;
    reset();
  });
});

// ---------- Rotating quotes ----------
let quoteIndex = 0;
setInterval(() => {
  quoteEl.style.opacity = 0;
  setTimeout(() => {
    quoteIndex = (quoteIndex + 1) % quotes.length;
    quoteEl.textContent = quotes[quoteIndex];
    quoteEl.style.opacity = 0.85;
  }, 500);
}, 8000);

// ---------- Controls & shortcuts ----------
startBtn.addEventListener("click", start);
pauseBtn.addEventListener("click", pause);
resetBtn.addEventListener("click", reset);

document.addEventListener("keydown", (e) => {
  if (e.target === taskEl) return;
  if (e.code === "Space") {
    e.preventDefault();
    interval ? pause() : start();
  } else if (e.key.toLowerCase() === "r") {
    reset();
  }
});

// ---------- Init ----------
saveStats();
render();
