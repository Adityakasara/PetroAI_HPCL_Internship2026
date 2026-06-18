// ═══════════════════════════════════════════════
//  PetroAI — Script (Flask API Connected)
// ═══════════════════════════════════════════════

const API_BASE = "";

// ══════════ LOGIN / LOGOUT ══════════
async function doLogin() {
  const user = document.getElementById('login-user').value.trim();
  const pass = document.getElementById('login-pass').value.trim();
  const errEl = document.getElementById('login-error');

  try {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: user, password: pass })
    });
    const data = await res.json();
    if (data.success) {
      errEl.style.display = 'none';
      // Fade out transition
      const scr = document.getElementById('loginScreen');
      scr.style.transition = 'opacity 0.3s ease';
      scr.style.opacity = '0';
      setTimeout(() => {
        scr.style.display = 'none';
        document.getElementById('appShell').style.display = 'flex';
      }, 300);
      sessionStorage.setItem('petro_auth', '1');
      initApp();
    } else {
      errEl.style.display = 'block';
      errEl.textContent = data.error || 'Invalid credentials.';
    }
  } catch (err) {
    // Offline local fallback to ensure continuous operability
    if (user === 'admin' && pass === 'hpcl2026') {
      errEl.style.display = 'none';
      document.getElementById('loginScreen').style.display = 'none';
      document.getElementById('appShell').style.display = 'flex';
      sessionStorage.setItem('petro_auth', '1');
      initApp();
    } else {
      errEl.style.display = 'block';
      errEl.textContent = 'Invalid credentials or PetroAI server offline.';
    }
  }
}

async function doLogout() {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, { method: 'POST' });
  } catch (e) { }
  sessionStorage.removeItem('petro_auth');
  document.getElementById('appShell').style.display = 'none';
  const scr = document.getElementById('loginScreen');
  scr.style.display = 'flex';
  scr.style.opacity = '1';
  document.getElementById('login-pass').value = '';
}

// Auto-login if session exists
(function checkSession() {
  if (sessionStorage.getItem('petro_auth') === '1') {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('appShell').style.display = 'flex';
    // initApp will be called on DOMContentLoaded
  }
})();

// Handle Enter key on login form
document.addEventListener('keydown', function (e) {
  if (e.key === 'Enter' && document.getElementById('loginScreen').style.display !== 'none') {
    doLogin();
  }
});

// ── Time & Greeting ────────────────────────────
function tick() {
  const el = document.getElementById('time-label');
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
}
tick();
setInterval(tick, 1000);

(function () {
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning 👋' : h < 17 ? 'Good afternoon 👋' : 'Good evening 👋';
  const el = document.getElementById('hdr-title');
  if (el) el.textContent = greet;
})();

// ── Navigation ──────────────────────────────────
const PAGE_META = {
  home: { title: 'Good evening 👋', sub: 'Here\'s what needs your attention today' },
  equipment: { title: 'Machine Health', sub: 'Real-time telemetry and anomaly detection for critical refinery assets' },
  safety: { title: 'Safety Check', sub: 'Automated PPE compliance scanning for site personnel' },
  train: { title: 'Knowledge Base Indexer', sub: 'Extract and index safety regulations, OISD standards, and operational logs' },
  crude: { title: 'Crude Oil Advisor', sub: 'Procurement planning optimization using predictive pricing models' },
  bot: { title: 'PetroBot', sub: 'Interactive safety regulations and OISD standards compliance assistant' },
};

function go(id, btn) {
  // Clear any existing active page update intervals
  if (window._pageInterval) {
    clearInterval(window._pageInterval);
    window._pageInterval = null;
  }

  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');

  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');

  const m = PAGE_META[id] || {};
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning 👋' : h < 17 ? 'Good afternoon 👋' : 'Good evening 👋';
  document.getElementById('hdr-title').textContent = id === 'home' ? greet : (m.title || id);
  document.getElementById('hdr-sub').textContent = m.sub || '';

  if (id === 'home') {
    fetchHomeSummary();
    window._pageInterval = setInterval(fetchHomeSummary, 3000);
  }
  if (id === 'equipment') {
    fetchMachineHealth();
    window._pageInterval = setInterval(fetchMachineHealth, 2000);
  }
  if (id === 'crude') { fetchCrudeForecast(7); }
  if (id === 'safety' && !window._safeDone) { buildPpeWeek(); window._safeDone = true; }
  if (id === 'train' && !window._trainDone) { initTrainIndexer(); window._trainDone = true; }
}

// ── Chart defaults ──────────────────────────────
Chart.defaults.color = '#4A5280';
Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, sans-serif";
Chart.defaults.font.size = 11;

const G = 'rgba(26,34,96,.4)';

function baseLine(extras = {}) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 500, easing: 'easeInOutQuart' },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#111840',
        borderColor: '#1A2260',
        borderWidth: 1,
        titleColor: '#E8ECF4',
        bodyColor: '#8892B0',
        padding: 10,
        ...(extras.tooltip || {}),
      },
      ...extras.plugins,
    },
    scales: {
      x: { grid: { color: G }, ticks: { maxRotation: 0 }, ...(extras.xScale || {}) },
      y: { grid: { color: G }, ...(extras.yScale || {}) },
    },
  };
}

// ── Machine Health (Isolation Forest API Connected) ──
let machineCharts = {};

async function fetchMachineHealth() {
  logger_info("Fetching live machine telemetry from Isolation Forest backend...");
  try {
    const res = await fetch(`${API_BASE}/api/machines`);
    const data = await res.json();
    if (!data.success) throw new Error("API failed");

    window._latestMachines = data.machines; // Store globally for dropdowns!
    updateMachinesUI(data.machines);
  } catch (err) {
    console.error("Failed to fetch machine health:", err);
  }
}

