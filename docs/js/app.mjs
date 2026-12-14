/**
 * TraceMind 前端交互控制器
 * 遵循 Modern Web Guidance：原生 <dialog closedby="any"> + Safari fallback、原生 <details> 手风琴、
 * <meta name="color-scheme"> 两态主题切换、100% 本地存储零上传。
 */

import { PROBLEMS, COHORT_BASELINE } from './problems.mjs';
import {
  diagnoseTrace,
  diagnoseCustomTrace,
  evaluateTransfer,
  computeSessionMetrics,
  buildDiagnosticReport
} from './engine.mjs';

const STORAGE_KEY = 'tracemind_session_v1';

const state = {
  view: 'studio',
  mode: 'curated',
  activeProblemId: PROBLEMS[0].id,
  currentDiagnosis: null,
  openedHintsForRun: new Set(),
  history: loadHistory()
};

function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHistory() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.history.slice(-100)));
  } catch {
    // 隐私模式或存储受限时静默降级
  }
}

function getActiveProblem() {
  return PROBLEMS.find((p) => p.id === state.activeProblemId) || PROBLEMS[0];
}

function isProblemMastered(problemId) {
  return state.history.some((h) => h.problemId === problemId && h.transferPassed === true);
}

/* ---------- Theme Toggle (Modern Web Guidance two-state override) ---------- */
function setupThemeToggle() {
  const btn = document.getElementById('theme-toggle-btn');
  const label = document.getElementById('theme-toggle-label');
  const meta = document.querySelector('meta[name="color-scheme"]');

  function getSystemScheme() {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function getRenderedScheme() {
    const content = meta.getAttribute('content');
    if (content === 'light' || content === 'dark') return content;
    return getSystemScheme();
  }

  function syncLabel() {
    const rendered = getRenderedScheme();
    label.textContent = rendered === 'dark' ? 'Light Mode' : 'Dark Mode';
  }

  btn.addEventListener('click', () => {
    const target = getRenderedScheme() === 'dark' ? 'light' : 'dark';
    const system = getSystemScheme();
    if (target === system) {
      try { localStorage.removeItem('color-scheme'); } catch {}
      meta.setAttribute('content', 'light dark');
    } else {
      try { localStorage.setItem('color-scheme', target); } catch {}
      meta.setAttribute('content', target);
    }
    syncLabel();
  });

  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      meta.setAttribute('content', e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark');
      syncLabel();
    }
  });

  syncLabel();
}

/* ---------- Navigation Tabs ---------- */
function setupNavigation() {
  const tabs = document.querySelectorAll('.nav-tab');
  const panels = {
    studio: document.getElementById('view-studio'),
    cohort: document.getElementById('view-cohort'),
    evaluation: document.getElementById('view-evaluation')
  };

  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const view = tab.dataset.view;
      state.view = view;
      tabs.forEach((t) => {
        const active = t.dataset.view === view;
        t.classList.toggle('is-active', active);
        t.setAttribute('aria-pressed', String(active));
      });
      Object.entries(panels).forEach(([key, el]) => {
        el.hidden = key !== view;
      });
      if (view === 'cohort') renderCohortTable();
      if (view === 'evaluation') renderTelemetry();
    });
  });
}

/* ---------- Problem Rail & Mode ---------- */
function renderProblemList() {
  const list = document.getElementById('problem-list');
  list.innerHTML = '';

  for (const problem of PROBLEMS) {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'problem-item-btn';
    if (state.mode === 'curated' && problem.id === state.activeProblemId) {
      btn.classList.add('is-active');
    }
    const mastered = isProblemMastered(problem.id);
    btn.innerHTML = `
      <span class="problem-item-meta">
        <span>${escapeHtml(problem.subject)}</span>
        <span>${mastered ? '✓ Mastered' : escapeHtml(problem.difficulty)}</span>
      </span>
      <span class="problem-item-title">${escapeHtml(problem.title)}</span>
    `;
    btn.addEventListener('click', () => {
      state.mode = 'curated';
      state.activeProblemId = problem.id;
      syncModeUI();
      loadActiveProblem(true);
    });
    li.appendChild(btn);
    list.appendChild(li);
  }
}

