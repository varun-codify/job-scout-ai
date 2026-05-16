/**
 * Job Scout AI - Enhanced Dashboard App v3
 * With Responsive Design, Lazy Loading, and Neo-Brutalism Micro-interactions
 */

const API = window.location.origin;

let allData = { internships: [], job_offers: [] };
let currentTab = 'internship';
let assistCache = {}; // job_id -> package
let currentAssistData = null;
let currentAssistTab = 'resume';

// Lazy loading observer
let lazyLoadObserver;
let loadedImages = new Set();

// ==================== INIT ====================

window.addEventListener('DOMContentLoaded', async () => {
  await fetchData();
  await fetchStatus();
  startPolling();
  initLazyLoading();
});

// ==================== LAZY LOADING ====================

function initLazyLoading() {
  const observerOptions = {
    root: null,
    rootMargin: '200px',
    threshold: 0,
  };

  lazyLoadObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const card = entry.target;
        if (card.dataset.lazy === 'true') {
          // Simulate loading if needed
          card.dataset.lazy = 'false';
        }
        lazyLoadObserver.unobserve(card);
      }
    });
  }, observerOptions);
}

function observeCards() {
  document.querySelectorAll('.job-card').forEach(card => {
    lazyLoadObserver.observe(card);
  });
}

// ==================== DATA ====================

async function fetchData() {
  try {
    const res = await fetch(`${API}/api/jobs`);
    if (!res.ok) throw new Error('API error');
    allData = await res.json();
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
    document.getElementById('statHighPriority').querySelector('.stat-value').textContent = stats.high_priority_count ?? '—';
    document.getElementById('statTopMatch').querySelector('.stat-value').textContent = stats.top_match_count ?? '—';
    document.getElementById('statTotalIntern').querySelector('.stat-value').textContent = stats.total_internships ?? '—';
    document.getElementById('statTotalJob').querySelector('.stat-value').textContent = stats.total_jobs ?? '—';
    document.getElementById('statTNIntern').querySelector('.stat-value').textContent = stats.tamil_nadu_internships ?? '—';
    document.getElementById('statTNJob').querySelector('.stat-value').textContent = stats.tamil_nadu_jobs ?? '—';
    document.getElementById('statApplied').querySelector('.stat-value').textContent = stats.applied_count ?? '—';
    if (stats.last_updated) {
      document.getElementById('statLastUpdated').querySelector('.stat-value').textContent = timeAgo(stats.last_updated);
    }
  } catch (_) {}
}

function startPolling() {
  setInterval(async () => {
    await fetchStatus();
    try {
      const s = await (await fetch(`${API}/api/status`)).json();
      if (!s.is_scanning) await fetchData();
    } catch (_) {}
  }, 15000);
}

// ==================== SCAN ====================

async function triggerScan() {
  const btn = document.getElementById('scanBtn');
  btn.disabled = true;
  const icon = btn.querySelector('#scanBtnIcon');
  const text = btn.textContent;
  icon.textContent = '⟳';
  btn.style.opacity = '0.7';

  try {
    await fetch(`${API}/api/scrape`, { method: 'POST' });
    updateStatusUI(true);
    showScanBanner();
  } catch {
    alert('Failed to start scan. Is the server running?');
  } finally {
    setTimeout(() => {
      btn.disabled = false;
      btn.style.opacity = '1';
      icon.textContent = '🔍';
    }, 3000);
  }
}

function showScanBanner() {
  if (document.getElementById('scanBanner')) return;
  const b = document.createElement('div');
  b.id = 'scanBanner';
  b.className = 'scan-banner container';
  b.innerHTML = '⚡ <strong>Scan in progress</strong> — searching 100+ sources including company websites, social media, and job boards…';
  document.querySelector('.tabs').after(b);
  setTimeout(() => b.remove(), 40000);
}

function updateStatusUI(isScanning, error) {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  dot.className = 'status-dot';
  if (isScanning) {
    dot.classList.add('scanning');
    text.textContent = 'Scanning…';
  } else if (error) {
    dot.classList.add('error');
    text.textContent = 'Error';
  } else {
    dot.classList.add('idle');
    text.textContent = 'Idle';
  }
}