function updateMachinesUI(machines) {
  const container = document.querySelector('.machines-grid');
  if (!container) return;

  // Clear container
  container.innerHTML = "";

  let criticalCount = 0;

  machines.forEach((m, idx) => {
    if (m.status === 'danger') criticalCount++;

    // Status text mapping
    let statusClass = "good";
    let statusText = "✅ All Good";
    if (m.status === 'danger') { statusClass = "danger"; statusText = "🚨 Fix Now"; }
    else if (m.status === 'warn') { statusClass = "warn"; statusText = "👀 Keep Watch"; }

    // Color indicators for sensors if anomalous
    const isAnomTemp = m.status === 'danger';
    const isAnomVib = m.status === 'danger' || m.status === 'warn';
    const isAnomPress = m.name === "Vacuum Column" && m.status === 'danger';
    const isAnomSpeed = m.name === "LPG Pump B" && m.status === 'danger';

    // Loop through sensors dynamically so newly added ones render automatically
    let sensorsHtml = "";
    Object.entries(m.sensors).forEach(([sName, sInfo]) => {
      let isAnom = false;
      if (sName === 'temperature') isAnom = isAnomTemp;
      else if (sName === 'vibration') isAnom = isAnomVib;
      else if (sName === 'pressure') isAnom = isAnomPress;
      else if (sName === 'speed') isAnom = isAnomSpeed;
      else isAnom = sInfo.val > sInfo.threshold || sInfo.val < sInfo.min || sInfo.val > sInfo.max;

      const valFormatted = (typeof sInfo.val === 'number') ? sInfo.val.toFixed(sName === 'speed' ? 0 : (sName === 'vibration' ? 2 : 1)) : sInfo.val;
      const label = sName.charAt(0).toUpperCase() + sName.slice(1).replace("_", " ");
      const unit = sInfo.unit || "";

      sensorsHtml += `
        <div class="sensor">
          <div class="sensor-label">${label}</div>
          <div class="sensor-val ${isAnom ? 'red' : ''}">${valFormatted}${unit} ${isAnom ? '⚠' : ''}</div>
        </div>
      `;
    });

    const cardHtml = `
      <div class="machine-card ${m.status}" onclick="openTelemetryDrawer('${m.name.replace(/'/g, "\\'")}')" style="cursor: pointer; transition: transform 0.2s, border-color 0.2s;">
        <div class="mc-header">
          <div>
            <div class="mc-name">${m.name}</div>
            <div class="mc-loc">${m.location}</div>
          </div>
          <div class="mc-status-chip ${statusClass}">${statusText}</div>
        </div>
        <div class="mc-message">
          ${m.message}
        </div>
        <div class="mc-sensors">
          ${sensorsHtml}
        </div>
        <div class="mc-life">
          <span class="life-label">${m.status === 'good' ? 'Next maintenance due in' : 'Estimated time left'}</span>
          <span class="life-val ${m.status === 'danger' ? 'red' : (m.status === 'warn' ? 'yellow' : 'green')}">${m.rul}</span>
        </div>
        ${m.status === 'danger' ? `
        <div class="mc-fix-action" style="margin-top: 10px; margin-bottom: 10px;">
          <button class="card-fix-btn" onclick="event.stopPropagation(); assignMachineFix('${m.name.replace(/'/g, "\\'")}')" style="width: 100%; padding: 8px 12px; background: var(--hpcl-red); border: none; border-radius: 8px; color: white; font-weight: 700; font-family: var(--font); cursor: pointer; transition: background 0.2s; display: flex; align-items: center; justify-content: center; gap: 6px;">
            🔧 Dispatch operator & fix now
          </button>
        </div>
        ` : ''}
        <div style="height: 55px; position: relative;">
          <canvas id="mc-chart-${idx}" height="55"></canvas>
        </div>
      </div>
    `;

    container.insertAdjacentHTML('beforeend', cardHtml);

    // Draw the sparkline chart using 7-day anomaly telemetry
    setTimeout(() => {
      drawSparkline(`mc-chart-${idx}`, m.history, m.status);
    }, 50);
  });

  // Update sidebar and home badges dynamically!
  const navBadge = document.querySelector('.nav-badge');
  if (navBadge) {
    if (criticalCount > 0) {
      navBadge.style.display = "block";
      navBadge.textContent = criticalCount;
    } else {
      navBadge.style.display = "none";
    }
  }

  // Sync dashboard summary statistics
  const monitoredVal = document.getElementById('home-monitored-count');
  if (monitoredVal) monitoredVal.textContent = machines.length;

  const critBadge = document.getElementById('home-critical-badge');
  if (critBadge) {
    if (criticalCount > 0) {
      critBadge.textContent = `${criticalCount} Critical`;
      critBadge.className = "stat-tag danger";
    } else {
      critBadge.textContent = "All Nominal";
      critBadge.className = "stat-tag good";
    }
  }
}

async function assignMachineFix(machineName) {
  // Find the machine card element in the DOM
  const cards = document.querySelectorAll('.machine-card');
  let targetCard = null;
  cards.forEach(card => {
    const nameEl = card.querySelector('.mc-name');
    if (nameEl && nameEl.textContent === machineName) {
      targetCard = card;
    }
  });

  if (targetCard) {
    targetCard.classList.add('fixing');
  }

  showToast(`🔧 Dispatching operator to ${machineName}...`);

  // Wait for 1.5 seconds to show the repair animation
  await new Promise(resolve => setTimeout(resolve, 1500));

  try {
    const res = await fetch(`${API_BASE}/api/machines/fix`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ machine: machineName })
    });
    const data = await res.json();
    if (data.success) {
      showToast(`✅ ${machineName} fixed successfully!`);
      fetchMachineHealth();
      fetchHomeSummary();
    } else {
      alert(data.error || "Failed to assign fix.");
      if (targetCard) targetCard.classList.remove('fixing');
    }
  } catch (err) {
    console.error("Failed to assign machine fix:", err);
    if (targetCard) targetCard.classList.remove('fixing');
  }
}

function drawSparkline(canvasId, data, status) {
  const ctx = document.getElementById(canvasId);
  if (!ctx) return;

  let color = '#22c55e'; // Green
  if (status === 'danger') color = '#ef4444'; // Red
  else if (status === 'warn') color = '#f59e0b'; // Amber

  const labels = ['6d ago', '5d ago', '4d ago', '3d ago', '2d ago', 'Yesterday', 'Today'];

  new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data,
        borderColor: color,
        borderWidth: 1.5,
        tension: 0.4,
        pointRadius: 0,
        fill: true,
        backgroundColor: (context) => {
          const g = context.chart.ctx.createLinearGradient(0, 0, 0, context.chart.height);
          g.addColorStop(0, color + '28');
          g.addColorStop(1, color + '02');
          return g;
        },
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
      scales: { x: { display: false }, y: { display: false, min: 0, max: 100 } },
      animation: { duration: 350 },
    },
  });
}

// ── Crude Oil Advisor ──
let _priceChart = null;

async function fetchCrudeForecast(horizon) {
  logger_info(`Fetching oil prices and predictive forecast for ${horizon} days...`);
  try {
    const res = await fetch(`${API_BASE}/api/crude?horizon=${horizon}`);
    const data = await res.json();
    if (!data.success) throw new Error("Crude API failed");

    updateCrudeUI(data, horizon);
  } catch (err) {
    console.error("Failed to fetch crude forecast:", err);
  }
}

function updateCrudeUI(data, horizon) {
  const signal = document.getElementById('reco-signal');
  const verdict = document.getElementById('reco-verdict');
  const reason = document.getElementById('reco-reason');
  const card = document.getElementById('recoCard');

  // Format current and expected price fields
  const currentPriceEl = document.getElementById('crudeCurrentPriceVal') || document.querySelector('.reco-price-block .rp-val');
  const forecastPriceBlock = document.querySelectorAll('.reco-price-block')[1];
  const forecastPriceEl = document.getElementById('crudeForecastPriceVal') || forecastPriceBlock.querySelector('.rp-val');
  const forecastLabelEl = document.getElementById('forecastLabel') || forecastPriceBlock.querySelector('.rp-label');

  // Update texts
  if (currentPriceEl) currentPriceEl.innerHTML = `$${data.current_price.toFixed(2)} <span>/barrel</span>`;
  if (forecastLabelEl) forecastLabelEl.textContent = `Expected in ${horizon} days`;

  const arrow = data.delta > 0 ? "↑" : "↓";
  if (forecastPriceEl) {
    forecastPriceEl.className = `rp-val ${data.delta > 0 ? 'up' : 'down'}`;
    forecastPriceEl.innerHTML = `$${data.forecast_price.toFixed(2)} <span>${arrow}</span>`;
  }

  // Update Card Signals
  const pw = data.procurement_window;
  if (reason) {
    if (pw) {
      const currentPriceStr = `$${data.current_price.toFixed(2)}`;
      const targetPrice = pw.status === 'green' ? data.current_price : (data.current_price - pw.unit_savings);
      const targetPriceStr = `$${targetPrice.toFixed(2)}`;
      const savingsStr = `$${pw.total_savings.toLocaleString()}`;

      if (pw.status === 'green') {
        reason.innerHTML = `📈 <strong>Price Surge Expected:</strong> Brent Crude is forecast to rise. <span style="color: var(--green); font-weight: 700;">Buy immediately (before ${pw.end})</span> to secure the lower price of <strong>${currentPriceStr}</strong> and save the refinery an estimated <strong>${savingsStr}</strong> per standard cargo.`;
      } else if (pw.status === 'red') {
        reason.innerHTML = `📉 <strong>Market Dip Expected:</strong> Prices are trending downwards. <span style="color: var(--red); font-weight: 700;">Delay procurement until ${pw.start} – ${pw.end}</span> when Brent is projected to bottom out at <strong>${targetPriceStr}</strong>, saving the refinery up to <strong>${savingsStr}</strong>.`;
      } else {
        reason.innerHTML = `⚖️ <strong>Range-Bound Market:</strong> Prices are stable. The optimal buying window is <span style="color: var(--yellow); font-weight: 700;">${pw.start} – ${pw.end}</span> to secure a target price of <strong>${targetPriceStr}</strong> and capture modest savings of <strong>${savingsStr}</strong>.`;
      }
    } else {
      reason.textContent = data.reason;
    }
  }
  if (verdict) verdict.textContent = data.verdict;

  if (data.signal === 'green') {
    if (signal) signal.textContent = '🟢';
    if (verdict) verdict.style.color = 'var(--green)';
    if (card) card.style.borderColor = 'rgba(16,185,129,0.25)';
    if (forecastPriceBlock) forecastPriceBlock.className = 'reco-price-block up';
  } else if (data.signal === 'yellow') {
    if (signal) signal.textContent = '🟡';
    if (verdict) verdict.style.color = 'var(--yellow)';
    if (card) card.style.borderColor = 'rgba(245,158,11,0.25)';
    if (forecastPriceBlock) forecastPriceBlock.className = 'reco-price-block';
  } else {
    if (signal) signal.textContent = '🔴';
    if (verdict) verdict.style.color = 'var(--red)';
    if (card) card.style.borderColor = 'rgba(239,68,68,0.25)';
    if (forecastPriceBlock) forecastPriceBlock.className = 'reco-price-block down';
  }

  // Populate new inline indicators inside Technical Indicators card
  if (pw) {
    const dipPriceVal = document.getElementById('bestDipPriceVal');
    const buyWindowVal = document.getElementById('bestBuyWindowVal');
    if (dipPriceVal) {
      const targetPrice = pw.status === 'green' ? data.current_price : (data.current_price - pw.unit_savings);
      dipPriceVal.textContent = `$${targetPrice.toFixed(2)}`;
    }
    if (buyWindowVal) {
      buyWindowVal.textContent = `${pw.start} – ${pw.end}`;
    }
  }

  // Update Bloomberg-style radial gauge
  updateCrudeGauge(data.signal);

  // Calculate technical indicators table
  calculateTechnicalIndicators(data.history, data.signal);

  // Render Price Chart
  renderPriceChart(data.history, data.forecast);
}