function syncModeUI() {
  const curatedBtn = document.getElementById('mode-curated-btn');
  const customBtn = document.getElementById('mode-custom-btn');
  const curatedBox = document.getElementById('curated-prompt-box');
  const customBox = document.getElementById('custom-prompt-box');

  const isCurated = state.mode === 'curated';
  curatedBtn.classList.toggle('is-selected', isCurated);
  customBtn.classList.toggle('is-selected', !isCurated);
  curatedBox.hidden = !isCurated;
  customBox.hidden = isCurated;
  renderProblemList();
}

function loadActiveProblem(prefillFlawed = false) {
  const problem = getActiveProblem();
  document.getElementById('active-subject').textContent = problem.subject;
  document.getElementById('active-difficulty').textContent = problem.difficulty;
  document.getElementById('active-problem-title').textContent = problem.title;
  document.getElementById('active-problem-prompt').textContent = problem.prompt;
  document.getElementById('active-objective').textContent = problem.learningObjective;
  document.getElementById('mastery-pill').hidden = !isProblemMastered(problem.id);

  const traceInput = document.getElementById('trace-input');
  if (prefillFlawed) {
    traceInput.value = problem.flawedSample.join('\n');
    runDiagnosis();
  } else {
    renderConceptGraph(problem.conceptGraph, {});
  }
}

/* ---------- SVG Concept Graph ---------- */
function renderConceptGraph(graph, graphStates) {
  const svg = document.getElementById('concept-graph-svg');
  const ns = 'http://www.w3.org/2000/svg';
  svg.innerHTML = '';

  const defs = document.createElementNS(ns, 'defs');
  const marker = document.createElementNS(ns, 'marker');
  marker.setAttribute('id', 'arrow-head');
  marker.setAttribute('markerWidth', '8');
  marker.setAttribute('markerHeight', '8');
  marker.setAttribute('refX', '7');
  marker.setAttribute('refY', '4');
  marker.setAttribute('orient', 'auto');
  const arrowPath = document.createElementNS(ns, 'path');
  arrowPath.setAttribute('d', 'M0,1 L7,4 L0,7 Z');
  arrowPath.setAttribute('fill', 'currentColor');
  arrowPath.setAttribute('opacity', '0.45');
  marker.appendChild(arrowPath);
  defs.appendChild(marker);
  svg.appendChild(defs);

  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));

  for (const [fromId, toId] of graph.edges) {
    const from = nodeMap.get(fromId);
    const to = nodeMap.get(toId);
    if (!from || !to) continue;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', String(from.x + 76));
    line.setAttribute('y1', String(from.y));
    line.setAttribute('x2', String(to.x - 82));
    line.setAttribute('y2', String(to.y));
    line.setAttribute('stroke', 'currentColor');
    line.setAttribute('stroke-opacity', '0.35');
    line.setAttribute('stroke-width', '2.2');
    line.setAttribute('marker-end', 'url(#arrow-head)');
    svg.appendChild(line);
  }

  const palette = {
    mastered: { fill: '#dcfce7', stroke: '#15803d', text: '#14532d' },
    misconception: { fill: '#fee2e2', stroke: '#b91c1c', text: '#7f1d1d' },
    'at-risk': { fill: '#fef3c7', stroke: '#b45309', text: '#78350f' },
    neutral: { fill: '#e8eef7', stroke: '#64748b', text: '#1e293b' }
  };

  for (const node of graph.nodes) {
    const st = graphStates[node.id] || 'neutral';
    const colors = palette[st] || palette.neutral;
    const g = document.createElementNS(ns, 'g');

    const rect = document.createElementNS(ns, 'rect');
    rect.setAttribute('x', String(node.x - 80));
    rect.setAttribute('y', String(node.y - 24));
    rect.setAttribute('width', '160');
    rect.setAttribute('height', '48');
    rect.setAttribute('rx', '10');
    rect.setAttribute('fill', colors.fill);
    rect.setAttribute('stroke', colors.stroke);
    rect.setAttribute('stroke-width', st === 'misconception' ? '3' : '2');
    g.appendChild(rect);

    const text = document.createElementNS(ns, 'text');
    text.setAttribute('x', String(node.x));
    text.setAttribute('y', String(node.y + 4));
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('font-size', '12.5');
    text.setAttribute('font-weight', '700');
    text.setAttribute('fill', colors.text);
    text.textContent = node.label;
    g.appendChild(text);

    svg.appendChild(g);
  }
}

