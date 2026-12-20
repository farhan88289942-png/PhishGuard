
// ======================================================
// PHISHGUARD - COMPLETE UPDATED APP.JS
// ======================================================

// DOM helper
function clearChildren(node) {
  if (!node) return;
  while (node.firstChild) node.removeChild(node.firstChild);
}

function getElement(id) {
  return document.getElementById(id);
}

// ======================================================
// DOM ELEMENTS
// ======================================================

const tabEmail = getElement('tab-email');
const tabUrl = getElement('tab-url');
const panelEmail = getElement('panel-email');
const panelUrl = getElement('panel-url');

const emailSender = getElement('email-sender');
const emailSubject = getElement('email-subject');
const emailBody = getElement('email-body');
const emailSubmit = getElement('email-submit');
const emailSample = getElement('email-sample');
const emailClear = getElement('email-clear');

const urlInput = getElement('url-input');
const urlSubmit = getElement('url-submit');
const urlSample = getElement('url-sample');
const urlClear = getElement('url-clear');

const errorBox = getElement('error-box');
const resultsSection = getElement('results');
const scoreValue = getElement('score-value');
const riskBadge = getElement('risk-badge');
const riskMeter = getElement('risk-meter');
const rulesHeading = getElement('rules-heading');
const rulesList = getElement('rules-list');
const noRules = getElement('no-rules');
const recommendationsList = getElement('recommendations-list');
const disclaimerEl = getElement('disclaimer');

const statsRefresh = getElement('stats-refresh');
const statsMessage = getElement('stats-message');

const statTotal = getElement('stat-total');
const statHigh = getElement('stat-high');
const statMedium = getElement('stat-medium');
const statLow = getElement('stat-low');
const statEmail = getElement('stat-email');
const statUrl = getElement('stat-url');

const barHigh = getElement('bar-high');
const barMedium = getElement('bar-medium');
const barLow = getElement('bar-low');

const distributionHigh = getElement('distribution-high');
const distributionMedium = getElement('distribution-medium');
const distributionLow = getElement('distribution-low');

const historyList = getElement('history-list');
const historyRefresh = getElement('history-refresh');
const historyMessage = getElement('history-message');

let currentHistoryPage = 1;
const HISTORY_PAGE_SIZE = 10;

let latestAnalyses = [];
let statisticsData = null;

// ======================================================
// STYLES FOR CHARTS AND HISTORY TABLE
// ======================================================

function addDashboardStyles() {
  if (getElement('phishguard-extra-styles')) return;

  const style = document.createElement('style');
  style.id = 'phishguard-extra-styles';

  style.textContent = `
    .trend-chart-wrap {
      width: 100%;
      overflow: hidden;
      margin-top: 12px;
    }

    .trend-chart {
      display: block;
      width: 100%;
      height: auto;
      min-height: 190px;
    }

    .trend-legend {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 20px;
      margin-top: 12px;
      font-size: 12px;
      color: #c4d2e3;
    }

    .trend-legend span {
      display: inline-flex;
      align-items: center;
      gap: 7px;
    }

    .legend-dot {
      width: 9px;
      height: 9px;
      border-radius: 50%;
      display: inline-block;
    }

    .donut-layout {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 25px;
      flex-wrap: wrap;
      min-height: 180px;
    }

    .donut-chart {
      width: 165px;
      height: 165px;
      flex: 0 0 165px;
    }

    .donut-legend {
      display: grid;
      gap: 15px;
      min-width: 130px;
    }

    .donut-legend-item {
      display: flex;
      align-items: center;
      gap: 9px;
      color: #d4dfed;
      font-size: 12px;
    }

    .donut-legend-item strong {
      margin-left: auto;
      color: white;
    }

    .history-table-wrap {
      width: 100%;
      overflow-x: auto;
      margin-top: 12px;
    }

    .history-table {
      width: 100%;
      min-width: 720px;
      border-collapse: collapse;
      text-align: left;
      font-size: 12px;
    }

    .history-table th {
      padding: 13px 12px;
      color: #9aacc2;
      font-weight: 700;
      border-bottom: 1px solid #2a4059;
      white-space: nowrap;
    }

    .history-table td {
      padding: 13px 12px;
      color: #dce6f3;
      border-bottom: 1px solid #20344c;
      vertical-align: middle;
    }

    .history-table tr:hover td {
      background: rgba(49,133,245,.055);
    }

    .history-table .history-input-cell {
      max-width: 280px;
      overflow-wrap: anywhere;
    }

    .history-type {
      display: inline-block;
      padding: 5px 10px;
      border-radius: 20px;
      background: rgba(49,133,245,.17);
      color: #75b5ff;
      font-weight: 700;
      white-space: nowrap;
    }

    .history-type.url-type {
      background: rgba(150,114,238,.17);
      color: #b59aff;
    }

    .history-table .btn {
      padding: 6px 9px;
      font-size: 11px;
      margin: 2px;
    }

    .history-actions-cell {
      white-space: nowrap;
    }

    .chart-empty {
      text-align: center;
      color: #9aacc2;
      padding: 35px 10px;
      font-size: 12px;
    }

    .history-table .risk-badge {
      font-size: 10px;
    }

    @media (max-width: 700px) {
      .donut-layout {
        gap: 12px;
      }

      .donut-chart {
        width: 135px;
        height: 135px;
        flex-basis: 135px;
      }

      .trend-legend {
        gap: 10px;
        font-size: 10px;
      }
    }
  `;

  document.head.appendChild(style);
}