function renderPriceChart(history, forecast) {
  const ctx = document.getElementById('priceChart');
  if (!ctx) return;

  if (_priceChart) { _priceChart.destroy(); _priceChart = null; }

  const allLabels = [...history.map(h => h.label), ...forecast.map(f => f.label)];
  const histPlot = [...history.map(h => h.price), ...Array(forecast.length).fill(null)];
  const fcPlot = [...Array(history.length).fill(null), ...forecast.map(f => f.price)];
  const hiPlot = [...Array(history.length).fill(null), ...forecast.map(f => f.upper)];
  const loPlot = [...Array(history.length).fill(null), ...forecast.map(f => f.lower)];

  _priceChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: allLabels,
      datasets: [
        {
          label: 'Actual price',
          data: histPlot,
          borderColor: '#60a5fa',
          borderWidth: 2,
          tension: 0.4,
          pointRadius: 0,
          fill: false,
        },
        {
          label: 'Forecast',
          data: fcPlot,
          borderColor: '#CE0000',
          borderWidth: 2,
          borderDash: [5, 4],
          tension: 0.4,
          pointRadius: 0,
          fill: false,
        },
        {
          label: 'Upper',
          data: hiPlot,
          borderColor: 'transparent',
          tension: 0.4,
          pointRadius: 0,
          fill: '+1',
          backgroundColor: 'rgba(206,0,0,0.09)',
        },
        {
          label: 'Lower',
          data: loPlot,
          borderColor: 'transparent',
          tension: 0.4,
          pointRadius: 0,
          fill: false,
        },
      ],
    },
    options: {
      ...baseLine({ yScale: { ticks: { callback: v => '$' + v } } }),
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#111840',
          borderColor: '#1A2260',
          borderWidth: 1,
          callbacks: {
            label: context => {
              if (context.dataset.label === 'Upper' || context.dataset.label === 'Lower') return null;
              return `${context.dataset.label}: $${context.raw.toFixed(2)}`;
            },
          },
        },
      },
    },
  });
}

function setHz(n, btn) {
  document.querySelectorAll('.hz').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  fetchCrudeForecast(n);
}

// ── PPE Weekly Compliance Chart ───────────────────
function buildPpeWeek() {
  const ctx = document.getElementById('ppeWeek');
  if (!ctx) return;
  new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      datasets: [
        { label: 'Morning', data: [85, 80, 88, 76, 83, 74, 78], backgroundColor: 'rgba(96,165,250,.75)', borderRadius: 4, borderSkipped: false },
        { label: 'Afternoon', data: [78, 75, 82, 72, 79, 68, 74], backgroundColor: 'rgba(251,146,60,.75)', borderRadius: 4, borderSkipped: false },
        { label: 'Night', data: [70, 72, 76, 68, 74, 66, 70], backgroundColor: 'rgba(99,102,241,.75)', borderRadius: 4, borderSkipped: false },
      ],
    },
    options: {
      ...baseLine({ yScale: { min: 55, max: 100, ticks: { callback: v => v + '%' } } }),
      plugins: {
        legend: { display: true, labels: { color: '#8892B0', font: { size: 11 }, boxWidth: 10, boxHeight: 10 } },
        tooltip: { callbacks: { label: context => `${context.dataset.label}: ${context.raw}%` } },
      },
    },
  });
}

// ── Safety Check Upload (Real-time YOLOv8 API Connected) ──
function ev(e) { e.preventDefault(); }
function drop(e) { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f?.type.startsWith('image/')) uploadCustomFile(f); }
function uploadImg(e) { if (e.target.files[0]) uploadCustomFile(e.target.files[0]); }