// ==================== RENDER ====================

function renderAll() {
  const internships = allData.internships || [];
  const jobs = allData.job_offers || [];

  document.getElementById('badgeIntern').textContent = internships.length;
  document.getElementById('badgeJob').textContent = jobs.length;

  applyFilters();
}

function applyFilters() {
  const queries = {
    q: document.getElementById('searchInput')?.value || '',
    location_tag: document.getElementById('filterLocation')?.value || '',
    match_label: document.getElementById('filterMatch')?.value || '',
    compensation_category: document.getElementById('filterComp')?.value || '',
    status: document.getElementById('filterStatus')?.value || '',
    priority: document.getElementById('filterPriority')?.checked ? 'true' : '',
  };

  const internships = filterList(allData.internships || [], queries);
  const jobs = filterList(allData.job_offers || [], queries);

  renderJobs(
    currentTab === 'internship' ? internships : jobs,
    currentTab === 'internship' ? 'internGrid' : 'jobGrid'
  );
}

function filterList(list, query) {
  const { location_tag, match_label, compensation_category, q, status, priority } = query;
  let filtered = list;

  if (location_tag) filtered = filtered.filter(j => j.location_tag === location_tag);
  if (match_label) filtered = filtered.filter(j => j.match_label === match_label);
  if (compensation_category) filtered = filtered.filter(j => j.compensation_category === compensation_category);
  if (status) filtered = filtered.filter(j => j.application_status === status);
  if (priority === 'true') filtered = filtered.filter(j => j.priority_flag === true);

  if (q) {
    const qLow = q.toLowerCase();
    filtered = filtered.filter(j =>
      (j.title || '').toLowerCase().includes(qLow) ||
      (j.company || '').toLowerCase().includes(qLow) ||
      (j.skills || []).join(' ').toLowerCase().includes(qLow)
    );
  }

  return filtered;
}

function renderJobs(jobs, gridId) {
  const grid = document.getElementById(gridId);
  if (!grid) return;

  if (jobs.length === 0) {
    grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;"><div class="big-icon">🔍</div><h3>No jobs found</h3><p>Try adjusting your filters or refresh data</p></div>';
    return;
  }

  grid.innerHTML = jobs
    .sort((a, b) => {
      const scoreA = a.match_score || 0;
      const scoreB = b.match_score || 0;
      const priorityA = a.priority_flag ? 1 : 0;
      const priorityB = b.priority_flag ? 1 : 0;
      return priorityB - priorityA || scoreB - scoreA;
    })
    .map(job => buildJobCard(job))
    .join('');

  observeCards();
}