/* ---------- Diagnosis Runner ---------- */
function runDiagnosis() {
  const rawSteps = document.getElementById('trace-input').value;
  let result;

  if (state.mode === 'curated') {
    result = diagnoseTrace(state.activeProblemId, rawSteps);
    renderConceptGraph(getActiveProblem().conceptGraph, result.graphStates);
  } else {
    result = diagnoseCustomTrace({
      title: document.getElementById('custom-title-input').value,
      domain: document.getElementById('custom-domain-input').value,
      prompt: document.getElementById('custom-prompt-input').value,
      steps: rawSteps
    });
    renderConceptGraph(result.conceptGraph, result.graphStates);
  }

  state.currentDiagnosis = result;
  state.openedHintsForRun = new Set();

  if (result.status !== 'empty') {
    state.history.push({
      timestamp: new Date().toISOString(),
      problemId: result.problemId,
      subject: result.subject,
      status: result.status,
      misconceptionId: result.misconception?.id || null,
      hintsUsed: 0
    });
    saveHistory();
  }

  renderDiagnosisOutput(result);
  renderKPIs();
}

function renderDiagnosisOutput(result) {
  document.getElementById('status-banner').textContent = result.summary;

  // Step breakdown
  const stepBox = document.getElementById('step-results-container');
  const stepList = document.getElementById('step-results-list');
  const divBadge = document.getElementById('divergence-badge');

  if (result.stepResults.length === 0) {
    stepBox.hidden = true;
  } else {
    stepBox.hidden = false;
    stepList.innerHTML = '';
    divBadge.className = 'badge ' + (
      result.status === 'divergence'
        ? 'badge-danger'
        : result.status === 'mastery-candidate'
          ? 'badge-success'
          : 'badge-warning'
    );
    divBadge.textContent =
      result.status === 'divergence'
        ? `First Divergence: Step ${result.firstDivergenceIndex + 1}`
        : result.status === 'mastery-candidate'
          ? 'All Steps Sound'
          : 'Needs More Justification';

    for (const step of result.stepResults) {
      const li = document.createElement('li');
      li.className = `step-card is-${step.status}`;
      li.innerHTML = `
        <div class="step-card-top">
          <span>Step ${step.index + 1}</span>
          <span>${escapeHtml(step.tag)}</span>
        </div>
        <p class="step-card-text">${escapeHtml(step.text)}</p>
        <p class="step-card-note">${escapeHtml(step.note)}</p>
      `;
      stepList.appendChild(li);
    }
  }

  // Root Misconception Card
  const miscCard = document.getElementById('misconception-card');
  if (result.misconception) {
    miscCard.hidden = false;
    document.getElementById('misconception-title').textContent = result.misconception.title;
    document.getElementById('misconception-summary').textContent = result.misconception.summary;
  } else {
    miscCard.hidden = true;
  }

  // 3-Tier Socratic Scaffolding Accordion
  const scaffSection = document.getElementById('scaffolding-section');
  const scaffList = document.getElementById('scaffolding-list');
  if (result.scaffolding && result.scaffolding.length > 0) {
    scaffSection.hidden = false;
    scaffList.innerHTML = '';
    for (const tier of result.scaffolding) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = `Tier ${tier.tier}: ${tier.label}`;
      const body = document.createElement('div');
      body.className = 'scaffold-body';
      body.textContent = tier.prompt;
      details.append(summary, body);

      details.addEventListener('toggle', () => {
        if (details.open && !state.openedHintsForRun.has(tier.tier)) {
          state.openedHintsForRun.add(tier.tier);
          const last = state.history[state.history.length - 1];
          if (last) {
            last.hintsUsed = (last.hintsUsed || 0) + 1;
            saveHistory();
            renderKPIs();
          }
        }
      });

      scaffList.appendChild(details);
    }
  } else {
    scaffSection.hidden = true;
  }

  // Transfer Verification Gate
  const transferSection = document.getElementById('transfer-section');
  if (state.mode === 'curated' && result.readyForTransfer) {
    const problem = getActiveProblem();
    transferSection.hidden = false;
    document.getElementById('transfer-question').textContent = problem.transferCheck.question;
    const opts = document.getElementById('transfer-options');
    const fb = document.getElementById('transfer-feedback');
    fb.hidden = true;
    opts.innerHTML = '';

    for (const opt of problem.transferCheck.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'transfer-opt-btn';
      btn.textContent = `${opt.id.toUpperCase()}. ${opt.text}`;
      btn.addEventListener('click', () => {
        const evalRes = evaluateTransfer(problem.id, opt.id);
        fb.hidden = false;
        fb.className = `transfer-feedback ${evalRes.passed ? 'is-pass' : 'is-fail'}`;
        fb.textContent = evalRes.feedback;

        const last = state.history[state.history.length - 1];
        if (last && last.problemId === problem.id) {
          last.transferPassed = evalRes.passed;
        } else {
          state.history.push({
            timestamp: new Date().toISOString(),
            problemId: problem.id,
            subject: problem.subject,
            status: 'mastery-candidate',
            hintsUsed: 0,
            transferPassed: evalRes.passed
          });
        }
        saveHistory();
        document.getElementById('mastery-pill').hidden = !isProblemMastered(problem.id);
        renderProblemList();
        renderKPIs();
      });
      opts.appendChild(btn);
    }
  } else {
    transferSection.hidden = true;
  }
}

