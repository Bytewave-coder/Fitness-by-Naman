const state = {
  water: Number(localStorage.getItem('water')) || 0,
  streak: Number(localStorage.getItem('streak')) || 0,
  theme: localStorage.getItem('theme') || 'dark'
};

const el = {
  waterCounter: document.getElementById('waterCounter'),
  streakCounter: document.getElementById('streakCounter'),
  drinkBtn: document.getElementById('drinkBtn'),
  resetWaterBtn: document.getElementById('resetWaterBtn'),
  themeToggle: document.getElementById('themeToggle'),
  bmiForm: document.getElementById('bmiForm'),
  bmiResult: document.getElementById('bmiResult'),
  calorieForm: document.getElementById('calorieForm'),
  calorieResult: document.getElementById('calorieResult'),
  planForm: document.getElementById('planForm'),
  planOutput: document.getElementById('planOutput'),
  visitorCount: document.getElementById('visitorCount'),
  uniqueVisitors: document.getElementById('uniqueVisitors'),
  deviceBreakdown: document.getElementById('deviceBreakdown'),
  interactionBreakdown: document.getElementById('interactionBreakdown')
};

const storage = {
  deviceCounts: JSON.parse(localStorage.getItem('deviceCounts') || '{}'),
  interactions: JSON.parse(localStorage.getItem('interactions') || '{}')
};

const COUNTER_NAMESPACE = `fitpulse_${location.hostname.replace(/[^a-z0-9]/gi, '_')}`;
const COUNTER_KEY = 'visits';
const OPTIONAL_ANALYTICS_ENDPOINT = window.FITPULSE_ANALYTICS_ENDPOINT || '';

function setTheme() {
  document.body.classList.toggle('light', state.theme === 'light');
}

function updateCounters() {
  el.waterCounter.textContent = `${state.water} / 8 glasses`;
  el.streakCounter.textContent = `${state.streak} days`;
}

function detectBrowser() {
  const ua = navigator.userAgent;
  if (ua.includes('Edg')) return 'Edge';
  if (ua.includes('Chrome')) return 'Chrome';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Safari')) return 'Safari';
  return 'Other';
}

function detectDeviceType() {
  if (/Mobi|Android/i.test(navigator.userAgent)) return 'mobile';
  if (/iPad|Tablet/i.test(navigator.userAgent)) return 'tablet';
  return 'desktop';
}

async function incrementGlobalVisitCounter() {
  try {
    const url = `https://api.countapi.xyz/hit/${COUNTER_NAMESPACE}/${COUNTER_KEY}`;
    const response = await fetch(url, { cache: 'no-store' });
    const data = await response.json();
    el.visitorCount.textContent = data.value ?? 'N/A';
  } catch {
    const local = Number(localStorage.getItem('offlineVisitCount') || '0') + 1;
    localStorage.setItem('offlineVisitCount', String(local));
    el.visitorCount.textContent = `${local} (offline local)`;
  }
}

function trackDevice() {
  const device = detectDeviceType();
  storage.deviceCounts[device] = (storage.deviceCounts[device] || 0) + 1;
  localStorage.setItem('deviceCounts', JSON.stringify(storage.deviceCounts));

  el.deviceBreakdown.innerHTML = '';
  Object.entries(storage.deviceCounts).forEach(([type, count]) => {
    const li = document.createElement('li');
    li.textContent = `${type}: ${count}`;
    el.deviceBreakdown.appendChild(li);
  });

  const uniqueKey = `${device}-${detectBrowser()}-${navigator.language}`;
  if (!localStorage.getItem('visitorFingerprint')) {
    localStorage.setItem('visitorFingerprint', uniqueKey);
  }
  el.uniqueVisitors.textContent = localStorage.getItem('visitorFingerprint') ? '1' : '0';

  sendOptionalServerAnalytics('visit', {
    device,
    browser: detectBrowser(),
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
  });
}

function registerInteraction(eventType, metadata = {}) {
  storage.interactions[eventType] = (storage.interactions[eventType] || 0) + 1;
  localStorage.setItem('interactions', JSON.stringify(storage.interactions));
  renderInteractionBreakdown();
  sendOptionalServerAnalytics(eventType, metadata);
}

function renderInteractionBreakdown() {
  el.interactionBreakdown.innerHTML = '';
  Object.entries(storage.interactions).forEach(([name, count]) => {
    const li = document.createElement('li');
    li.textContent = `${name}: ${count}`;
    el.interactionBreakdown.appendChild(li);
  });
}