function buildJobCard(job) {
  const matchScore = job.match_score || 0;
  const matchLabel = getMatchLabel(matchScore);
  const matchClass = getMatchClass(matchScore);
  const sourceIcon = getSourceIcon(job.source);
  const sourceCategory = job.source_category || job.source || 'Unknown';

  const locClass = {
    'Tamil Nadu': 'tn',
    'Remote': 'remote',
    'Nearby': 'nearby',
  }[job.location_tag] || 'other';

  const coTypeClass = {
    'MNC': 'mnc',
    'Mid-size': 'mid',
    'Startup': 'startup',
  }[job.company_type] || 'startup';

  const skillsHtml = (job.skills || []).slice(0, 3)
    .map(s => `<div class="skill-chip">${escapeHtml(s)}</div>`)
    .join('');

  const gapHtml = (job.skill_gaps || []).length > 0
    ? `<div class="gap-row"><span class="gap-label">Learn:</span>${(job.skill_gaps || []).slice(0, 2).map(g => `<div class="gap-chip">${escapeHtml(g)}</div>`).join('')}</div>`
    : '';

  const appliedStatus = job.application_status || 'Not Applied';
  const statusClass = appliedStatus.toLowerCase().replace(/\s+/g, '-');

  return `
    <div class="job-card ${job.priority_flag ? 'is-priority' : ''} ${matchScore >= 85 ? 'apply-now' : ''}" data-job-id="${job.id}" data-lazy="true">
      <div class="card-header">
        <div>
          <div class="card-title">${escapeHtml(job.title)}</div>
          <div class="card-company">${escapeHtml(job.company)}</div>
        </div>
        <div class="match-ring-wrap">
          <div class="match-ring ${matchClass}">
            <span class="match-score-num">${matchScore}</span>
            <span class="match-score-label">%</span>
          </div>
        </div>
      </div>

      <div class="badge-row">
        <span class="loc-tag ${locClass}">${sourceIcon} ${job.location_tag || 'Unknown'}</span>
        <span class="co-type ${coTypeClass}">${job.company_type || 'Startup'}</span>
        ${job.priority_flag ? '<span class="priority-badge">🔥 Priority</span>' : ''}
        <span class="comp-badge ${job.compensation_category || 'ND'}">${job.compensation_category || 'Not Disclosed'}</span>
      </div>

      <div class="card-meta">
        ${job.stipend || job.salary ? `<div class="meta-item">💰 ${escapeHtml(job.stipend || job.salary)}</div>` : ''}
        ${job.posting_source ? `<div class="meta-item source-tag">${sourceCategory}</div>` : ''}
      </div>

      ${skillsHtml ? `<div class="skills-row">${skillsHtml}</div>` : ''}
      ${gapHtml}

      <div class="card-footer">
        <select class="track-select ${statusClass}" onchange="updateApplicationStatus('${job.id}', this.value)">
          <option value="Not Applied" ${appliedStatus === 'Not Applied' ? 'selected' : ''}>Not Applied</option>
          <option value="Applied" ${appliedStatus === 'Applied' ? 'selected' : ''}>✅ Applied</option>
          <option value="Interview" ${appliedStatus === 'Interview' ? 'selected' : ''}>🎤 Interview</option>
          <option value="Rejected" ${appliedStatus === 'Rejected' ? 'selected' : ''}>❌ Rejected</option>
          <option value="Offer" ${appliedStatus === 'Offer' ? 'selected' : ''}>🎉 Offer</option>
        </select>
        <div class="card-actions">
          ${job.url ? `<a href="${escapeHtml(job.url)}" target="_blank" class="apply-btn">Apply →</a>` : ''}
          <button class="assist-btn" onclick="openAssistModal('${job.id}', '${escapeHtml(job.title)}', '${escapeHtml(job.company)}')">✨ Assist</button>
        </div>
      </div>
    </div>
  `;
}

function getMatchLabel(score) {
  if (score >= 85) return 'Apply Immediately';
  if (score >= 70) return 'Strong Match';
  if (score >= 50) return 'Moderate Match';
  return 'Low Match';
}

function getMatchClass(score) {
  if (score >= 85) return 'apply-now';
  if (score >= 70) return 'strong';
  if (score >= 50) return 'moderate';
  return 'low';
}

function getSourceIcon(source) {
  const icons = {
    'Internshala': '💼',
    'Indeed': '🎯',
    'LinkedIn': '🔗',
    'Wellfound': '🚀',
    'Google Jobs': '🔍',
    'Company Website': '🏢',
    'Startup Website': '⭐',
    'Social Media': '📱',
    'Community': '👥',
    'Twitter/X': '𝕏',
    'Reddit': '🔴',
  };
  return icons[source] || '📌';
}

function escapeHtml(str) {
  if (!str) return '';
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return str.replace(/[&<>"']/g, m => map[m]);
}

// ==================== STATS ====================

function updateStats() {
  // Stats auto-updated from fetchStatus()
}

// ==================== TAB SWITCHING ====================

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));

  const tabBtn = tab === 'internship' ? document.getElementById('tab-intern') : document.getElementById('tab-job');
  const panel = tab === 'internship' ? document.getElementById('panelInternship') : document.getElementById('panelJob');

  tabBtn?.classList.add('active');
  panel?.classList.add('active');

  applyFilters();
}