/* ---------- KPIs, Cohort Table & Evaluation Telemetry ---------- */
function renderKPIs() {
  const m = computeSessionMetrics(state.history);
  document.getElementById('kpi-mastered').textContent = `${m.masteredProblems} / ${m.totalCuratedProblems}`;
  document.getElementById('kpi-transfer').textContent = m.transferAccuracy === null ? '—' : `${m.transferAccuracy}%`;
}

function renderTelemetry() {
  const m = computeSessionMetrics(state.history);
  document.getElementById('metric-runs').textContent = String(m.totalRuns);
  document.getElementById('metric-divergence').textContent = `${m.divergenceRate}%`;
  document.getElementById('metric-transfer').textContent = m.transferAccuracy === null ? '—' : `${m.transferAccuracy}%`;
  document.getElementById('metric-hints').textContent = String(m.hintToMasteryRatio);
}

function renderCohortTable() {
  const tbody = document.getElementById('cohort-table-body');
  tbody.innerHTML = '';

  const miniLessons = {
    Calculus: '5-min outer/inner decomposition drill with numerical slope check',
    Probability: 'Natural-frequency tree (10,000-person table) before Bayes formula',
    'Computer Science': 'Loop-invariant table on 1-element & 2-element boundary arrays',
    Physics: 'Limiting-case check (θ = 0° flat vs θ = 90° vertical wall)',
    'Linear Algebra': '2D rotation-then-reflection counterexample demo'
  };

  for (const row of COHORT_BASELINE) {
    const liveMatches = state.history.filter(
      (h) => h.subject === row.subject && h.status === 'divergence'
    ).length;
    const affected = row.studentsAffected + liveMatches;
    const total = row.cohortSize + liveMatches;
    const pct = Math.round((affected / total) * 100);

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${escapeHtml(row.misconception)}</strong></td>
      <td><span class="badge">${escapeHtml(row.subject)}</span></td>
      <td>
        <span class="bar-track" aria-hidden="true"><span class="bar-fill" style="width:${pct}%"></span></span>
        ${pct}% (${affected}/${total})
      </td>
      <td>${row.avgHintsBeforeMastery} tiers</td>
      <td>${row.transferPassRate}%</td>
      <td>${escapeHtml(miniLessons[row.subject] || 'Targeted counterexample workshop')}</td>
    `;
    tbody.appendChild(tr);
  }
}

/* ---------- Modal Dialog (Modern Web Guidance light-dismiss + fallback) ---------- */
function setupReportDialog() {
  const dialog = document.getElementById('report-dialog');
  const openBtn = document.getElementById('open-report-btn');
  const closeBtn = document.getElementById('close-report-btn');
  const preview = document.getElementById('report-preview');
  const copyBtn = document.getElementById('copy-report-btn');
  const downloadMdBtn = document.getElementById('download-md-btn');
  const downloadJsonBtn = document.getElementById('download-json-btn');
  const copyStatus = document.getElementById('copy-status');

  // Mandatory fallback for browsers without <dialog closedby> support
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }

  openBtn.addEventListener('click', () => {
    const md = buildDiagnosticReport({
      history: state.history,
      currentDiagnosis: state.currentDiagnosis
    });
    preview.textContent = md;
    copyStatus.textContent = '';
    dialog.showModal();
  });

  closeBtn.addEventListener('click', () => dialog.close());

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(preview.textContent);
      copyStatus.textContent = 'Copied to clipboard!';
    } catch {
      copyStatus.textContent = 'Clipboard unavailable — use Download .md instead.';
    }
  });

  downloadMdBtn.addEventListener('click', () => {
    triggerDownload('tracemind-diagnostic-brief.md', preview.textContent, 'text/markdown;charset=utf-8');
  });

  downloadJsonBtn.addEventListener('click', () => {
    const payload = JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        metrics: computeSessionMetrics(state.history),
        currentDiagnosis: state.currentDiagnosis,
        history: state.history
      },
      null,
      2
    );
    triggerDownload('tracemind-session.json', payload, 'application/json;charset=utf-8');
  });
}

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/* ---------- Bootstrap ---------- */
function init() {
  setupThemeToggle();
  setupNavigation();
  setupReportDialog();

  document.getElementById('mode-curated-btn').addEventListener('click', () => {
    state.mode = 'curated';
    syncModeUI();
    loadActiveProblem(true);
  });

  document.getElementById('mode-custom-btn').addEventListener('click', () => {
    state.mode = 'custom';
    syncModeUI();
    document.getElementById('trace-input').value = [
      'Start with the equation x² = x.',
      'Divide both sides by x to simplify.',
      'Obviously x = 1 is the only solution.'
    ].join('\n');
    runDiagnosis();
  });

  document.getElementById('load-flawed-btn').addEventListener('click', () => {
    if (state.mode === 'curated') {
      document.getElementById('trace-input').value = getActiveProblem().flawedSample.join('\n');
    } else {
      document.getElementById('trace-input').value = [
        'Start with the equation x² = x.',
        'Divide both sides by x to simplify.',
        'Obviously x = 1 is the only solution.'
      ].join('\n');
    }
    runDiagnosis();
  });

  document.getElementById('load-mastery-btn').addEventListener('click', () => {
    if (state.mode === 'curated') {
      document.getElementById('trace-input').value = getActiveProblem().masterySample.join('\n');
    } else {
      document.getElementById('trace-input').value = [
        'Start with x² = x and subtract x from both sides to get x² - x = 0.',
        'Factor the left-hand side into x(x - 1) = 0 without dividing by a possibly zero variable.',
        'By the zero-product property, either x = 0 or x = 1.',
        'Verify both boundary solutions in the original equation: 0² = 0 and 1² = 1.'
      ].join('\n');
    }
    runDiagnosis();
  });

  document.getElementById('clear-trace-btn').addEventListener('click', () => {
    document.getElementById('trace-input').value = '';
    runDiagnosis();
  });

  document.getElementById('run-xray-btn').addEventListener('click', runDiagnosis);

  document.getElementById('reset-telemetry-btn').addEventListener('click', () => {
    state.history = [];
    saveHistory();
    renderKPIs();
    renderTelemetry();
    renderProblemList();
  });

  syncModeUI();
  loadActiveProblem(true);
  renderKPIs();
}

init();
