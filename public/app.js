/**
 * Job Scout AI — Premium Dashboard v6
 * Sidebar navigation, smart filters, 3-tab job panels
 */

const API = window.location.origin;

let allData = { internships: [], job_offers: [], freelance_gigs: [] };
let currentTab = 'internship';
let assistCache = {};
let currentAssistData = null;
let currentAssistTab = 'resume';
let currentAssistIsFreelance = false;

// ==================== THEME ====================

function initTheme() {
  const saved = localStorage.getItem('jsa-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('jsa-theme', next);
  updateThemeIcon(next);
}

function updateThemeIcon(theme) {
  const icon = document.getElementById('themeIcon');
  if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
}

// Apply theme immediately (before DOMContentLoaded to prevent flash)
initTheme();

// ==================== INIT ====================

window.addEventListener('DOMContentLoaded', async () => {
  await fetchData();
  await fetchStatus();
  startPolling();
  updateFreelanceFiltersVisibility();
});

// ==================== DATA ====================

async function fetchData() {
  try {
    const res = await fetch(`${API}/api/jobs`);
    if (!res.ok) throw new Error('API error');
    allData = await res.json();
    if (!allData.freelance_gigs) allData.freelance_gigs = [];
    renderAll();
    updateStats();
  } catch (err) {
    showError('Could not load jobs. Is the server running?');
  }
}

async function fetchStatus() {
  try {
    const stats = await (await fetch(`${API}/api/stats`)).json();
    updateStatusUI(stats.is_scanning, stats.last_error);
    setStat('statHighPriority', stats.high_priority_count);
    setStat('statTopMatch', stats.top_match_count);
    setStat('statTotalIntern', stats.total_internships);
    setStat('statTotalJob', stats.total_jobs);
    setStat('statTotalFreelance', stats.total_freelance);
    setStat('statTNIntern', stats.tamil_nadu_internships);
    setStat('statTNJob', stats.tamil_nadu_jobs);
    setStat('statApplied', stats.applied_count);
    if (stats.last_updated) {
      setStat('statLastUpdated', timeAgo(stats.last_updated));
    }
  } catch (_) {}
}

function setStat(id, value) {
  const el = document.getElementById(id);
  if (el) {
    const valEl = el.querySelector('.stat-value');
    if (valEl) valEl.textContent = value ?? '—';
  }
}

function startPolling() {
  setInterval(async () => {
    await fetchStatus();
    try {
      const s = await (await fetch(`${API}/api/status`)).json();
      if (!s.is_scanning) await fetchData();
    } catch (_) {}
  }, 10000);
}

// ==================== NAVIGATION ====================

function navigateTo(section) {
  // Update sidebar active state
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const navEl = document.getElementById('nav-' + (section === 'dashboard' ? 'dashboard' : section === 'internship' ? 'intern' : section));
  if (navEl) navEl.classList.add('active');

  // Update page title
  const titles = {
    dashboard: 'Dashboard',
    internship: 'Internships',
    job: 'Job Offers',
    freelance: 'Freelance Gigs'
  };
  document.getElementById('pageTitle').textContent = titles[section] || 'Dashboard';

  if (section === 'dashboard') {
    // Show all, switch to default tab
    document.getElementById('filterCategory').value = '';
    switchTab('internship');
  } else {
    switchTab(section);
  }
  applyFilters();
}

function quickFilter(type) {
  if (type === 'priority') {
    document.getElementById('filterPriority').checked = true;
  } else if (type === 'tn') {
    document.getElementById('filterLocation').value = 'Tamil Nadu';
  }
  applyFilters();
}

// ==================== SCAN ====================

async function triggerScan() {
  const btn = document.getElementById('scanBtn');
  btn.disabled = true;
  btn.innerHTML = '⟳ Scanning…';
  try {
    await fetch(`${API}/api/scrape`, { method: 'POST' });
    updateStatusUI(true);
    showScanBanner();
  } catch {
    alert('Failed to start scan.');
  } finally {
    setTimeout(() => { btn.disabled = false; btn.innerHTML = '🔍 Scan Now'; }, 3000);
  }
}

function showScanBanner() {
  if (document.getElementById('scanBanner')) return;
  const b = document.createElement('div');
  b.id = 'scanBanner'; b.className = 'scan-banner';
  b.innerHTML = '⚡ <strong>Scan in progress</strong> — searching Internshala, LinkedIn, Indeed, Upwork, Fiverr and more…';
  document.querySelector('.tab-bar').before(b);
  setTimeout(() => b.remove(), 45000);
}

function updateStatusUI(isScanning, error) {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  dot.className = 'scan-dot';
  if (isScanning) { dot.classList.add('scanning'); text.textContent = 'Scanning…'; }
  else if (error) { dot.classList.add('error'); text.textContent = 'Error'; }
  else { dot.classList.add('idle'); text.textContent = 'Idle'; }
}

// ==================== RENDER ====================

function renderAll() {
  const categoryFilter = document.getElementById('filterCategory').value;
  const filteredIntern = (categoryFilter === 'job' || categoryFilter === 'freelance') ? [] : applyLocalFilters(allData.internships || []);
  const filteredJobs = (categoryFilter === 'internship' || categoryFilter === 'freelance') ? [] : applyLocalFilters(allData.job_offers || []);
  const filteredFreelance = (categoryFilter === 'internship' || categoryFilter === 'job') ? [] : applyLocalFilters(allData.freelance_gigs || [], true);

  renderGrid('internGrid', filteredIntern);
  renderGrid('jobGrid', filteredJobs);
  renderGrid('freelanceGrid', filteredFreelance, true);

  document.getElementById('badgeIntern').textContent = filteredIntern.length;
  document.getElementById('badgeJob').textContent = filteredJobs.length;
  document.getElementById('badgeFreelance').textContent = filteredFreelance.length;

  // Sidebar badges
  const sbi = document.getElementById('sidebarBadgeIntern');
  const sbj = document.getElementById('sidebarBadgeJob');
  const sbf = document.getElementById('sidebarBadgeFreelance');
  if (sbi) sbi.textContent = filteredIntern.length;
  if (sbj) sbj.textContent = filteredJobs.length;
  if (sbf) sbf.textContent = filteredFreelance.length;
}

function applyFilters() {
  renderAll();
  updateFreelanceFiltersVisibility();
}

function applyLocalFilters(list, isFreelance = false) {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  const loc = document.getElementById('filterLocation').value;
  const comp = document.getElementById('filterComp').value;
  const matchLabel = document.getElementById('filterMatch').value;
  const status = document.getElementById('filterStatus').value;
  const priorityOnly = document.getElementById('filterPriority').checked;
  const freelanceCat = document.getElementById('filterFreelanceCat').value;
  const budgetCat = document.getElementById('filterBudget').value;
  const projectType = document.getElementById('filterProjectType').value;
  const skillFilter = document.getElementById('filterSkill').value;

  return list.filter(j => {
    if (loc && j.location_tag !== loc) return false;
    if (matchLabel && j.match_label !== matchLabel) return false;
    if (status && j.application_status !== status) return false;
    if (priorityOnly && !j.priority_flag) return false;
    if (comp && !isFreelance && j.compensation_category !== comp) return false;
    if (comp && isFreelance && j.budget_category !== comp) return false;
    if (isFreelance) {
      if (freelanceCat && j.freelance_category !== freelanceCat) return false;
      if (budgetCat && j.budget_category !== budgetCat) return false;
      if (projectType && j.project_type !== projectType) return false;
      if (skillFilter) {
        const skills = (j.skills_required || []).map(s => s.toLowerCase());
        if (!skills.some(s => s.includes(skillFilter.toLowerCase()))) return false;
      }
    }
    if (q) {
      const hay = [j.title, j.company || j.client, ...(j.skills || j.skills_required || []), ...(j.skill_gap || []), j.budget || ''].join(' ').toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function updateStats() {
  const intern = allData.internships || [];
  const jobs = allData.job_offers || [];
  const freelance = allData.freelance_gigs || [];
  const all = [...intern, ...jobs, ...freelance];
  setStat('statTotalIntern', intern.length);
  setStat('statTotalJob', jobs.length);
  setStat('statTotalFreelance', freelance.length);
  setStat('statTNIntern', intern.filter(j => j.location_tag === 'Tamil Nadu').length);
  setStat('statTNJob', jobs.filter(j => j.location_tag === 'Tamil Nadu').length);
  setStat('statHighPriority', all.filter(j => j.priority_flag).length);
  setStat('statTopMatch', all.filter(j => (j.match_score || 0) >= 70).length);
  setStat('statApplied', all.filter(j => j.application_status && j.application_status !== 'Not Applied').length);
  if (allData.last_updated) setStat('statLastUpdated', timeAgo(allData.last_updated));
}

function renderGrid(gridId, jobs, isFreelance = false) {
  const grid = document.getElementById(gridId);
  if (!jobs || jobs.length === 0) {
    grid.innerHTML = `<div class="empty-state"><h3>No listings found</h3><p>Try adjusting filters or click <strong>Scan Now</strong>.</p></div>`;
    return;
  }
  grid.innerHTML = jobs.map(job => isFreelance ? buildFreelanceCard(job) : buildCard(job)).join('');
}

// ==================== JOB CARD ====================

function buildCard(job) {
  const score = job.match_score ?? 0;
  const label = job.match_label || 'Low Match';
  const ringClass = label === 'Apply Immediately' ? 'apply-now' : label === 'Strong Match' ? 'strong' : label === 'Moderate Match' ? 'moderate' : 'low';
  const cardClass = job.priority_flag ? 'is-priority' : (label === 'Apply Immediately' ? 'apply-now' : '');
  const locTag = buildLocTag(job.location_tag);
  const coTypeHtml = buildCoType(job.company_type);
  const compCat = job.compensation_category || 'Not Disclosed';
  const compShort = compCat === 'Not Disclosed' ? 'ND' : compCat;
  const comp = job.stipend || job.salary || 'Not Disclosed';
  const skills = (job.skills || []).slice(0, 5).map(s => `<span class="skill-chip">${escHtml(s)}</span>`).join('');
  const gapHtml = buildGapRow(job.skill_gap || []);
  const posted = job.posted_date ? formatDate(job.posted_date) : '';
  const trackClass = getTrackClass(job.application_status);
  const assistHtml = job.priority_flag ? `<button class="assist-btn" onclick="openAssistModal('${escHtml(job.id)}')">✨ Assist</button>` : '';

  return `
  <div class="job-card ${cardClass}" id="card-${escHtml(job.id)}">
    <div class="card-header">
      <div style="flex:1;min-width:0">
        <div class="card-title">${escHtml(job.title || 'Untitled')}</div>
        <div class="card-company">🏢 ${escHtml(job.company || '—')}</div>
      </div>
      <div class="match-ring ${ringClass}" title="${escHtml(label)}">
        <span class="match-score-num">${score}</span>
      </div>
    </div>
    <div class="badge-row">
      ${locTag}${coTypeHtml}
      ${job.priority_flag ? '<span class="priority-badge">🔥 Priority</span>' : ''}
      <span class="comp-badge ${compShort}">${compCat === 'Not Disclosed' ? '❓ N/A' : `💰 ${escHtml(comp)}`}</span>
    </div>
    <div class="card-meta">
      <span class="meta-item">📍 ${escHtml(job.location || 'Unknown')}</span>
      ${posted ? `<span class="meta-item">📅 ${posted}</span>` : ''}
      <span class="meta-item" style="color:${getMatchColor(label)};font-weight:600">${getLabelIcon(label)} ${escHtml(label)}</span>
    </div>
    ${skills ? `<div class="skills-row">${skills}</div>` : ''}
    ${gapHtml}
    <div class="card-footer">
      <select class="track-select ${trackClass}" onchange="updateStatus('${escHtml(job.id)}', this)">
        <option ${job.application_status === 'Not Applied' ? 'selected' : ''}>Not Applied</option>
        <option ${job.application_status === 'Applied' ? 'selected' : ''}>Applied</option>
        <option ${job.application_status === 'Interview' ? 'selected' : ''}>Interview</option>
        <option ${job.application_status === 'Rejected' ? 'selected' : ''}>Rejected</option>
        <option ${job.application_status === 'Offer' ? 'selected' : ''}>Offer</option>
      </select>
      <div class="card-actions">
        ${assistHtml}
        <a class="apply-btn" href="${escHtml(job.url || '#')}" target="_blank" rel="noopener">Apply →</a>
      </div>
    </div>
  </div>`;
}

// ==================== FREELANCE CARD ====================

function buildFreelanceCard(gig) {
  const score = gig.match_score ?? 0;
  const label = gig.match_label || 'Low Match';
  const ringClass = label === 'Apply Immediately' ? 'apply-now' : label === 'Strong Match' ? 'strong' : label === 'Moderate Match' ? 'moderate' : 'low';
  const cardClass = `freelance-card ${gig.priority_flag ? 'is-priority' : ''}`;
  const locTag = buildLocTag(gig.location_tag);
  const budgetCat = gig.budget_category || 'Not Disclosed';
  const budget = gig.budget || 'Not Disclosed';
  const budgetBadge = budgetCat === 'Not Disclosed'
    ? '<span class="budget-badge nd">❓ Budget N/A</span>'
    : `<span class="budget-badge ${budgetCat.toLowerCase()}">💰 ${budgetCat} · ${escHtml(budget)}</span>`;
  const catBadge = buildFreelanceCatBadge(gig.freelance_category);
  const typeBadge = buildProjectTypeBadge(gig.project_type);
  const skills = (gig.skills_required || []).slice(0, 6).map(s => `<span class="skill-chip">${escHtml(s)}</span>`).join('');
  const gapHtml = buildGapRow(gig.skill_gap || []);
  const posted = gig.posted_date ? formatDate(gig.posted_date) : '';
  const trackClass = getTrackClass(gig.application_status);
  const assistHtml = gig.priority_flag ? `<button class="assist-btn" onclick="openAssistModal('${escHtml(gig.id)}', true)">✨ Assist</button>` : '';
  const expBadge = gig.experience ? `<span class="exp-badge ${(gig.experience || '').toLowerCase()}">${getExpIcon(gig.experience)} ${escHtml(gig.experience)}</span>` : '';

  return `
  <div class="job-card ${cardClass}" id="card-${escHtml(gig.id)}">
    <div class="card-header">
      <div style="flex:1;min-width:0">
        <div class="card-title">${escHtml(gig.title || 'Untitled Gig')}</div>
        <div class="card-company">👤 ${escHtml(gig.client || '—')}</div>
      </div>
      <div class="match-ring ${ringClass}" title="${escHtml(label)}">
        <span class="match-score-num">${score}</span>
      </div>
    </div>
    <div class="badge-row">${catBadge}${typeBadge}${expBadge}${locTag}${gig.priority_flag ? '<span class="priority-badge">🔥 Priority</span>' : ''}</div>
    <div class="badge-row">${budgetBadge}<span class="source-badge">📡 ${escHtml(gig.source || 'Unknown')}</span></div>
    <div class="card-meta">
      <span class="meta-item">📍 ${escHtml(gig.location || 'Remote')}</span>
      ${posted ? `<span class="meta-item">📅 ${posted}</span>` : ''}
      <span class="meta-item" style="color:${getMatchColor(label)};font-weight:600">${getLabelIcon(label)} ${escHtml(label)}</span>
    </div>
    ${skills ? `<div class="skills-row">${skills}</div>` : ''}
    ${gapHtml}
    <div class="card-footer">
      <select class="track-select ${trackClass}" onchange="updateStatus('${escHtml(gig.id)}', this)">
        <option ${gig.application_status === 'Not Applied' ? 'selected' : ''}>Not Applied</option>
        <option ${gig.application_status === 'Applied' ? 'selected' : ''}>Applied</option>
        <option ${gig.application_status === 'Interview' ? 'selected' : ''}>Interview</option>
        <option ${gig.application_status === 'Rejected' ? 'selected' : ''}>Rejected</option>
        <option ${gig.application_status === 'Offer' ? 'selected' : ''}>Offer</option>
      </select>
      <div class="card-actions">
        ${assistHtml}
        <a class="apply-btn freelance-apply" href="${escHtml(gig.url || '#')}" target="_blank" rel="noopener">Bid →</a>
      </div>
    </div>
  </div>`;
}

// ==================== BADGE BUILDERS ====================

function buildFreelanceCatBadge(cat) {
  const m = { 'Design': ['design', '🎨 Design'], 'Development': ['dev', '💻 Development'], 'Mixed': ['mixed', '🔀 Mixed'] };
  const [cls, label] = m[cat] || ['mixed', cat || 'Mixed'];
  return `<span class="freelance-cat-badge ${cls}">${label}</span>`;
}

function buildProjectTypeBadge(type) {
  if (type === 'Long-term') return '<span class="project-type-badge long-term">🔄 Long-term</span>';
  return '<span class="project-type-badge one-time">⚡ One-time</span>';
}

function getExpIcon(exp) {
  if (exp === 'Expert') return '🏆';
  if (exp === 'Intermediate') return '📈';
  return '🌱';
}

function buildGapRow(gap) {
  if (!gap || gap.length === 0) return '';
  const chips = gap.slice(0, 4).map(s => `<span class="gap-chip">${escHtml(s)}</span>`).join('');
  return `<div class="gap-row"><span class="gap-label">⚠ Gap:</span>${chips}</div>`;
}

function buildLocTag(tag) {
  const m = { 'Tamil Nadu': ['tn','📍 Tamil Nadu'], 'Remote': ['remote','🌐 Remote'], 'Nearby': ['nearby','📌 Nearby'], 'Other': ['other','🗺️ Other'] };
  const [cls, label] = m[tag] || ['other', tag || 'Other'];
  return `<span class="loc-tag ${cls}">${label}</span>`;
}

function buildCoType(type) {
  const m = { 'MNC': ['mnc','MNC'], 'Mid-size': ['mid','Mid-size'], 'Startup': ['startup','Startup'], 'Freelance Client': ['freelance-client','Freelance'] };
  const [cls, label] = m[type] || ['startup','Startup'];
  return `<span class="co-type ${cls}">${label}</span>`;
}

function getMatchColor(label) {
  if (label === 'Apply Immediately') return 'var(--teal)';
  if (label === 'Strong Match') return 'var(--accent)';
  if (label === 'Moderate Match') return 'var(--gold)';
  return 'var(--text-dim)';
}

function getLabelIcon(label) {
  if (label === 'Apply Immediately') return '🚀';
  if (label === 'Strong Match') return '⭐';
  if (label === 'Moderate Match') return '👍';
  return '🔸';
}

function getTrackClass(status) {
  if (status === 'Applied') return 'applied';
  if (status === 'Interview') return 'interview';
  if (status === 'Rejected') return 'rejected';
  if (status === 'Offer') return 'offer';
  return '';
}

// ==================== FREELANCE FILTER VISIBILITY ====================

function updateFreelanceFiltersVisibility() {
  const filters = document.getElementById('freelanceFilters');
  const categoryFilter = document.getElementById('filterCategory').value;
  if (filters) {
    filters.style.display = (currentTab === 'freelance' || categoryFilter === 'freelance') ? 'flex' : 'none';
  }
}

// ==================== TRACKING ====================

async function updateStatus(jobId, selectEl) {
  const status = selectEl.value;
  try {
    const res = await fetch(`${API}/api/jobs/${jobId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) throw new Error('Failed');
    ['internships', 'job_offers', 'freelance_gigs'].forEach(key => {
      const job = (allData[key] || []).find(j => j.id === jobId);
      if (job) job.application_status = status;
    });
    selectEl.className = `track-select ${getTrackClass(status)}`;
    updateStats();
  } catch {
    alert('Failed to update status.');
    selectEl.value = 'Not Applied';
  }
}

// ==================== ASSIST MODAL ====================

async function openAssistModal(jobId, isFreelance = false) {
  const modal = document.getElementById('assistModal');
  modal.classList.add('open');
  currentAssistIsFreelance = isFreelance;
  const allItems = [...(allData.internships || []), ...(allData.job_offers || []), ...(allData.freelance_gigs || [])];
  const job = allItems.find(j => j.id === jobId);
  if (job) {
    document.getElementById('assistTitle').textContent = `✨ ${isFreelance ? 'Freelance Proposal' : 'Application Package'}`;
    document.getElementById('assistSubtitle').textContent = `${job.title} @ ${isFreelance ? (job.client || '—') : (job.company || '—')}`;
  }
  document.getElementById('modalCoverLabel').textContent = isFreelance ? 'Proposal' : 'Cover Letter';
  document.getElementById('modalEmailLabel').textContent = isFreelance ? 'Bid Message' : 'Email Pitch';
  document.getElementById('modalPortfolioTab').style.display = isFreelance ? 'inline-flex' : 'none';
  switchModalTab('resume', document.querySelector('.mtab'));
  if (assistCache[jobId]) { currentAssistData = assistCache[jobId]; renderAssistContent(); return; }
  document.getElementById('assistContent').innerHTML = `<div class="loading-state"><div class="spinner"></div><p>Generating…</p></div>`;
  try {
    const res = await fetch(`${API}/api/jobs/${jobId}/assist`);
    if (!res.ok) { const err = await res.json(); document.getElementById('assistContent').textContent = `⚠️ ${err.error}`; return; }
    const data = await res.json();
    assistCache[jobId] = data;
    currentAssistData = data;
    renderAssistContent();
  } catch (e) { document.getElementById('assistContent').textContent = 'Error fetching package.'; }
}

function renderAssistContent() {
  if (!currentAssistData) return;
  const el = document.getElementById('assistContent');
  if (currentAssistTab === 'resume') {
    const bullets = currentAssistData.resume_bullets || [];
    el.innerHTML = `<ul>${bullets.map(b => `<li>${escHtml(b)}</li>`).join('')}</ul>`;
  } else if (currentAssistTab === 'cover') { el.textContent = currentAssistData.cover_letter || ''; }
  else if (currentAssistTab === 'portfolio') { el.textContent = currentAssistData.portfolio_pitch || ''; }
  else { el.textContent = currentAssistData.email_pitch || ''; }
}

function switchModalTab(tab, btnEl) {
  currentAssistTab = tab;
  document.querySelectorAll('.mtab').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  renderAssistContent();
}

function closeAssistModal(e) { if (e.target === document.getElementById('assistModal')) closeAssistModalForce(); }
function closeAssistModalForce() { document.getElementById('assistModal').classList.remove('open'); }

function copyContent() {
  const content = document.getElementById('assistContent');
  navigator.clipboard.writeText(content.innerText || content.textContent).then(() => {
    const btn = document.getElementById('copyBtn');
    btn.textContent = '✅ Copied!';
    setTimeout(() => btn.textContent = '📋 Copy to Clipboard', 2000);
  });
}

// ==================== TABS ====================

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
  if (tab === 'internship') {
    document.getElementById('tab-intern').classList.add('active');
    document.getElementById('panelInternship').classList.add('active');
  } else if (tab === 'job') {
    document.getElementById('tab-job').classList.add('active');
    document.getElementById('panelJob').classList.add('active');
  } else if (tab === 'freelance') {
    document.getElementById('tab-freelance').classList.add('active');
    document.getElementById('panelFreelance').classList.add('active');
  }
  updateFreelanceFiltersVisibility();
}

// ==================== UTILS ====================

function showError(msg) {
  ['internGrid', 'jobGrid', 'freelanceGrid'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = `<div class="empty-state"><h3>Error</h3><p>${escHtml(msg)}</p></div>`;
  });
}

function escHtml(s) {
  if (!s) return '';
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function timeAgo(isoStr) {
  const diff = Date.now() - new Date(isoStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (mins < 1440) return `${Math.floor(mins/60)}h ago`;
  return `${Math.floor(mins/1440)}d ago`;
}

function formatDate(d) {
  try { return new Date(d).toLocaleDateString('en-IN', { day:'numeric', month:'short' }); }
  catch { return d; }
}