// ======================================================
// COMMON HELPERS
// ======================================================

function getRiskClass(riskLevel) {
  if (riskLevel === 'High') return 'risk-high';
  if (riskLevel === 'Medium') return 'risk-medium';
  return 'risk-low';
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };

    return entities[character];
  });
}

function formatDate(value) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Date unavailable';
  }

  return date.toLocaleString();
}

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  resultsSection.hidden = true;
}

function hideError() {
  errorBox.textContent = '';
  errorBox.hidden = true;
}

// ======================================================
// SAMPLE DATA
// ======================================================

const SAMPLE_EMAIL = {
  sender: 'PayPal Security Team <alerts.paypal.team@gmail.com>',
  subject: 'URGENT: Account suspended — action required within 24 hours',
  body: [
    'Dear Customer,',
    '',
    'We detected unauthorized activity on your account and your access has been suspended.',
    'Please verify your account immediately and confirm your password and billing details:',
    '',
    'https://bit.ly/example-phish-demo',
    '',
    'Failure to comply within 24 hours will result in permanent closure.',
    'Thank you,',
    'Security Department',
  ].join('\n'),
};

const SAMPLE_URL =
  'http://198.51.100.24/paypal-login/verify@account-check.xyz';

// ======================================================
// TAB SWITCHING
// ======================================================

function switchTab(mode) {
  const isEmail = mode === 'email';

  tabEmail.classList.toggle('is-active', isEmail);
  tabEmail.setAttribute('aria-selected', String(isEmail));
  tabEmail.tabIndex = isEmail ? 0 : -1;

  tabUrl.classList.toggle('is-active', !isEmail);
  tabUrl.setAttribute('aria-selected', String(!isEmail));
  tabUrl.tabIndex = isEmail ? -1 : 0;

  panelEmail.hidden = !isEmail;
  panelUrl.hidden = isEmail;

  hideError();
  resultsSection.hidden = true;
}

tabEmail.addEventListener('click', () => switchTab('email'));
tabUrl.addEventListener('click', () => switchTab('url'));

[tabEmail, tabUrl].forEach((tab) => {
  tab.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();

      if (tab === tabEmail) {
        switchTab('url');
        tabUrl.focus();
      } else {
        switchTab('email');
        tabEmail.focus();
      }
    }
  });
});

// ======================================================
// ANALYSIS RESULTS
// ======================================================

function renderResults(data) {
  hideError();

  const score = Number.isFinite(data.score) ? data.score : 0;
  const riskLevel =
    typeof data.riskLevel === 'string' ? data.riskLevel : 'Low';

  const riskClass = getRiskClass(riskLevel);

  scoreValue.textContent = String(score);
  riskBadge.textContent = `${riskLevel} Risk`;
  riskBadge.className = `risk-badge ${riskClass}`;

  riskMeter.value = score;
  riskMeter.className = `risk-meter ${riskClass}`;

  clearChildren(rulesList);

  const rules = Array.isArray(data.triggeredRules)
    ? data.triggeredRules
    : [];

  rulesHeading.textContent = `Triggered Rules (${rules.length})`;
  noRules.hidden = rules.length !== 0;

  for (const rule of rules) {
    const li = document.createElement('li');
    li.className = 'rule-item';

    const top = document.createElement('div');
    top.className = 'rule-top';

    const name = document.createElement('span');
    name.className = 'rule-name';
    name.textContent = rule.name || 'Security rule';

    const points = document.createElement('span');
    points.className = 'rule-points';
    points.textContent = `+${Number(rule.points) || 0} pts`;

    top.append(name, points);

    const reason = document.createElement('p');
    reason.className = 'rule-reason';
    reason.textContent = rule.reason || '';

    li.append(top, reason);
    rulesList.appendChild(li);
  }

  clearChildren(recommendationsList);

  const recommendations = Array.isArray(data.recommendations)
    ? data.recommendations
    : [];

  for (const recommendation of recommendations) {
    const li = document.createElement('li');
    li.textContent = recommendation;
    recommendationsList.appendChild(li);
  }

  disclaimerEl.textContent =
    typeof data.disclaimer === 'string' ? data.disclaimer : '';

  resultsSection.hidden = false;
}