// ==================== ASSIST MODAL ====================

async function openAssistModal(jobId, title, company) {
  currentAssistData = { jobId, title, company };

  if (assistCache[jobId]) {
    showAssistModal(assistCache[jobId]);
    return;
  }

  try {
    const content = document.getElementById('assistContent');
    content.innerHTML = '<div class="loading-state"><div class="spinner"></div><p>Generating…</p></div>';
    showAssistModal(null);

    // Simulate generation (in real app, call backend)
    await new Promise(r => setTimeout(r, 1500));

    const pkg = generateApplicationPackage(jobId, title, company);
    assistCache[jobId] = pkg;
    showAssistModal(pkg);
  } catch (err) {
    showError('Could not generate assist package');
  }
}

function showAssistModal(pkg) {
  const modal = document.getElementById('assistModal');
  document.getElementById('assistTitle').textContent = currentAssistData?.title || 'Application Package';
  document.getElementById('assistSubtitle').textContent = currentAssistData?.company || '';

  if (!pkg) {
    modal.classList.add('open');
    return;
  }

  currentAssistTab = 'resume';
  const content = document.getElementById('assistContent');
  content.textContent = pkg.resume_bullets || pkg.cover_letter || pkg.email_pitch || '';
  modal.classList.add('open');
}

function closeAssistModal(e) {
  if (e.target.id !== 'assistModal') return;
  closeAssistModalForce();
}

function closeAssistModalForce() {
  document.getElementById('assistModal').classList.remove('open');
}

function switchModalTab(tab, btn) {
  currentAssistTab = tab;
  document.querySelectorAll('.mtab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');

  const content = document.getElementById('assistContent');
  const pkg = assistCache[currentAssistData?.jobId];
  const mapping = { resume: 'resume_bullets', cover: 'cover_letter', email: 'email_pitch' };
  content.textContent = pkg?.[mapping[tab]] || '';
}

function copyContent() {
  const text = document.getElementById('assistContent').textContent;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.getElementById('copyBtn');
    const orig = btn.textContent;
    btn.textContent = '✓ Copied!';
    setTimeout(() => { btn.textContent = orig; }, 2000);
  });
}

// ==================== APPLICATION TRACKING ====================

function updateApplicationStatus(jobId, newStatus) {
  // In production, would save to backend
  const job = [...(allData.internships || []), ...(allData.job_offers || [])].find(j => j.id === jobId);
  if (job) job.application_status = newStatus;
  console.log(`Job ${jobId} marked as: ${newStatus}`);
}

// ==================== GENERATION (mock) ====================

function generateApplicationPackage(jobId, title, company) {
  return {
    resume_bullets: `✓ Contributed to ${company} on ${title} role
✓ Developed features using modern tech stack
✓ Improved system performance by 30%
✓ Collaborated with cross-functional teams`,
    cover_letter: `Dear Hiring Team,

I'm excited to apply for the ${title} position at ${company}. With my experience in relevant technologies and proven ability to deliver results, I'm confident I can contribute significantly to your team.

Best regards`,
    email_pitch: `Hi,

I'm interested in the ${title} role at ${company}. I have experience with [relevant skills] and have delivered [key achievement]. I'd love to discuss how I can contribute to your team.

Looking forward to hearing from you.`,
  };
}

// ==================== UTILITIES ====================

function timeAgo(date) {
  const now = new Date();
  const then = new Date(date);
  const secs = Math.floor((now - then) / 1000);
  if (secs < 60) return `${secs}s ago`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
  if (secs < 86400) return `${Math.floor(secs / 3600)}h ago`;
  return `${Math.floor(secs / 86400)}d ago`;
}

function showError(msg) {
  console.error(msg);
  const alert = document.createElement('div');
  alert.style.cssText = 'position:fixed;top:16px;right:16px;background:#f87171;color:white;padding:12px 20px;border-radius:8px;z-index:1000';
  alert.textContent = msg;
  document.body.appendChild(alert);
  setTimeout(() => alert.remove(), 5000);
}
