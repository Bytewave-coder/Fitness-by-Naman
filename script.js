const state = {
  water: Number(localStorage.getItem('water')) || 0,
  streak: Number(localStorage.getItem('streak')) || 0,
  theme: localStorage.getItem('theme') || 'dark'
};

const meals = {
  'Fat Loss': [
    { title: 'Breakfast', body: 'Oats + berries + whey protein + almonds' },
    { title: 'Lunch', body: 'Grilled chicken + quinoa + mixed greens' },
    { title: 'Dinner', body: 'Salmon + steamed vegetables + avocado salad' }
  ],
  'Muscle Gain': [
    { title: 'Breakfast', body: 'Egg omelette + whole-grain toast + banana' },
    { title: 'Lunch', body: 'Rice + lean beef + sweet potato + yogurt' },
    { title: 'Dinner', body: 'Pasta + chicken breast + olive oil salad' }
  ],
  'Athletic Performance': [
    { title: 'Breakfast', body: 'Greek yogurt + granola + fruit + seeds' },
    { title: 'Lunch', body: 'Brown rice + fish + vegetable bowl' },
    { title: 'Dinner', body: 'Lentils + paneer/tofu + whole-grain wrap' }
  ]
};

const advice = [
  'Eat protein in every meal',
  'Hydrate every 2-3 hours',
  'Pre-workout meal: carb + protein',
  'Sleep 7-9 hours for recovery',
  'Keep 80% clean whole foods'
];

const el = {
  waterCounter: document.getElementById('waterCounter'),
  streakCounter: document.getElementById('streakCounter'),
  calorieGoal: document.getElementById('calorieGoal'),
  drinkBtn: document.getElementById('drinkBtn'),
  resetWaterBtn: document.getElementById('resetWaterBtn'),
  themeToggle: document.getElementById('themeToggle'),
  bmiForm: document.getElementById('bmiForm'),
  bmiResult: document.getElementById('bmiResult'),
  calorieForm: document.getElementById('calorieForm'),
  calorieResult: document.getElementById('calorieResult'),
  planForm: document.getElementById('planForm'),
  planOutput: document.getElementById('planOutput'),
  startPlanBtn: document.getElementById('startPlanBtn'),
  adviceChips: document.getElementById('adviceChips'),
  mealGrid: document.getElementById('mealGrid'),
  installBtn: document.getElementById('installBtn'),
  coachMessage: document.getElementById('coachMessage')
};

let deferredPrompt;

function setTheme() {
  document.body.classList.toggle('light', state.theme === 'light');
}

function updateCounters() {
  el.waterCounter.textContent = `${state.water}/8`;
  el.streakCounter.textContent = `${state.streak}`;
}

function trackEvent(name) {
  const key = `evt_${name}`;
  const count = Number(localStorage.getItem(key) || 0) + 1;
  localStorage.setItem(key, String(count));
}

function drawProgressChart() {
  const canvas = document.getElementById('progressChart');
  const ctx = canvas.getContext('2d');
  const values = [42, 55, 53, 61, 67, 74, 83];

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const gradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
  gradient.addColorStop(0, '#5ab6ff');
  gradient.addColorStop(1, '#8163ff');

  ctx.strokeStyle = 'rgba(255,255,255,.15)';
  for (let y = 40; y <= 220; y += 45) {
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(canvas.width - 24, y);
    ctx.stroke();
  }

  ctx.strokeStyle = gradient;
  ctx.lineWidth = 4;
  ctx.beginPath();

  values.forEach((v, i) => {
    const x = 30 + i * 65;
    const y = 230 - v * 2.1;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.stroke();

  values.forEach((v, i) => {
    const x = 30 + i * 65;
    const y = 230 - v * 2.1;
    ctx.beginPath();
    ctx.fillStyle = '#9fd1ff';
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function populateAdvice() {
  el.adviceChips.innerHTML = advice.map((item) => `<span>${item}</span>`).join('');
}

function renderMeals(goal = 'Fat Loss') {
  const plan = meals[goal] || meals['Fat Loss'];
  el.mealGrid.innerHTML = plan.map((meal) => `
    <div class="meal">
      <h4>${meal.title}</h4>
      <p>${meal.body}</p>
    </div>
  `).join('');
}

function switchTabs() {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach((t) => t.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`${tab.dataset.tab}Form`).classList.add('active');
      trackEvent(`tab_${tab.dataset.tab}`);
    });
  });
}

function revealOnScroll() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add('show');
    });
  }, { threshold: 0.15 });

  document.querySelectorAll('.reveal').forEach((item) => observer.observe(item));
}

function wirePwaInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    el.installBtn.style.display = 'inline-flex';
  });

  el.installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    el.installBtn.style.display = 'none';
  });

  window.addEventListener('appinstalled', () => {
    el.installBtn.style.display = 'none';
  });
}

function wireEvents() {
  el.themeToggle.addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('theme', state.theme);
    setTheme();
    trackEvent('theme_toggle');
  });

  el.drinkBtn.addEventListener('click', () => {
    state.water = Math.min(8, state.water + 1);
    localStorage.setItem('water', String(state.water));
    updateCounters();
    trackEvent('water_plus');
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
      trackEvent('habit_toggle');
    });
  });

  el.planForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const goal = document.getElementById('goal').value;
    const days = Number(document.getElementById('days').value);
    const level = document.getElementById('level').value;

    const split = goal === 'Muscle Gain'
      ? ['Push Strength', 'Pull Hypertrophy', 'Leg Power', 'Core + Mobility', 'Conditioning']
      : goal === 'Fat Loss'
        ? ['HIIT + Core', 'Upper Body Circuit', 'Lower Body Circuit', 'Steady Cardio', 'Mobility Burn']
        : ['Speed Drills', 'Power Lifts', 'Plyometrics', 'Recovery Conditioning', 'Sport Simulation'];

    el.planOutput.innerHTML = '';
    split.slice(0, days).forEach((day, idx) => {
      const li = document.createElement('li');
      li.textContent = `Day ${idx + 1} (${level}): ${day}`;
      el.planOutput.appendChild(li);
    });

    renderMeals(goal);
    el.coachMessage.textContent = `Coach Tip: For ${goal}, track weekly weight, sleep quality, and progressive overload.`;
    trackEvent('plan_generated');
  });

  el.bmiForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const h = Number(document.getElementById('height').value) / 100;
    const w = Number(document.getElementById('weight').value);
    const bmi = w / (h * h);

    const label = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
    el.bmiResult.textContent = `BMI: ${bmi.toFixed(1)} (${label})`;
    trackEvent('bmi_calc');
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
    el.calorieGoal.textContent = calories;
    el.calorieResult.textContent = `Maintenance calories: ~${calories} kcal/day`;
    trackEvent('calorie_calc');
  });

  el.startPlanBtn.addEventListener('click', () => {
    document.getElementById('planner').scrollIntoView({ behavior: 'smooth' });
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function init() {
  setTheme();
  updateCounters();
  populateAdvice();
  renderMeals();
  drawProgressChart();
  switchTabs();
  revealOnScroll();
  wirePwaInstall();
  wireEvents();
  registerServiceWorker();
}

init();