function sendOptionalServerAnalytics(eventType, metadata = {}) {
  if (!OPTIONAL_ANALYTICS_ENDPOINT) return;
  const payload = {
    eventType,
    metadata,
    createdAt: new Date().toISOString(),
    userAgent: navigator.userAgent
  };

  if (navigator.sendBeacon) {
    navigator.sendBeacon(OPTIONAL_ANALYTICS_ENDPOINT, JSON.stringify(payload));
    return;
  }

  fetch(OPTIONAL_ANALYTICS_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true
  }).catch(() => {});
}

function drawProgressChart() {
  const canvas = document.getElementById('progressChart');
  const ctx = canvas.getContext('2d');
  const points = [40, 52, 49, 58, 62, 71, 80];

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#65b4ff';
  ctx.lineWidth = 3;
  ctx.beginPath();

  points.forEach((value, index) => {
    const x = 30 + index * 55;
    const y = 200 - value * 2;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.stroke();
  ctx.fillStyle = '#aab6d3';
  points.forEach((value, index) => {
    const x = 30 + index * 55;
    const y = 200 - value * 2;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function switchTabs() {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`${tab.dataset.tab}Form`).classList.add('active');
      registerInteraction(`tab_${tab.dataset.tab}`);
    });
  });
}

function wireEvents() {
  el.drinkBtn.addEventListener('click', () => {
    state.water = Math.min(8, state.water + 1);
    localStorage.setItem('water', String(state.water));
    updateCounters();
    registerInteraction('water_plus');
  });

  el.resetWaterBtn.addEventListener('click', () => {
    state.water = 0;
    localStorage.setItem('water', '0');
    updateCounters();
    registerInteraction('water_reset');
  });

  document.querySelectorAll('.habit').forEach((checkbox) => {
    checkbox.addEventListener('change', (event) => {
      if (event.target.checked) {
        state.streak += 1;
        localStorage.setItem('streak', String(state.streak));
        updateCounters();
      }
      registerInteraction('habit_toggle', { habit: checkbox.value });
    });
  });

  el.themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', state.theme);
    setTheme();
    registerInteraction('theme_toggle', { theme: state.theme });
  });

  el.planForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const goal = document.getElementById('goal').value;
    const days = Number(document.getElementById('days').value);
    const level = document.getElementById('level').value;

    const split = goal === 'Muscle Gain'
      ? ['Push Strength', 'Pull Hypertrophy', 'Leg Power', 'Core + Mobility']
      : goal === 'Fat Loss'
        ? ['HIIT + Core', 'Upper Body Circuit', 'Lower Body Circuit', 'Steady Cardio']
        : ['Speed Drills', 'Power Lifts', 'Plyometrics', 'Recovery Conditioning'];

    el.planOutput.innerHTML = '';
    split.slice(0, days).forEach((day, idx) => {
      const li = document.createElement('li');
      li.textContent = `Day ${idx + 1} (${level}): ${day}`;
      el.planOutput.appendChild(li);
    });

    registerInteraction('plan_generated', { goal, days, level });
  });

  el.bmiForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const h = Number(document.getElementById('height').value) / 100;
    const w = Number(document.getElementById('weight').value);
    const bmi = w / (h * h);
    el.bmiResult.textContent = `BMI: ${bmi.toFixed(1)} (${bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese'})`;
    registerInteraction('bmi_calc', { bmi: bmi.toFixed(1) });
  });

  el.calorieForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const age = Number(document.getElementById('age').value);
    const height = Number(document.getElementById('calHeight').value);
    const weight = Number(document.getElementById('calWeight').value);
    const gender = document.getElementById('gender').value;

    const bmr = gender === 'male'
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;

    const calories = Math.round(bmr * 1.55);
    document.getElementById('calorieGoal').textContent = `${calories} kcal`;
    el.calorieResult.textContent = `Estimated maintenance calories: ${calories} kcal/day`;
    registerInteraction('calorie_calc', { calories });
  });

  document.getElementById('startPlanBtn').addEventListener('click', () => {
    document.getElementById('planForm').scrollIntoView({ behavior: 'smooth' });
    registerInteraction('cta_start_plan');
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

async function init() {
  setTheme();
  updateCounters();
  wireEvents();
  switchTabs();
  drawProgressChart();
  renderInteractionBreakdown();
  trackDevice();
  await incrementGlobalVisitCounter();
  registerServiceWorker();
}

init();