// ======================================================
// DASHBOARD STATISTICS
// ======================================================

async function loadStatistics() {
  statsRefresh.disabled = true;
  statsRefresh.textContent = 'Loading...';
  statsMessage.hidden = true;

  try {
    const response = await fetch('/api/statistics');
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load statistics.');
    }

    statisticsData = data;

    const total = Number(data.totalAnalyses) || 0;
    const high = Number(data.highRisk) || 0;
    const medium = Number(data.mediumRisk) || 0;
    const low = Number(data.lowRisk) || 0;
    const email = Number(data.emailAnalyses) || 0;
    const url = Number(data.urlAnalyses) || 0;

    statTotal.textContent = total;
    statHigh.textContent = high;
    statMedium.textContent = medium;
    statLow.textContent = low;
    statEmail.textContent = email;
    statUrl.textContent = url;

    const distribution = data.riskDistribution || {};

    const highCount = Number(distribution.High) || 0;
    const mediumCount = Number(distribution.Medium) || 0;
    const lowCount = Number(distribution.Low) || 0;

    const maximum = Math.max(highCount, mediumCount, lowCount, 1);

    barHigh.style.width = `${(highCount / maximum) * 100}%`;
    barMedium.style.width = `${(mediumCount / maximum) * 100}%`;
    barLow.style.width = `${(lowCount / maximum) * 100}%`;

    distributionHigh.textContent = highCount;
    distributionMedium.textContent = mediumCount;
    distributionLow.textContent = lowCount;

  } catch (error) {
    statsMessage.textContent =
      error instanceof Error
        ? error.message
        : 'Unable to load dashboard statistics.';

    statsMessage.hidden = false;

  } finally {
    statsRefresh.disabled = false;
    statsRefresh.textContent = 'Refresh Statistics';
  }
}

// ======================================================
// FETCH RECENT RECORDS FOR CHARTS
// ======================================================

async function loadChartData() {
  try {
    const response = await fetch('/api/analyses?page=1&limit=50');
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load chart data.');
    }

    latestAnalyses = Array.isArray(data.analyses)
      ? data.analyses
      : [];

    renderRiskTrend(latestAnalyses);
    renderTypeDonut(statisticsData, latestAnalyses);

  } catch (error) {
    console.error('Chart data error:', error);
    showChartEmpty();
  }
}

function showChartEmpty() {
  const trendCard = document.querySelector('.charts-grid .chart-card');
  const typeCard = document.querySelector('.charts-grid .type-card');

  if (trendCard) {
    let wrap = trendCard.querySelector('.trend-chart-wrap');

    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'trend-chart-wrap';
      trendCard.appendChild(wrap);
    }

    wrap.innerHTML = '<p class="chart-empty">No analysis records available yet.</p>';
  }

  if (typeCard) {
    const summary = typeCard.querySelector('.type-summary');

    if (summary) {
      summary.innerHTML =
        '<p class="chart-empty">No analysis records available yet.</p>';
    }
  }
}

// ======================================================
// RISK TREND LINE CHART
// Uses actual createdAt dates from MongoDB records
// ======================================================