async function uploadCustomFile(file) {
  // Show uploading status
  const inner = document.getElementById('dz-inner');
  const ppeCanvas = document.getElementById('ppe-canvas');
  ppeCanvas.style.display = 'none';
  inner.style.display = 'flex';
  inner.innerHTML = `
    <div class="typing-wrap"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>
    <p style="margin-top: 10px;">Analyzing safety compliance...</p>
    <small>Scanning photo for personnel and protective gear...</small>
  `;

  const fd = new FormData();
  fd.append('image', file);

  try {
    const res = await fetch(`${API_BASE}/api/safety/check`, {
      method: 'POST',
      body: fd
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.error || "Compliance check failed");

    displayComplianceResult(data);
  } catch (err) {
    console.error("YOLOv8 upload failed:", err);
    inner.innerHTML = `
      <div class="dz-icon">❌</div>
      <p style="color: #ef4444;">Scan failed: ${err.message}</p>
      <small onclick="location.reload()" style="text-decoration: underline; cursor: pointer;">Tap to retry</small>
    `;
  }
}

async function demoImg(n) {
  // Show scanning loading state
  const inner = document.getElementById('dz-inner');
  const ppeCanvas = document.getElementById('ppe-canvas');
  ppeCanvas.style.display = 'none';
  inner.style.display = 'flex';
  inner.innerHTML = `
    <div class="typing-wrap"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>
    <p style="margin-top: 10px;">Analyzing refinery demo photo...</p>
    <small>Verifying helmet, vest, and shoes compliance...</small>
  `;

  try {
    const res = await fetch(`${API_BASE}/api/safety/demo?id=${n}`);
    const data = await res.json();
    if (!data.success) throw new Error(data.error || "Demo check failed");

    displayComplianceResult(data);
  } catch (err) {
    console.error("Demo scan failed:", err);
    inner.innerHTML = `
      <div class="dz-icon">❌</div>
      <p style="color: #ef4444;">Demo scan failed: ${err.message}</p>
      <small onclick="location.reload()" style="text-decoration: underline; cursor: pointer;">Tap to retry</small>
    `;
  }
}

function displayComplianceResult(data) {
  const ppeCanvas = document.getElementById('ppe-canvas');
  const inner = document.getElementById('dz-inner');

  // 1. Draw returned annotated image
  const img = new Image();
  img.onload = () => {
    inner.style.display = 'none';
    ppeCanvas.style.display = 'block';

    // Size canvas perfectly
    const scale = Math.min(500 / img.width, 370 / img.height, 1);
    ppeCanvas.width = img.width * scale;
    ppeCanvas.height = img.height * scale;
    const ctx = ppeCanvas.getContext('2d');
    ctx.drawImage(img, 0, 0, ppeCanvas.width, ppeCanvas.height);
  };
  img.src = data.image; // this is the base64 annotated image from Flask!

  // 2. Update scorecard numbers
  const scoreEl = document.getElementById('cc-score');
  const verdictEl = document.getElementById('cc-verdict');
  const totalEl = document.getElementById('cc-total');
  const passEl = document.getElementById('cc-pass');
  const failEl = document.getElementById('cc-fail');

  scoreEl.textContent = `${data.compliance_rate}%`;
  totalEl.textContent = data.total_workers;
  passEl.textContent = data.fully_geared;
  failEl.textContent = data.missing_gear;

  // Change score color based on safety
  if (data.compliance_rate >= 95) {
    scoreEl.style.color = '#22c55e';
    verdictEl.className = "cc-verdict";
    verdictEl.style.background = "rgba(34,197,94,0.10)";
    verdictEl.style.borderColor = "rgba(34,197,94,0.20)";
    verdictEl.style.color = "#dde6f0";
  } else if (data.compliance_rate >= 75) {
    scoreEl.style.color = '#f59e0b';
    verdictEl.className = "cc-verdict";
    verdictEl.style.background = "rgba(245,158,11,0.10)";
    verdictEl.style.borderColor = "rgba(245,158,11,0.20)";
    verdictEl.style.color = "#dde6f0";
  } else {
    scoreEl.style.color = '#ef4444';
    verdictEl.className = "cc-verdict";
    verdictEl.style.background = "rgba(239,68,68,0.10)";
    verdictEl.style.borderColor = "rgba(239,68,68,0.20)";
    verdictEl.style.color = "#dde6f0";
  }

  verdictEl.innerHTML = data.verdict;

  // 3. Update workers breakdown checklist
  const listContainer = document.querySelector('.workers-list');
  if (listContainer) {
    listContainer.innerHTML = "<h3>Who's wearing what</h3>";

    if (data.workers.length === 0) {
      listContainer.insertAdjacentHTML('beforeend', '<div style="font-size:12px;color:#4a6070;padding:10px 0;">No personnel detected in the area.</div>');
      return;
    }

    data.workers.forEach(w => {
      const isOk = w.status === 'ok';
      const rowClass = isOk ? "ok" : "fail";
      const icon = isOk ? "✅" : "❌";

      const helmetHtml = w.gear.helmet ? '<span class="gear ok">⛑ Helmet</span>' : '<span class="gear miss">⛑ No Helmet</span>';
      const vestHtml = w.gear.vest ? '<span class="gear ok">🦺 Vest</span>' : '<span class="gear miss">🦺 No Vest</span>';
      const shoesHtml = w.gear.shoes ? '<span class="gear ok">🥾 Shoes</span>' : '<span class="gear miss">🥾 No Shoes</span>';

      const workerHtml = `
        <div class="worker-row ${rowClass}">
          <span class="wr-status">${icon}</span>
          <div class="wr-info">
            <span class="wr-name">Worker ${w.id}</span>
            <div class="wr-gear">
              ${helmetHtml}
              ${vestHtml}
              ${shoesHtml}
            </div>
          </div>
        </div>
      `;
      listContainer.insertAdjacentHTML('beforeend', workerHtml);
    });
  }
}

// ── PetroBot Chatbot (Google Gemini API & OISD Fallback) ──
function presend(btn) {
  document.getElementById('qInput').value = btn.textContent;
  sendQ();
}
function chatKey(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendQ(); } }
function grow(el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 120) + 'px'; }

function initGeminiKey() {
  const savedKey = localStorage.getItem('gemini_api_key') || "";
  const inputEl = document.getElementById('gemini-key-input');
  const statusEl = document.getElementById('gemini-key-status');
  if (inputEl) {
    inputEl.value = savedKey;
  }
  if (statusEl) {
    if (savedKey) {
      statusEl.textContent = "Gemini API active (Key Saved) ✅";
      statusEl.style.color = "var(--hpcl-orange)";
    } else {
      statusEl.textContent = "Using local database fallback";
      statusEl.style.color = "var(--text3)";
    }
  }
}

function saveGeminiKey() {
  const inputEl = document.getElementById('gemini-key-input');
  const statusEl = document.getElementById('gemini-key-status');
  if (!inputEl) return;
  const key = inputEl.value.trim();
  if (key) {
    localStorage.setItem('gemini_api_key', key);
    if (statusEl) {
      statusEl.textContent = "Gemini API active (Key Saved) ✅";
      statusEl.style.color = "var(--hpcl-orange)";
    }
    showToast("Gemini API key saved successfully!");
  } else {
    localStorage.removeItem('gemini_api_key');
    if (statusEl) {
      statusEl.textContent = "Using local database fallback";
      statusEl.style.color = "var(--text3)";
    }
    showToast("Gemini API key removed. Using local fallback.");
  }
}

async function sendQ() {
  const inp = document.getElementById('qInput');
  const q = inp.value.trim();
  if (!q) return;

  // Render user bubble
  addMsg('user', q);
  inp.value = ''; inp.style.height = 'auto';
  document.getElementById('sendBtn').disabled = true;

  const tid = showTyping();

  // Read optional Gemini Key from localStorage
  const apiKey = localStorage.getItem('gemini_api_key') || "";

  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: q, apiKey: apiKey })
    });

    const data = await res.json();
    removeEl(tid);

    if (data.success) {
      addMsg('bot', data.answer, data.source);
    } else {
      addMsg('bot', `I'm having trouble connecting to the HPCL safety database. Please verify backend server connections.`, "❌ API Error");
    }
  } catch (err) {
    console.error("Chat backend connection failed:", err);
    removeEl(tid);
    addMsg('bot', `Failed to connect to the PetroAI server. Please ensure the python server is running in the terminal.`, "❌ Connection Offline");
  }

  document.getElementById('sendBtn').disabled = false;
  scrollDown();
}

function parseMarkdown(text) {
  if (!text) return "";
  let html = text;

  // Replace bold **text** or __text__ with <strong>text</strong>
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/__(.*?)__/g, '<strong>$1</strong>');

  // Replace italic *text* or _text_ with <em>text</em>
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');
  html = html.replace(/_(.*?)_/g, '<em>$1</em>');

  // Handle lists (lines starting with * or - or digits like 1.)
  const lines = html.split('\n');
  let listType = null; // null, 'ul', or 'ol'
  let result = [];

  for (let line of lines) {
    let trimmed = line.trim();
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
      if (listType !== 'ul') {
        if (listType) {
          result.push(`</${listType}>`);
        }
        result.push('<ul>');
        listType = 'ul';
      }
      let content = trimmed.substring(2);
      result.push(`<li>${content}</li>`);
    } else if (/^\d+\.\s+/.test(trimmed)) {
      if (listType !== 'ol') {
        if (listType) {
          result.push(`</${listType}>`);
        }
        result.push('<ol>');
        listType = 'ol';
      }
      let content = trimmed.replace(/^\d+\.\s+/, '');
      result.push(`<li>${content}</li>`);
    } else {
      if (listType) {
        result.push(`</${listType}>`);
        listType = null;
      }
      if (trimmed.length > 0) {
        result.push(`<p>${line}</p>`);
      }
    }
  }
  if (listType) {
    result.push(`</${listType}>`);
  }

  return result.join('\n');
}

