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

function updateCounters() {
  el.waterCounter.textContent = `${state.water} / 8 glasses`;
  el.streakCounter.textContent = `${state.streak} days`;
}

function setTheme() {
  document.body.classList.toggle('light', state.theme === 'light');
}

function detectBrowser() {
  const ua = navigator.userAgent;
  if (ua.includes('Chrome')) return 'Chrome';
  if (ua.includes('Firefox')) return 'Firefox';
  if (ua.includes('Safari')) return 'Safari';
  if (ua.includes('Edg')) return 'Edge';
  return 'Other';
}

function detectDeviceType() {
  if (/Mobi|Android/i.test(navigator.userAgent)) return 'mobile';
  if (/iPad|Tablet/i.test(navigator.userAgent)) return 'tablet';
  return 'desktop';
}

async function postAnalytics(endpoint, payload) {
  try {
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    console.warn('Analytics failed', error);
  }
}

async function loadSummary() {
  try {
    const response = await fetch('/api/analytics/summary');
    const data = await response.json();

    el.visitorCount.textContent = data.totalVisits;
    el.uniqueVisitors.textContent = data.uniqueVisitors;

    el.deviceBreakdown.innerHTML = '';
    Object.entries(data.deviceBreakdown || {}).forEach(([device, count]) => {
      const li = document.createElement('li');
      li.textContent = `${device}: ${count}`;
      el.deviceBreakdown.appendChild(li);
    });

    el.interactionBreakdown.innerHTML = '';
    Object.entries(data.topInteractions || {}).forEach(([eventType, count]) => {
      const li = document.createElement('li');
      li.textContent = `${eventType}: ${count}`;
      el.interactionBreakdown.appendChild(li);
    });
  } catch (error) {
    el.visitorCount.textContent = 'Unavailable';
  }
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
      postAnalytics('/api/analytics/event', { eventType: `tab_${tab.dataset.tab}` });
    });
  });
}

function wireEvents() {
  el.drinkBtn.addEventListener('click', () => {
    state.water = Math.min(8, state.water + 1);
    localStorage.setItem('water', String(state.water));
    updateCounters();
    postAnalytics('/api/analytics/event', { eventType: 'water_plus' });
  });

  el.resetWaterBtn.addEventListener('click', () => {
    state.water = 0;
    localStorage.setItem('water', '0');
    updateCounters();
  });

  document.querySelectorAll('.habit').forEach((checkbox) => {
    checkbox.addEventListener('change', (event) => {
      if (event.target.checked) {
        state.streak += 1;
        localStorage.setItem('streak', String(state.streak));
        updateCounters();
      }
      postAnalytics('/api/analytics/event', { eventType: 'habit_toggle', metadata: { habit: checkbox.value } });
    });
  });

  el.themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', state.theme);
    setTheme();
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

    postAnalytics('/api/analytics/event', {
      eventType: 'plan_generated',
      metadata: { goal, days, level }
    });
  });

  el.bmiForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const h = Number(document.getElementById('height').value) / 100;
    const w = Number(document.getElementById('weight').value);
    const bmi = w / (h * h);
    el.bmiResult.textContent = `BMI: ${bmi.toFixed(1)} (${bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese'})`;
    postAnalytics('/api/analytics/event', { eventType: 'bmi_calc', metadata: { bmi: bmi.toFixed(1) } });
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

    postAnalytics('/api/analytics/event', { eventType: 'calorie_calc', metadata: { calories } });
  });

  document.getElementById('startPlanBtn').addEventListener('click', () => {
    document.getElementById('planForm').scrollIntoView({ behavior: 'smooth' });
  });
}

async function init() {
  setTheme();
  updateCounters();
  wireEvents();
  switchTabs();
  drawProgressChart();

  await postAnalytics('/api/analytics/visit', {
    browser: detectBrowser(),
    deviceType: detectDeviceType(),
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    referrer: document.referrer || 'direct',
    userAgent: navigator.userAgent
  });

  loadSummary();
}

init();