function renderRiskTrend(records) {
  const card = document.querySelector('.charts-grid .chart-card');
  if (!card) return;

  let wrap = card.querySelector('.trend-chart-wrap');

  if (!wrap) {
    wrap = document.createElement('div');
    wrap.className = 'trend-chart-wrap';
    card.appendChild(wrap);
  }

  if (!records.length) {
    wrap.innerHTML =
      '<p class="chart-empty">No records available to display the trend.</p>';
    return;
  }

  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);

    days.push(date);
  }

  const daily = days.map((day) => ({
    date: day,
    High: 0,
    Medium: 0,
    Low: 0,
  }));

  records.forEach((record) => {
    const recordDate = new Date(record.createdAt);

    if (Number.isNaN(recordDate.getTime())) return;

    recordDate.setHours(0, 0, 0, 0);

    const index = daily.findIndex(
      (item) => item.date.getTime() === recordDate.getTime()
    );

    if (index !== -1 && daily[index][record.riskLevel] !== undefined) {
      daily[index][record.riskLevel]++;
    }
  });

  const width = 720;
  const height = 220;
  const left = 40;
  const right = 15;
  const top = 18;
  const bottom = 42;

  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const maxValue = Math.max(
    4,
    ...daily.map((day) => Math.max(day.High, day.Medium, day.Low))
  );

  const x = (index) =>
    left + (index / 6) * chartWidth;

  const y = (value) =>
    top + chartHeight - (value / maxValue) * chartHeight;

  const colors = {
    High: '#f45b66',
    Medium: '#f5a623',
    Low: '#21c58b',
  };

  let svg = `
    <svg class="trend-chart"
      viewBox="0 0 ${width} ${height}"
      role="img"
      aria-label="Risk analysis trend for the last seven days">
  `;

  for (let i = 0; i <= 4; i++) {
    const value = Math.round((maxValue / 4) * i);
    const gridY = y(value);

    svg += `
      <line x1="${left}" y1="${gridY}"
        x2="${width - right}" y2="${gridY}"
        stroke="#263a50" stroke-width="1"/>

      <text x="${left - 10}" y="${gridY + 4}"
        fill="#91a5bd" font-size="11"
        text-anchor="end">${value}</text>
    `;
  }

  daily.forEach((day, index) => {
    const label = day.date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });

    svg += `
      <text x="${x(index)}" y="${height - 12}"
        fill="#91a5bd" font-size="10"
        text-anchor="middle">${label}</text>
    `;
  });

  ['High', 'Medium', 'Low'].forEach((risk) => {
    const points = daily.map((day, index) =>
      `${x(index)},${y(day[risk])}`
    ).join(' ');

    svg += `
      <polyline
        points="${points}"
        fill="none"
        stroke="${colors[risk]}"
        stroke-width="3"
        stroke-linecap="round"
        stroke-linejoin="round"/>
    `;

    daily.forEach((day, index) => {
      svg += `
        <circle cx="${x(index)}"
          cy="${y(day[risk])}"
          r="4"
          fill="${colors[risk]}"
          stroke="#0e1e32"
          stroke-width="2">
          <title>${risk}: ${day[risk]}</title>
        </circle>
      `;
    });
  });

  svg += '</svg>';

  wrap.innerHTML = `
    ${svg}
    <div class="trend-legend">
      <span><i class="legend-dot" style="background:#f45b66"></i>High Risk</span>
      <span><i class="legend-dot" style="background:#f5a623"></i>Medium Risk</span>
      <span><i class="legend-dot" style="background:#21c58b"></i>Low Risk</span>
    </div>
  `;
}

// ======================================================
// EMAIL / URL DONUT CHART
// ======================================================

function renderTypeDonut(stats, records) {
  const card = document.querySelector('.charts-grid .type-card');
  if (!card) return;

  const summary = card.querySelector('.type-summary');
  if (!summary) return;

  const email = stats
    ? Number(stats.emailAnalyses) || 0
    : records.filter((item) => item.type === 'email').length;

  const url = stats
    ? Number(stats.urlAnalyses) || 0
    : records.filter((item) => item.type === 'url').length;

  const total = email + url;

  if (total === 0) {
    summary.innerHTML =
      '<p class="chart-empty">No analysis records available yet.</p>';
    return;
  }

  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const emailPercentage = email / total;
  const urlPercentage = url / total;
  const emailLength = circumference * emailPercentage;
  const urlLength = circumference * urlPercentage;

  const svg = `
    <svg class="donut-chart"
      viewBox="0 0 180 180"
      role="img"
      aria-label="${email} email analyses and ${url} URL analyses">

      <circle cx="90" cy="90" r="${radius}"
        fill="none" stroke="#263a50" stroke-width="23"/>

      <circle cx="90" cy="90" r="${radius}"
        fill="none" stroke="#3988f5" stroke-width="23"
        stroke-dasharray="${emailLength} ${circumference - emailLength}"
        transform="rotate(-90 90 90)"/>

      <circle cx="90" cy="90" r="${radius}"
        fill="none" stroke="#9672ee" stroke-width="23"
        stroke-dasharray="${urlLength} ${circumference - urlLength}"
        stroke-dashoffset="${-emailLength}"
        transform="rotate(-90 90 90)"/>

      <text x="90" y="85" text-anchor="middle"
        fill="#ffffff" font-size="25" font-weight="800">${total}</text>

      <text x="90" y="105" text-anchor="middle"
        fill="#a9bad0" font-size="11">Analyses</text>
    </svg>
  `;

  summary.innerHTML = `
    <div class="donut-layout">
      ${svg}

      <div class="donut-legend">
        <div class="donut-legend-item">
          <span class="type-dot email-dot"></span>
          <span>Email</span>
          <strong>${email}</strong>
        </div>

        <div class="donut-legend-item">
          <span class="type-dot url-dot"></span>
          <span>URL</span>
          <strong>${url}</strong>
        </div>

        <div class="donut-legend-item">
          <span>Total</span>
          <strong>${total}</strong>
        </div>
      </div>
    </div>
  `;
}