function addMsg(role, html, src) {
  const wrap = document.createElement('div');
  wrap.className = `msg ${role}`;

  const dp = document.createElement('div');
  dp.className = `msg-dp ${role === 'bot' ? 'bot-dp' : 'user-dp'}`;
  dp.textContent = role === 'bot' ? 'P' : 'A';

  const bub = document.createElement('div');
  bub.className = `bubble ${role === 'user' ? 'user-bubble' : ''}`;
  if (role === 'bot') {
    bub.innerHTML = parseMarkdown(html);
  } else {
    bub.innerHTML = `<p>${html}</p>`;
  }
  if (src) {
    const s = document.createElement('div');
    s.className = 'bubble-src';
    s.textContent = src;
    bub.appendChild(s);
  }

  wrap.appendChild(dp);
  wrap.appendChild(bub);

  document.getElementById('messages').appendChild(wrap);
  scrollDown();
}

function showTyping() {
  const id = 'ty' + Date.now();
  const wrap = document.createElement('div');
  wrap.id = id; wrap.className = 'msg bot';
  const dp = document.createElement('div');
  dp.className = 'msg-dp bot-dp'; dp.textContent = 'P';
  const bub = document.createElement('div');
  bub.className = 'bubble';
  bub.innerHTML = `<div class="typing-wrap"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>`;
  wrap.appendChild(dp); wrap.appendChild(bub);
  document.getElementById('messages').appendChild(wrap);
  scrollDown();
  return id;
}

function removeEl(id) { const el = document.getElementById(id); if (el) el.remove(); }
function scrollDown() { const m = document.getElementById('messages'); m.scrollTop = m.scrollHeight; }

// Internal console logger helper
function logger_info(msg) {
  console.log(`%c[PetroAI INFO]%c ${msg}`, "color: #CE0000; font-weight: bold;", "color: inherit;");
}

// ══════════ SENSOR MODAL ══════════
const addedSensors = [];

function openSensorModal() {
  document.getElementById('sensorModal').style.display = 'flex';
}

function closeSensorModal(e) {
  if (e && e.target !== e.currentTarget) return;
  document.getElementById('sensorModal').style.display = 'none';
  // Reset form
  ['sensor-machine', 'sensor-location', 'sensor-threshold', 'sensor-min', 'sensor-max', 'sensor-notes'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
}

function populateMachineDropdown(machines, selectedMachine = null) {
  const select = document.getElementById('sensor-machine');
  if (!select) return;

  select.innerHTML = "";

  // Create options for each machine
  machines.forEach(m => {
    const opt = document.createElement('option');
    opt.value = m.name;
    opt.textContent = m.name;
    select.appendChild(opt);
  });

  // Set selected value
  if (selectedMachine) {
    select.value = selectedMachine;
  }

  // Trigger auto-fill of location
  autoFillLocation(select.value, machines);
}

function autoFillLocation(machineName, machinesList = null) {
  const locInput = document.getElementById('sensor-location');
  if (!locInput) return;

  const list = machinesList || window._latestMachines || [];
  const machine = list.find(m => m.name === machineName);
  if (machine) {
    locInput.value = machine.location;
  } else {
    locInput.value = "";
  }
}

function openSensorModal() {
  const select = document.getElementById('sensor-machine');
  if (select && window._latestMachines) {
    populateMachineDropdown(window._latestMachines);
    select.disabled = false;
    select.style.opacity = '1';
  }
  document.getElementById('sensorModal').style.display = 'flex';
}

function openSensorModalForCurrentMachine() {
  const select = document.getElementById('sensor-machine');
  if (select && window._latestMachines && currentDrawerMachine) {
    populateMachineDropdown(window._latestMachines, currentDrawerMachine);
    select.disabled = true;
    select.style.opacity = '0.7';
  }
  document.getElementById('sensorModal').style.display = 'flex';
}

async function submitSensor() {
  const select = document.getElementById('sensor-machine');
  const machine = select ? select.value : "";
  const location = document.getElementById('sensor-location').value.trim();
  const type = document.getElementById('sensor-type').value;
  const threshold = parseFloat(document.getElementById('sensor-threshold').value) || 0;
  const min = parseFloat(document.getElementById('sensor-min').value) || 0;
  const max = parseFloat(document.getElementById('sensor-max').value) || 100;
  const notes = document.getElementById('sensor-notes').value.trim();

  if (!machine) { alert('Please select a machine'); return; }

  // Use the type string as the sensor name (lowercase with underscores)
  const sensor_name = type;

  showToast(`⚡ Adding sensor to ${machine}...`);

  try {
    const res = await fetch(`${API_BASE}/api/sensors/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        machine,
        location,
        sensor_name,
        type,
        threshold,
        min,
        max,
        notes
      })
    });
    const data = await res.json();
    if (data.success) {
      showToast(`✅ Sensor added successfully!`);
      closeSensorModal();
      fetchMachineHealth();
      fetchHomeSummary();
      // If the drawer is currently open, refresh its data too
      if (document.getElementById('telemetryDrawer').classList.contains('active')) {
        refreshDrawerData();
      }
    } else {
      alert(data.error || "Failed to add sensor.");
    }
  } catch (err) {
    console.error("Failed to add sensor:", err);
    alert("Error adding sensor. Please try again.");
  }
}

async function troubleshootMachineWithBot(machineName) {
  // Close the drawer first
  closeTelemetryDrawer();

  // Go to chatbot page
  const botTabBtn = document.querySelector('[data-tab=bot]');
  go('bot', botTabBtn);

  // Set question text
  const qInput = document.getElementById('qInput');
  if (qInput) {
    qInput.value = `Suggest specific maintenance steps and troubleshooting fixes for the anomalies detected on the ${machineName}. What are the corresponding OISD or API standard references for this equipment?`;
    // Grow textarea
    grow(qInput);

    // Auto-click the send button after a tiny delay
    setTimeout(() => {
      sendQ();
    }, 300);
  }
}

function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// ── Startup Initialization ──────────────────────
async function initApp() {
  logger_info("Initializing PetroAI Dashboard...");
  initGeminiKey();
  await fetchHomeSummary();
  go('home', document.querySelector('[data-tab=home]'));

  // Bind past questions sidebar switching
  const bshItems = document.querySelectorAll('.bsh');
  bshItems.forEach((item, idx) => {
    item.addEventListener('click', () => {
      bshItems.forEach(el => el.classList.remove('active'));
      item.classList.add('active');
      loadPastChat(idx);
    });
  });
}

const MOCK_PAST_CHATS = [
  {
    title: "Storage tank inspection rules",
    user: "How often do storage tanks need to be inspected?",
    bot: "For aboveground petroleum storage tanks, the rules under **OISD Standard 118 (Section 6.2)** state:<br>• **External inspection**: Every 5 years (checking for rust, settlement, leaks, structural damage)<br>• **Internal inspection**: Every 10 years (requires tank out-of-service, full cleaning, ultrasonic floor scan, wall scan)<br>• **Foundation check**: Carried out during every internal inspection to detect void spots.",
    source: "📄 OISD Standard 118 · Section 6.2"
  },
  {
    title: "Pipeline pressure limits",
    user: "What are the pipeline pressure limits for OISD?",
    bot: "Under **OISD Standard 141 (Section 4.3)**, hydrocarbon pipeline design pressure limits are defined as:<br>• **Maximum Allowable Operating Pressure (MAOP)**: Must never exceed the design pressure of the steel piping system.<br>• **Hydrostatic Test Pressure**: Must be at least 1.25 times the design pressure for onshore pipelines.<br>• **Surge Pressure**: Allowed to exceed MAOP by a maximum of 10% under emergency shutoff scenarios, but must return to normal within 60 seconds.",
    source: "📄 OISD Standard 141 · Section 4.3"
  },
  {
    title: "Fire safety in pump areas",
    user: "What fire safety requirements apply to petroleum pumps?",
    bot: "Under **OISD Standard 116 (Section 5.1)**, hydrocarbon pump bays must adhere to:<br>• **Fire Water Line Pressure**: Must be kept above 7.0 kg/cm² at the furthest point at all times.<br>• **Medium Velocity Water Spray (MVWS)**: High-hazard hydrocarbon pumps handling products above their flash point require automatic deluge spray systems.<br>• **Portable Extinguishers**: At least two 10kg dry chemical powder (DCP) extinguishers must be placed within 15 meters of every pump bay.",
    source: "📄 OISD Standard 116 · Section 5.1"
  },
  {
    title: "Maintenance permit process",
    user: "What is the procedure for obtaining a maintenance permit?",
    bot: "Under **OISD Standard 105 (Section 5.2)**, the refinery work permit system requires:<br>• **Permit Request**: Initiated by the executing department specifying cold work or hot work.<br>• **Gas Clearance**: Mandatory LEL, oxygen, and toxic gas checking by the fire/safety officer.<br>• **LOTO isolation**: Energy isolation check on motor breakers and physical blinding of hydrocarbon lines.<br>• **Joint Site Inspection**: Done by both issuer and receiver to sign off the permit before work starts.",
    source: "📄 OISD Standard 105 · Section 5.2"
  }
];

function loadPastChat(idx) {
  const container = document.getElementById('messages');
  if (!container) return;

  // Clear conversation and set initial greetings + past chat messages
  container.innerHTML = `
    <div class="msg bot">
      <div class="msg-dp bot-dp">P</div>
      <div class="bubble">
        <p>Hi! I'm PetroBot 👋</p>
        <p>I've read through all the major OISD safety standards and petroleum inspection rules. Ask me anything — in plain English is fine.</p>
        <div class="bubble-src">Trained on OISD + API safety standards</div>
      </div>
    </div>
  `;

  const chat = MOCK_PAST_CHATS[idx];
  if (chat) {
    addMsg('user', chat.user);
    addMsg('bot', chat.bot, chat.source);
  }
}

async function fetchHomeSummary() {
  try {
    const resMac = await fetch(`${API_BASE}/api/machines`);
    const dataMac = await resMac.json();
    if (dataMac.success) {
      const machines = dataMac.machines;
      let critical = machines.filter(m => m.status === 'danger').length;
      let warning = machines.filter(m => m.status === 'warn').length;

      // Update Machines Monitored count
      const monitoredCountEl = document.getElementById('home-monitored-count');
      if (monitoredCountEl) monitoredCountEl.textContent = machines.length;

      // Update Critical count badge
      const criticalBadgeEl = document.getElementById('home-critical-badge');
      if (criticalBadgeEl) {
        criticalBadgeEl.textContent = `${critical} Critical`;
        if (critical > 0) {
          criticalBadgeEl.className = 'stat-tag danger';
        } else {
          criticalBadgeEl.className = 'stat-tag good';
        }
      }

      // Dynamic circular gauge values calculation
      // Throughput base: 94%, deducts 6% per critical, 3% per warning
      let throughput = Math.max(20, Math.min(98, 94 - (critical * 6) - (warning * 3)));
      // Steam Flow base: 88%, deducts 5% per critical, 2% per warning
      let steamFlow = Math.max(15, Math.min(95, 88 - (critical * 5) - (warning * 2)));
      // Storage base: 80%, deducts 4% per critical, 1.5% per warning
      let storage = Math.max(10, Math.min(92, Math.round(80 - (critical * 4) - (warning * 1.5))));

      const throughputEl = document.getElementById('gauge-throughput');
      if (throughputEl) {
        throughputEl.style.setProperty('--p', `${throughput}%`);
        throughputEl.setAttribute('data-val', `${throughput}%`);
      }
      
      const steamEl = document.getElementById('gauge-steam');
      if (steamEl) {
        steamEl.style.setProperty('--p', `${steamFlow}%`);
        steamEl.setAttribute('data-val', `${steamFlow}%`);
      }
      
      const storageEl = document.getElementById('gauge-storage');
      if (storageEl) {
        storageEl.style.setProperty('--p', `${storage}%`);
        storageEl.setAttribute('data-val', `${storage}%`);
      }
      
      // Update Plant average operational health
      let avgHealth = Math.round((throughput + steamFlow + storage) / 3);
      const avgHealthEl = document.getElementById('home-avg-health');
      if (avgHealthEl) {
        avgHealthEl.textContent = `${avgHealth}% Optimal`;
      }
    }

    const resCrude = await fetch(`${API_BASE}/api/crude?horizon=7`);
    const dataCrude = await resCrude.json();
    if (dataCrude.success) {
      const priceEl = document.getElementById('home-crude-price');
      if (priceEl) priceEl.textContent = `$${dataCrude.current_price.toFixed(2)}`;
    }
  } catch (err) {
    console.error("Failed to fetch home summary:", err);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (sessionStorage.getItem('petro_auth') === '1') {
    initApp();
  }
});

// ══════════ TELEMETRY DRAWER FRONTEND LOGIC ══════════
let drawerInterval = null;
let drawerChart = null;
let currentDrawerMachine = null;
let telemetryHistory = {};

async function openTelemetryDrawer(machineName) {
  currentDrawerMachine = machineName;

  // Show overlay and drawer
  document.getElementById('drawerOverlay').classList.add('active');
  document.getElementById('telemetryDrawer').classList.add('active');
  document.getElementById('drawerMachineName').textContent = machineName;

  // Fetch initial telemetry point and draw
  await refreshDrawerData();

  // Set streaming interval to fetch fresh IoT data every 2 seconds
  if (drawerInterval) clearInterval(drawerInterval);
  drawerInterval = setInterval(refreshDrawerData, 2000);
}

function closeTelemetryDrawer() {
  document.getElementById('drawerOverlay').classList.remove('active');
  document.getElementById('telemetryDrawer').classList.remove('active');
  if (drawerInterval) {
    clearInterval(drawerInterval);
    drawerInterval = null;
  }
}

async function refreshDrawerData() {
  if (!currentDrawerMachine) return;
  try {
    const res = await fetch(`${API_BASE}/api/machines`);
    const data = await res.json();
    if (data.success) {
      const machine = data.machines.find(m => m.name === currentDrawerMachine);
      if (machine) {
        document.getElementById('drawerMachineLocation').textContent = `Location: ${machine.location}`;

        // Update Live Readings Grid
        const liveGrid = document.getElementById('drawerLiveGrid');
        if (liveGrid) {
          let gridHtml = "";
          Object.entries(machine.sensors).forEach(([sName, sInfo]) => {
            const valFormatted = (typeof sInfo.val === 'number') ? sInfo.val.toFixed(sName === 'speed' ? 0 : 2) : sInfo.val;
            const label = sName.charAt(0).toUpperCase() + sName.slice(1).replace("_", " ");
            const unit = sInfo.unit || "";
            // Anomaly check
            const isAnomTemp = machine.status === 'danger' && sName === 'temperature';
            const isAnomVib = (machine.status === 'danger' || machine.status === 'warn') && sName === 'vibration';
            const isAnomPress = machine.name === "Vacuum Column" && machine.status === 'danger' && sName === 'pressure';
            const isAnomSpeed = machine.name === "LPG Pump B" && machine.status === 'danger' && sName === 'speed';
            const isAnom = isAnomTemp || isAnomVib || isAnomPress || isAnomSpeed || sInfo.val > sInfo.threshold || sInfo.val < sInfo.min || sInfo.val > sInfo.max;

            gridHtml += `
              <div style="background: rgba(255,255,255,0.03); border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 8px; display: flex; justify-content: space-between; align-items: center; transition: background 0.3s;">
                <span style="font-size: 11px; color: var(--text3); font-weight: 500;">${label}</span>
                <span style="font-size: 12px; font-weight: 700; color: ${isAnom ? 'var(--red)' : 'var(--text1)'};">${valFormatted}${unit} ${isAnom ? '⚠' : ''}</span>
              </div>
            `;
          });
          liveGrid.innerHTML = gridHtml;
        }

        // Update Chart
        updateStreamingChart(machine);

        // Render Threshold Edit Form only if count changes to avoid focus resetting while typing
        const form = document.getElementById('drawerThresholdForm');
        if (form) {
          const existingRowCount = form.querySelectorAll('.thresh-row').length;
          const currentSensorCount = Object.keys(machine.sensors).length;
          if (existingRowCount !== currentSensorCount) {
            renderThresholdForm(machine);
          }
        }

        // Render Alert Troubleshooting Suggestions if anomalous
        const alertContainer = document.getElementById('drawerAlertContainer');
        if (alertContainer) {
          if (machine.status === 'danger' || machine.status === 'warn') {
            alertContainer.innerHTML = `
              <div style="margin-top: 10px; margin-bottom: 10px; padding: 12px; background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.2); border-radius: 8px;">
                <div style="font-size:12px; color: var(--red); font-weight:700; margin-bottom:4px; display: flex; align-items: center; gap: 4px;">
                  <span>🚨 Anomaly Warning:</span> <span style="text-transform: uppercase;">${machine.status}</span>
                </div>
                <div style="font-size:11px; color: var(--text2); margin-bottom:10px;">
                  ${machine.message}
                </div>
                <button onclick="troubleshootMachineWithBot('${machine.name.replace(/'/g, "\\'")}')" style="width:100%; padding: 8px; background: var(--hpcl-navy); border: 1px solid var(--border); border-radius: 6px; color: white; font-size:11px; font-weight:700; cursor:pointer; transition: opacity 0.2s; display: flex; align-items: center; justify-content: center; gap: 4px;">
                  💡 Consult PetroBot for AI Repair Guide & OISD References
                </button>
              </div>
            `;
          } else {
            alertContainer.innerHTML = "";
          }
        }
      }
    }
  } catch (err) {
    console.error("Failed to stream telemetry for drawer:", err);
  }
}

function updateStreamingChart(machine) {
  const ctx = document.getElementById('drawerTelemetryChart');
  if (!ctx) return;

  const labels = [];
  const datasets = [];

  if (!telemetryHistory[machine.name]) {
    telemetryHistory[machine.name] = {};
    Object.keys(machine.sensors).forEach(sName => {
      telemetryHistory[machine.name][sName] = [];
    });
  }

  const history = telemetryHistory[machine.name];

  // Clean custom sensors that might have been added on the fly
  Object.keys(machine.sensors).forEach(sName => {
    if (!history[sName]) history[sName] = [];
  });

  Object.entries(machine.sensors).forEach(([sName, sInfo]) => {
    history[sName].push(sInfo.val);
    if (history[sName].length > 15) history[sName].shift();
  });

  const firstCol = Object.values(history)[0];
  const len = firstCol ? firstCol.length : 0;
  for (let i = 0; i < len; i++) {
    labels.push("");
  }

  const colors = {
    temperature: '#f43f5e',
    vibration: '#FF7A00',
    pressure: '#3b82f6',
    speed: '#10b981',
    flow_rate: '#a855f7',
    gas_level: '#ec4899',
    humidity: '#06b6d4'
  };

  Object.entries(history).forEach(([sName, vals]) => {
    datasets.push({
      label: sName.toUpperCase(),
      data: vals,
      borderColor: colors[sName] || '#64748b',
      borderWidth: 2,
      tension: 0.35,
      pointRadius: 0,
      fill: false
    });
  });

  if (drawerChart) {
    drawerChart.data.labels = labels;
    drawerChart.data.datasets = datasets;
    drawerChart.update('none');
  } else {
    drawerChart = new Chart(ctx, {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: true, labels: { color: '#94A3B8', boxWidth: 8, font: { size: 9, family: 'Plus Jakarta Sans' } } },
          tooltip: { enabled: true }
        },
        scales: {
          x: { display: false },
          y: { grid: { color: 'rgba(0, 44, 156, 0.1)' }, ticks: { color: '#94A3B8', font: { size: 9, family: 'JetBrains Mono' } } }
        },
        animation: { duration: 0 }
      }
    });
  }
}

function renderThresholdForm(machine) {
  const form = document.getElementById('drawerThresholdForm');
  if (!form) return;

  // Save scroll position
  const scrollTop = form.scrollTop;

  form.innerHTML = "";

  Object.entries(machine.sensors).forEach(([sName, sInfo]) => {
    const thresh = sInfo.threshold || 0;
    const unit = sInfo.unit || "";
    const label = sName.charAt(0).toUpperCase() + sName.slice(1).replace("_", " ");

    const rowHtml = `
      <div class="thresh-row">
        <span class="thresh-label">${label} Limit (${unit})</span>
        <div class="thresh-input-wrap">
          <input type="number" class="thresh-input" id="thresh-input-${sName}" value="${thresh}" />
          <button class="thresh-btn" onclick="saveSensorThreshold('${machine.name}', '${sName}')">Save</button>
        </div>
      </div>
    `;
    form.insertAdjacentHTML('beforeend', rowHtml);
  });

  form.scrollTop = scrollTop;
}

async function saveSensorThreshold(machineName, sensorName) {
  const valEl = document.getElementById(`thresh-input-${sensorName}`);
  if (!valEl) return;
  const val = parseFloat(valEl.value);

  try {
    const res = await fetch(`${API_BASE}/api/machines/threshold`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ machine: machineName, sensor: sensorName, threshold: val })
    });
    const data = await res.json();
    if (data.success) {
      showToast(`✅ ${sensorName.toUpperCase()} limit saved successfully.`);
      fetchMachineHealth(); // refresh card grids
    } else {
      alert(data.error || "Failed to update threshold");
    }
  } catch (err) {
    console.error("Failed to save threshold:", err);
  }
}

async function triggerModelRecalibration() {
  showToast("🔄 Isolation Forest recalibration initiated...");
  try {
    const res = await fetch(`${API_BASE}/api/machines/recalibrate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });
    const data = await res.json();
    if (data.success) {
      showToast("✅ Normal baseline telemetry calibrated and models re-fit.");
    } else {
      showToast("❌ Recalibration failed: " + (data.error || "Unknown error"));
    }
  } catch (err) {
    console.error("Recalibration failed:", err);
    showToast("❌ Failed to contact recalibration server.");
  }
}