// ======================================================
// HISTORY TABLE
// ======================================================

function renderHistory(items, pagination) {
  clearChildren(historyList);

  let paginationControls = getElement('history-pagination');

  if (!paginationControls) {
    paginationControls = document.createElement('div');
    paginationControls.id = 'history-pagination';
    paginationControls.className = 'history-pagination';
    historyList.insertAdjacentElement('afterend', paginationControls);
  }

  clearChildren(paginationControls);

  if (!items.length) {
    historyMessage.textContent = 'No saved analyses found yet.';
    historyMessage.hidden = false;
    paginationControls.hidden = true;
    return;
  }

  historyMessage.hidden = true;

  const tableWrap = document.createElement('div');
  tableWrap.className = 'history-table-wrap';

  const table = document.createElement('table');
  table.className = 'history-table';

  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');

  [
    '#',
    'Type',
    'Input',
    'Risk Score',
    'Risk Level',
    'Date & Time',
    'Action',
  ].forEach((label) => {
    const th = document.createElement('th');
    th.textContent = label;
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);

  const tbody = document.createElement('tbody');

  items.forEach((item, index) => {
    const row = document.createElement('tr');

    const numberCell = document.createElement('td');
    numberCell.textContent =
      String((pagination.currentPage - 1) * HISTORY_PAGE_SIZE + index + 1);

    const typeCell = document.createElement('td');
    const typeLabel = document.createElement('span');
    typeLabel.className =
      `history-type ${item.type === 'url' ? 'url-type' : ''}`;
    typeLabel.textContent = item.type === 'email' ? '✉ Email' : '🔗 URL';
    typeCell.appendChild(typeLabel);

    const inputCell = document.createElement('td');
    inputCell.className = 'history-input-cell';

    if (item.type === 'url') {
      inputCell.textContent = item.input?.url || 'URL not available';
    } else {
      const sender = item.input?.sender || '(No sender)';
      const subject = item.input?.subject || '(No subject)';
      inputCell.textContent = `${sender} — ${subject}`;
    }

    const scoreCell = document.createElement('td');
    scoreCell.textContent = `${Number(item.score) || 0}/100`;

    const riskCell = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `risk-badge ${getRiskClass(item.riskLevel)}`;
    badge.textContent = `${item.riskLevel} Risk`;
    riskCell.appendChild(badge);

    const dateCell = document.createElement('td');
    dateCell.textContent = formatDate(item.createdAt);

    const actionCell = document.createElement('td');
    actionCell.className = 'history-actions-cell';

    const detailsButton = document.createElement('button');
    detailsButton.type = 'button';
    detailsButton.className = 'btn btn-secondary';
    detailsButton.textContent = 'View';
    detailsButton.addEventListener('click', () => {
      showAnalysisDetails(item._id);
    });

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'btn btn-danger';
    deleteButton.textContent = 'Delete';
    deleteButton.addEventListener('click', () => {
      deleteAnalysis(item._id, deleteButton);
    });

    actionCell.append(detailsButton, deleteButton);

    row.append(
      numberCell,
      typeCell,
      inputCell,
      scoreCell,
      riskCell,
      dateCell,
      actionCell
    );

    tbody.appendChild(row);
  });

  table.append(thead, tbody);
  tableWrap.appendChild(table);
  historyList.appendChild(tableWrap);

  // Pagination
  paginationControls.hidden = false;

  const previousButton = document.createElement('button');
  previousButton.type = 'button';
  previousButton.className = 'btn btn-secondary';
  previousButton.textContent = 'Previous';
  previousButton.disabled = !pagination.hasPreviousPage;
  previousButton.addEventListener('click', () => {
    loadHistory(currentHistoryPage - 1);
  });

  const pageInfo = document.createElement('span');
  pageInfo.className = 'history-page-info';
  pageInfo.textContent =
    `Page ${pagination.currentPage} of ${Math.max(pagination.totalPages, 1)}`;

  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.className = 'btn btn-secondary';
  nextButton.textContent = 'Next';
  nextButton.disabled = !pagination.hasNextPage;
  nextButton.addEventListener('click', () => {
    loadHistory(currentHistoryPage + 1);
  });

  paginationControls.append(previousButton, pageInfo, nextButton);
}

// ======================================================
// LOAD HISTORY FROM MONGODB
// ======================================================

async function loadHistory(page = 1) {
  historyRefresh.disabled = true;
  historyRefresh.textContent = 'Loading...';

  historyMessage.hidden = false;
  historyMessage.textContent = 'Loading saved analyses...';

  try {
    const response = await fetch(
      `/api/analyses?page=${page}&limit=${HISTORY_PAGE_SIZE}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load history.');
    }

    currentHistoryPage = data.pagination?.currentPage || page;

    renderHistory(
      Array.isArray(data.analyses) ? data.analyses : [],
      data.pagination || {
        currentPage: 1,
        totalPages: 1,
        hasPreviousPage: false,
        hasNextPage: false,
      }
    );

  } catch (error) {
    historyMessage.hidden = false;
    historyMessage.textContent =
      error instanceof Error ? error.message : 'Unable to load history.';

    clearChildren(historyList);

    const controls = getElement('history-pagination');
    if (controls) controls.hidden = true;

  } finally {
    historyRefresh.disabled = false;
    historyRefresh.textContent = 'Refresh History';
  }
}

// ======================================================
// DELETE ANALYSIS
// ======================================================

async function deleteAnalysis(id, button) {
  const confirmed = window.confirm(
    'Are you sure you want to permanently delete this analysis?'
  );

  if (!confirmed) return;

  button.disabled = true;
  button.textContent = 'Deleting...';

  try {
    const response = await fetch(
      `/api/analyses/${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to delete analysis.');
    }

    const pageToLoad =
      currentHistoryPage > 1 && historyList.querySelectorAll('tbody tr').length === 1
        ? currentHistoryPage - 1
        : currentHistoryPage;

    await Promise.all([
      loadHistory(pageToLoad),
      loadStatistics(),
    ]);

    await loadChartData();

  } catch (error) {
    alert(
      error instanceof Error ? error.message : 'Unable to delete analysis.'
    );

    button.disabled = false;
    button.textContent = 'Delete';
  }
}

// ======================================================
// ANALYSIS DETAILS
// ======================================================

async function showAnalysisDetails(id) {
  try {
    const response = await fetch(
      `/api/analyses/${encodeURIComponent(id)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Unable to load analysis details.');
    }

    const analysis = data.analysis;

    let dialog = getElement('analysis-details-dialog');

    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'analysis-details-dialog';
      dialog.className = 'details-dialog';
      document.body.appendChild(dialog);
    }

    clearChildren(dialog);

    const heading = document.createElement('h2');
    heading.textContent = 'Analysis Details';

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.className = 'btn btn-secondary details-close';
    closeButton.textContent = 'Close';
    closeButton.addEventListener('click', () => dialog.close());

    const downloadButton = document.createElement('button');
    downloadButton.type = 'button';
    downloadButton.className = 'btn btn-primary details-download';
    downloadButton.textContent = 'Download PDF Report';
    downloadButton.addEventListener('click', () => {
      downloadAnalysisReport(analysis);
    });

    const type = document.createElement('p');
    type.textContent =
      `Type: ${analysis.type === 'email' ? 'Email Analysis' : 'URL Analysis'}`;

    const score = document.createElement('p');
    score.textContent = `Risk Score: ${analysis.score}/100`;

    const risk = document.createElement('p');
    risk.textContent = `Risk Level: ${analysis.riskLevel}`;

    const date = document.createElement('p');
    date.textContent = `Date: ${formatDate(analysis.createdAt)}`;

    const inputHeading = document.createElement('h3');
    inputHeading.textContent = 'Submitted Information';

    const inputDetails = document.createElement('div');
    inputDetails.className = 'details-input';

    if (analysis.type === 'url') {
      inputDetails.textContent =
        analysis.input?.url || 'URL not available';
    } else {
      ['sender', 'subject', 'body'].forEach((field) => {
        const p = document.createElement('p');
        const label = field.charAt(0).toUpperCase() + field.slice(1);
        p.textContent =
          `${label}: ${analysis.input?.[field] || '(Not provided)'}`;
        inputDetails.appendChild(p);
      });
    }

    const rulesHeadingDetails = document.createElement('h3');
    rulesHeadingDetails.textContent = 'Triggered Rules';

    const rulesListDetails = document.createElement('ul');
    const rules = Array.isArray(analysis.triggeredRules)
      ? analysis.triggeredRules
      : [];

    if (!rules.length) {
      const li = document.createElement('li');
      li.textContent = 'No suspicious rules were triggered.';
      rulesListDetails.appendChild(li);
    }

    rules.forEach((rule) => {
      const li = document.createElement('li');
      li.textContent =
        `${rule.name} (+${rule.points} points): ${rule.reason}`;
      rulesListDetails.appendChild(li);
    });

    const recommendationsHeading = document.createElement('h3');
    recommendationsHeading.textContent = 'Recommendations';

    const recommendationsListDetails = document.createElement('ul');
    const recommendations = Array.isArray(analysis.recommendations)
      ? analysis.recommendations
      : [];

    recommendations.forEach((recommendation) => {
      const li = document.createElement('li');
      li.textContent = recommendation;
      recommendationsListDetails.appendChild(li);
    });

    const disclaimer = document.createElement('p');
    disclaimer.className = 'details-disclaimer';
    disclaimer.textContent = analysis.disclaimer || '';

    dialog.append(
      heading,
      closeButton,
      downloadButton,
      type,
      score,
      risk,
      date,
      inputHeading,
      inputDetails,
      rulesHeadingDetails,
      rulesListDetails,
      recommendationsHeading,
      recommendationsListDetails,
      disclaimer
    );

    if (!dialog.open) dialog.showModal();

  } catch (error) {
    alert(
      error instanceof Error
        ? error.message
        : 'Unable to load analysis details.'
    );
  }
}

// ======================================================
// PDF REPORT
// ======================================================

function downloadAnalysisReport(analysis) {
  const printWindow = window.open('', '_blank');

  if (!printWindow) {
    alert('Please allow pop-ups for this website, then try again.');
    return;
  }

  const isEmail = analysis.type === 'email';
  const input = analysis.input || {};

  const rules = Array.isArray(analysis.triggeredRules)
    ? analysis.triggeredRules
    : [];

  const recommendations = Array.isArray(analysis.recommendations)
    ? analysis.recommendations
    : [];

  let submittedInformation = '';

  if (isEmail) {
    submittedInformation = `
      <p><strong>Sender:</strong> ${escapeHtml(input.sender || '(Not provided)')}</p>
      <p><strong>Subject:</strong> ${escapeHtml(input.subject || '(Not provided)')}</p>
      <p><strong>Email Body:</strong></p>
      <div class="submitted-body">${escapeHtml(input.body || '(Not provided)')}</div>
    `;
  } else {
    submittedInformation = `
      <p><strong>URL:</strong></p>
      <div class="submitted-body">${escapeHtml(input.url || 'URL not available')}</div>
    `;
  }

  const rulesHtml = rules.length
    ? rules.map((rule) => `
        <li>
          <strong>${escapeHtml(rule.name)}</strong>
          (+${escapeHtml(rule.points)} points)
          <p>${escapeHtml(rule.reason)}</p>
        </li>
      `).join('')
    : '<li>No suspicious rules were triggered.</li>';

  const recommendationsHtml = recommendations.length
    ? recommendations.map((item) => `<li>${escapeHtml(item)}</li>`).join('')
    : '<li>No recommendations available.</li>';

  const reportType = isEmail
    ? 'Email Analysis Report'
    : 'URL Analysis Report';

  const riskLevel = escapeHtml(analysis.riskLevel || 'Low');
  const score = escapeHtml(analysis.score ?? 0);
  const reportDate = escapeHtml(formatDate(analysis.createdAt));
  const disclaimer = escapeHtml(analysis.disclaimer || '');

  printWindow.document.write(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>PhishGuard Analysis Report</title>
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: Arial, sans-serif;
          color: #1e293b;
          background: #fff;
          margin: 0;
          padding: 35px;
          line-height: 1.6;
        }
        .report-header {
          text-align: center;
          border-bottom: 3px solid #2563eb;
          padding-bottom: 20px;
          margin-bottom: 25px;
        }
        .report-header h1 {
          color: #2563eb;
          font-size: 30px;
          margin: 0;
        }
        .report-header p { color: #64748b; margin: 5px 0 0; }
        h2 {
          color: #1e293b;
          font-size: 19px;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 8px;
          margin-top: 25px;
        }
        .summary { display: flex; gap: 15px; margin: 20px 0; }
        .summary-card {
          flex: 1;
          padding: 15px;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          background: #f8fafc;
        }
        .summary-card strong {
          display: block;
          font-size: 13px;
          color: #64748b;
          margin-bottom: 5px;
        }
        .summary-card span { font-size: 20px; font-weight: bold; }
        .risk { color: ${
          analysis.riskLevel === 'High' ? '#dc2626' :
          analysis.riskLevel === 'Medium' ? '#d97706' : '#16a34a'
        }; }
        .submitted-body {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 12px;
          border-radius: 6px;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }
        li { margin-bottom: 12px; overflow-wrap: anywhere; }
        li p { margin: 5px 0; color: #475569; }
        .disclaimer {
          margin-top: 30px;
          padding: 15px;
          background: #f8fafc;
          border-left: 4px solid #64748b;
          color: #64748b;
          font-size: 12px;
        }
        .footer {
          margin-top: 35px;
          padding-top: 15px;
          border-top: 1px solid #e2e8f0;
          text-align: center;
          color: #94a3b8;
          font-size: 12px;
        }
        @media print { body { padding: 15px; } }
      </style>
    </head>
    <body>
      <header class="report-header">
        <h1>PhishGuard</h1>
        <p>Phishing Detection and Analysis System</p>
        <p>${escapeHtml(reportType)}</p>
      </header>

      <h2>Analysis Summary</h2>
      <div class="summary">
        <div class="summary-card">
          <strong>Risk Score</strong>
          <span>${score}/100</span>
        </div>
        <div class="summary-card">
          <strong>Risk Level</strong>
          <span class="risk">${riskLevel} Risk</span>
        </div>
      </div>

      <p><strong>Analysis Date:</strong> ${reportDate}</p>
      <h2>Submitted Information</h2>
      ${submittedInformation}
      <h2>Triggered Rules</h2>
      <ul>${rulesHtml}</ul>
      <h2>Recommendations</h2>
      <ul>${recommendationsHtml}</ul>

      <div class="disclaimer">
        <strong>Disclaimer:</strong><br>${disclaimer}
      </div>

      <footer class="footer">
        Generated by PhishGuard — Phishing Detection and Analysis System
      </footer>
    </body>
    </html>
  `);

  printWindow.document.close();
  printWindow.focus();

  printWindow.onafterprint = () => printWindow.close();
  printWindow.print();
}

// ======================================================
// SUBMIT ANALYSIS
// ======================================================

async function submitAnalysis(
  endpoint,
  payload,
  button,
  busyLabel,
  defaultLabel
) {
  hideError();

  button.disabled = true;
  button.textContent = busyLabel;

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error('Server returned an unexpected response.');
    }

    if (!response.ok) {
      throw new Error(
        data.error || `Request failed with status ${response.status}.`
      );
    }

    renderResults(data);

    await Promise.all([
      loadHistory(1),
      loadStatistics(),
    ]);

    await loadChartData();

  } catch (error) {
    showError(
      error instanceof Error
        ? error.message
        : 'Unable to complete analysis.'
    );

  } finally {
    button.disabled = false;
    button.textContent = defaultLabel;
  }
}

// ======================================================
// EMAIL FORM
// ======================================================

panelEmail.addEventListener('submit', (event) => {
  event.preventDefault();

  const sender = emailSender.value.trim();
  const subject = emailSubject.value.trim();
  const body = emailBody.value.trim();

  if (!sender && !subject && !body) {
    showError(
      'Please enter at least a sender, subject, or email body.'
    );
    return;
  }

  submitAnalysis(
    '/api/analyze/email',
    { sender, subject, body },
    emailSubmit,
    'Analyzing...',
    'Analyze Email'
  );
});

emailSample.addEventListener('click', () => {
  emailSender.value = SAMPLE_EMAIL.sender;
  emailSubject.value = SAMPLE_EMAIL.subject;
  emailBody.value = SAMPLE_EMAIL.body;
  hideError();
});

emailClear.addEventListener('click', () => {
  emailSender.value = '';
  emailSubject.value = '';
  emailBody.value = '';

  hideError();
  resultsSection.hidden = true;
});

// ======================================================
// URL FORM
// ======================================================

panelUrl.addEventListener('submit', (event) => {
  event.preventDefault();

  const url = urlInput.value.trim();

  if (!url) {
    showError('Please enter a URL to analyze.');
    return;
  }

  submitAnalysis(
    '/api/analyze/url',
    { url },
    urlSubmit,
    'Analyzing...',
    'Analyze URL'
  );
});

urlSample.addEventListener('click', () => {
  urlInput.value = SAMPLE_URL;
  hideError();
});

urlClear.addEventListener('click', () => {
  urlInput.value = '';

  hideError();
  resultsSection.hidden = true;
});

// ======================================================
// REFRESH BUTTONS
// ======================================================

historyRefresh.addEventListener('click', () => {
  loadHistory(1);
});

statsRefresh.addEventListener('click', async () => {
  await loadStatistics();
  await loadChartData();
});

// ======================================================
// SIDEBAR NAVIGATION
// ======================================================

function setupSidebarNavigation() {
  const links = document.querySelectorAll('.sidebar-nav .nav-link');

  links.forEach((link) => {
    link.addEventListener('click', () => {
      links.forEach((item) => item.classList.remove('active'));
      link.classList.add('active');

      const text = link.textContent.toLowerCase();

      if (text.includes('email')) {
        switchTab('email');
      } else if (text.includes('url')) {
        switchTab('url');
      }
    });
  });
}

// ======================================================
// INITIALIZE PHISHGUARD
// ======================================================

async function initializeApp() {
  addDashboardStyles();
  setupSidebarNavigation();

  await Promise.all([
    loadHistory(1),
    loadStatistics(),
  ]);

  await loadChartData();
}

initializeApp();