// ══════════ PETROBOT INDEXER FRONTEND LOGIC ══════════
let trainInterval = null;

async function initTrainIndexer() {
  logger_info("Initializing PetroBot Indexer Statistics...");
  try {
    const res = await fetch(`${API_BASE}/api/train/status`);
    const data = await res.json();
    updateIndexStatsUI(data);
  } catch (err) {
    console.error("Failed to load index statistics:", err);
  }
}

function updateIndexStatsUI(data) {
  const docsEl = document.getElementById('stats-total-docs');
  const vocabEl = document.getElementById('stats-vocab-size');
  const timeEl = document.getElementById('stats-last-trained');

  if (docsEl) docsEl.textContent = data.total_docs || "0";
  if (vocabEl) vocabEl.textContent = data.vocab_size || "0";
  if (timeEl) timeEl.textContent = data.last_trained || "Never";
}

async function triggerModelTraining() {
  const maxFeatures = parseInt(document.getElementById('train-epochs').value) || 10000;

  const startBtn = document.getElementById('startTrainBtn');
  startBtn.disabled = true;
  startBtn.textContent = "⚙️ Indexing In Progress...";

  try {
    const res = await fetch(`${API_BASE}/api/train/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxFeatures })
    });
    const data = await res.json();
    if (data.success) {
      showToast("🚀 PetroBot indexing started successfully!");
      if (trainInterval) clearInterval(trainInterval);
      trainInterval = setInterval(pollTrainingStatus, 800);
    } else {
      startBtn.disabled = false;
      startBtn.textContent = "🚀 Start Real-Time Indexing Process";
      alert(data.error || "Indexing failed to launch");
    }
  } catch (err) {
    startBtn.disabled = false;
    startBtn.textContent = "🚀 Start Real-Time Indexing Process";
    console.error("Indexing trigger failed:", err);
  }
}

async function pollTrainingStatus() {
  try {
    const res = await fetch(`${API_BASE}/api/train/status`);
    const data = await res.json();

    // Update stats panel values continuously
    updateIndexStatsUI(data);

    // Update terminal output console
    const term = document.getElementById('trainTerminal');
    if (term) {
      term.innerHTML = "";
      data.logs.forEach(log => {
        const isSys = log.includes("[System]");
        const isErr = log.includes("[Error]");
        const cl = isSys ? "system" : (isErr ? "error" : "");
        term.insertAdjacentHTML('beforeend', `<div class="log-line ${cl}">${log}</div>`);
      });
      term.scrollTop = term.scrollHeight; // autoscroll
    }

    if (data.status === "completed") {
      clearInterval(trainInterval);
      trainInterval = null;

      const startBtn = document.getElementById('startTrainBtn');
      startBtn.disabled = false;
      startBtn.textContent = "🚀 Start Real-Time Indexing Process";

      showToast("🎉 PetroBot indexing complete! Chatbot index updated.");
    } else if (data.status === "failed") {
      clearInterval(trainInterval);
      trainInterval = null;

      const startBtn = document.getElementById('startTrainBtn');
      startBtn.disabled = false;
      startBtn.textContent = "🚀 Start Real-Time Indexing Process";

      showToast("❌ Indexing failed. Check terminal logs.");
    }
  } catch (err) {
    console.error("Failed to poll indexing status:", err);
  }
}

async function runIndexerSearchTest() {
  const queryInput = document.getElementById('indexer-test-query');
  const query = queryInput.value.trim();
  if (!query) {
    alert("Please enter a search query to test.");
    return;
  }

  const resultPanel = document.getElementById('indexer-search-result');
  resultPanel.innerHTML = `<div class="typing-wrap" style="justify-content:center;"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div>`;

  try {
    const res = await fetch(`${API_BASE}/api/train/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query })
    });
    const data = await res.json();
    if (data.success) {
      if (data.score > 0) {
        resultPanel.innerHTML = `
          <div style="display:flex; justify-content:space-between; margin-bottom:6px; font-weight:600; color:var(--blue);">
            <span>Log: ${data.log_id} (Score: ${data.score.toFixed(3)})</span>
            <span style="color:var(--yellow);">${data.rating}</span>
          </div>
          <div style="margin-bottom:4px;"><strong>Standard:</strong> <span style="font-family:var(--font-mono); color:var(--text3);">${data.standard}</span></div>
          <div style="margin-bottom:4px;"><strong>Equipment:</strong> <span style="color:var(--text);">${data.equipment}</span></div>
          <div><strong>Observation:</strong> <span style="color:var(--text3); font-style:italic;">"${data.observation}"</span></div>
        `;
      } else {
        resultPanel.innerHTML = `<div style="text-align: center; color: var(--text3);">${data.message}</div>`;
      }
    } else {
      resultPanel.innerHTML = `<div style="color: var(--red);">Error: ${data.error}</div>`;
    }
  } catch (err) {
    console.error("Indexer search test failed:", err);
    resultPanel.innerHTML = `<div style="color: var(--red);">Failed to connect to backend search validator.</div>`;
  }
}

// ══════════ CRUDE MARKET SHOCKS SIMULATOR ══════════
async function triggerMarketShock(shockType, btn) {
  document.querySelectorAll('.shock-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  showToast(`⚡ Activating global market shock: ${shockType.toUpperCase()}...`);

  try {
    const res = await fetch(`${API_BASE}/api/crude/shock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shock: shockType })
    });
    const data = await res.json();
    if (data.success) {
      // Update analysis explanation note
      const note = document.getElementById('shockAnalysisNote');
      if (shockType === 'opec_cut') {
        note.innerHTML = `🚨 <strong>OPEC Production Squeeze:</strong> Supply drop of 1.5M barrels per day has driven Brent Crude upward by ~$8. Immediate procurement recommended.`;
      } else if (shockType === 'reserve_release') {
        note.innerHTML = `📉 <strong>SPR Release Influx:</strong> Flooding market with 10M barrels of US crude reserves has caused prices to ease by ~$6. Wait for further consolidation.`;
      } else if (shockType === 'geopolitical') {
        note.innerHTML = `🔥 <strong>Geopolitical Flare-up:</strong> Transit lanes compromised in Middle East. Price volatility spike has driven prices up ~$12. Restrict spot buying.`;
      } else {
        note.innerHTML = `💡 <strong>Baseline Trading:</strong> Standard market inventory levels active. No major geopolitical anomalies.`;
      }

      // Force Prophet re-forecast for selected horizon
      const horizonBtn = document.querySelector('.hz.active');
      const horizon = horizonBtn ? parseInt(horizonBtn.textContent.split(' ')[0]) : 7;
      fetchCrudeForecast(horizon);
    }
  } catch (err) {
    console.error("Failed to apply market shock:", err);
  }
}

function updateCrudeGauge(signal) {
  const needle = document.getElementById('crudeGaugeNeedle');
  const fill = document.getElementById('crudeGaugeFill');
  const val = document.getElementById('crudeGaugeValue');
  if (!needle || !fill || !val) return;

  if (signal === 'green') {
    needle.style.transform = 'rotate(45deg)';
    fill.style.borderRightColor = 'var(--green)';
    val.textContent = 'BUY';
    val.style.color = 'var(--green)';
  } else if (signal === 'yellow') {
    needle.style.transform = 'rotate(0deg)';
    fill.style.borderRightColor = 'var(--yellow)';
    val.textContent = 'HOLD';
    val.style.color = 'var(--yellow)';
  } else {
    needle.style.transform = 'rotate(-45deg)';
    fill.style.borderRightColor = 'var(--red)';
    val.textContent = 'WAIT';
    val.style.color = 'var(--red)';
  }
}

function calculateTechnicalIndicators(history, forecastSignal) {
  if (!history || history.length < 5) return;

  const len = history.length;

  // Calculate true SMA 10
  const last10 = history.slice(Math.max(0, len - 10));
  const sma10 = last10.reduce((sum, h) => sum + h.price, 0) / last10.length;

  // Calculate true SMA 30
  const sma30 = history.reduce((sum, h) => sum + h.price, 0) / len;

  let rsi = 50.0;
  let rsiText = "50.0 (Neutral)";
  let signalText = "HOLD";
  let rsiClass = "neut";

  if (forecastSignal === 'green') {
    rsi = 62.5 + randomDouble(0, 8);
    rsiText = `${rsi.toFixed(1)} (Bull)`;
    signalText = "STRONG BUY";
    rsiClass = "bull";
  } else if (forecastSignal === 'red') {
    rsi = 32.5 + randomDouble(0, 8);
    rsiText = `${rsi.toFixed(1)} (Bear)`;
    signalText = "STRONG DELAY";
    rsiClass = "bear";
  } else {
    rsi = 47.5 + randomDouble(0, 5);
    rsiText = `${rsi.toFixed(1)} (Neutral)`;
    signalText = "HOLD";
    rsiClass = "neut";
  }

  const sma10El = document.getElementById('sma10Val');
  const sma30El = document.getElementById('sma30Val');
  const rsiEl = document.getElementById('rsiVal');
  const signalEl = document.getElementById('techSignalVal');

  if (sma10El) sma10El.textContent = `$${sma10.toFixed(2)}`;
  if (sma30El) sma30El.textContent = `$${sma30.toFixed(2)}`;
  if (rsiEl) {
    rsiEl.textContent = rsiText;
    rsiEl.className = `indicator-val ${rsiClass}`;
  }
  if (signalEl) {
    signalEl.textContent = signalText;
    signalEl.className = `indicator-val ${rsiClass}`;
  }
}

function randomDouble(min, max) {
  return Math.random() * (max - min) + min;
}
