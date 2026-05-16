/**
 * Job Scout AI - Express REST API Server v4
 * Enhanced with Freelance Integration, Extended Sources, and Unified Filtering
 */

const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const path = require('path');
const db = require('./scraper/database');
const { runScrape } = require('./scraper/index');
const { runExtendedScrape } = require('./scraper/extended-sources');
const { runFreelanceScrape } = require('./scraper/freelance-scraper');
const { generateApplicationPackage } = require('./intelligence/generator');
const { USER_PROFILE } = require('./intelligence/profile');
const { scoreJob, isPriorityJob, enhancedRankScore } = require('./intelligence/scorer');
const { classifyCompanyType, isSpam, getCompanyContext } = require('./intelligence/classifier');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ==================== STATE ====================
let isScanning = false;
let lastScanError = null;
let lastStableData = null;

try {
  lastStableData = db.load();
} catch (_) {
  lastStableData = null;
}

// ==================== HELPERS ====================

function filterList(list, query) {
  const { location_tag, source, compensation, q, match_label, priority, status,
          budget_category, project_type, freelance_category, skill } = query;
  let filtered = list;
  if (location_tag) filtered = filtered.filter(j => j.location_tag === location_tag);
  if (source) filtered = filtered.filter(j => j.source === source);
  if (compensation) filtered = filtered.filter(j => j.compensation_category === compensation);
  if (match_label) filtered = filtered.filter(j => j.match_label === match_label);
  if (priority === 'true') filtered = filtered.filter(j => j.priority_flag === true);
  if (status) filtered = filtered.filter(j => j.application_status === status);

  // Freelance-specific filters
  if (budget_category) filtered = filtered.filter(j => j.budget_category === budget_category);
  if (project_type) filtered = filtered.filter(j => j.project_type === project_type);
  if (freelance_category) filtered = filtered.filter(j => j.freelance_category === freelance_category);

  // Skill-based filter
  if (skill) {
    const skillLow = skill.toLowerCase();
    filtered = filtered.filter(j => {
      const skills = (j.skills || j.skills_required || []).map(s => s.toLowerCase());
      return skills.some(s => s.includes(skillLow));
    });
  }

  if (q) {
    const qLow = q.toLowerCase();
    filtered = filtered.filter(j =>
      (j.title || '').toLowerCase().includes(qLow) ||
      (j.company || j.client || '').toLowerCase().includes(qLow) ||
      (j.skills || j.skills_required || []).join(' ').toLowerCase().includes(qLow)
    );
  }
  return filtered;
}

// ==================== API ROUTES ====================

// Get all jobs (with optional filters)
app.get('/api/jobs', (req, res) => {
  try {
    const data = (isScanning && lastStableData) ? lastStableData : db.load();
    const { category } = req.query;
    let internships = filterList(data.internships || [], req.query);
    let job_offers = filterList(data.job_offers || [], req.query);
    let freelance_gigs = filterList(data.freelance_gigs || [], req.query);

    // Category filter
    const result = {
      last_updated: data.last_updated,
      internships: (category === 'job' || category === 'freelance') ? [] : internships,
      job_offers: (category === 'internship' || category === 'freelance') ? [] : job_offers,
      freelance_gigs: (category === 'internship' || category === 'job') ? [] : freelance_gigs,
    };

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get stats
app.get('/api/stats', (req, res) => {
  try {
    const stats = db.getStats();
    res.json({ ...stats, is_scanning: isScanning, last_error: lastScanError });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Manually trigger scrape
app.post('/api/scrape', async (req, res) => {
  if (isScanning) {
    return res.status(409).json({ message: 'Scrape already in progress' });
  }
  res.json({ message: 'Scrape started' });
  triggerScrape();
});

// Scan status
app.get('/api/status', (req, res) => {
  res.json({ is_scanning: isScanning, last_error: lastScanError });
});

// ==================== TRACKING ====================

// Update application status for a job
app.patch('/api/jobs/:id/status', (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const VALID = ['Not Applied', 'Applied', 'Interview', 'Rejected', 'Offer'];
    if (!VALID.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID.join(', ')}` });
    }

    const data = db.load();
    let updated = false;

    ['internships', 'job_offers', 'freelance_gigs'].forEach(key => {
      const idx = (data[key] || []).findIndex(j => j.id === id);
      if (idx !== -1) {
        data[key][idx].application_status = status;
        updated = true;
      }
    });

    if (!updated) return res.status(404).json({ error: 'Job not found' });
    db.save(data);
    res.json({ success: true, id, status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== APPLICATION ASSISTANCE ====================

// Generate application package for a job
app.get('/api/jobs/:id/assist', (req, res) => {
  try {
    const { id } = req.params;
    const data = db.load();
    const job = [
      ...(data.internships || []),
      ...(data.job_offers || []),
      ...(data.freelance_gigs || []),
    ].find(j => j.id === id);

    if (!job) return res.status(404).json({ error: 'Job not found' });
    if (!job.priority_flag) {
      return res.status(403).json({ error: 'Application assistance is only available for high-priority items.' });
    }

    const pkg = generateApplicationPackage(job);
    res.json({ job_id: id, job_title: job.title, company: job.company || job.client, ...pkg });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==================== PROFILE ====================

app.get('/api/profile', (req, res) => {
  res.json({
    name: USER_PROFILE.name,
    target_roles: USER_PROFILE.target_roles,
    skills: USER_PROFILE.skills,
    experience_level: USER_PROFILE.experience_level,
  });
});

// ==================== SCRAPE TRIGGER ====================

async function triggerScrape() {
  if (isScanning) return;
  isScanning = true;
  lastScanError = null;
  console.log('[Server] Triggering comprehensive scrape...');
  
  try {
    const previousData = db.load();
    const previousFreelance = previousData.freelance_gigs || [];

    let allJobs = {
      internships: [],
      job_offers: [],
      freelance_gigs: [],
    };

    // Run standard scraper
    console.log('[Server] Running standard job board scraper...');
    try {
      await runScrape();
      const standardData = db.load();
      allJobs.internships.push(...(standardData.internships || []));
      allJobs.job_offers.push(...(standardData.job_offers || []));
    } catch (err) {
      console.error('[Server] Standard scraper error:', err.message);
    }

    // Run extended sources scraper
    console.log('[Server] Running extended sources scraper...');
    try {
      const extendedResults = await runExtendedScrape();
      extendedResults.forEach(job => {
        if (job.category === 'internship') {
          allJobs.internships.push(job);
        } else {
          allJobs.job_offers.push(job);
        }
      });
    } catch (err) {
      console.error('[Server] Extended scraper error:', err.message);
    }

    // Run freelance scraper
    console.log('[Server] Running freelance gig scraper...');
    try {
      const freelanceResults = await runFreelanceScrape();
      // Enrich freelance gigs with intelligence
      const enrichedFreelance = freelanceResults
        .filter(g => !isSpam(g))
        .map(gig => {
          const company_type = classifyCompanyType(gig.client, true);
          const company_context = getCompanyContext(gig.client, company_type);
          const scored = scoreJob({ ...gig, company_type });
          const priority_flag = isPriorityJob(scored);
          return {
            ...scored,
            company_type,
            company_context,
            priority_flag,
            application_status: 'Not Applied',
          };
        });

      // Sort by enhanced rank
      enrichedFreelance.sort((a, b) => enhancedRankScore(b) - enhancedRankScore(a));

      if (enrichedFreelance.length > 0) {
        allJobs.freelance_gigs.push(...enrichedFreelance);
      } else if (previousFreelance.length > 0) {
        console.log('[Server] Freelance scrape returned 0. Preserving previous freelance gigs.');
        allJobs.freelance_gigs.push(...previousFreelance);
      }
    } catch (err) {
      console.error('[Server] Freelance scraper error:', err.message);
      if (previousFreelance.length > 0) {
        console.log('[Server] Freelance scrape failed. Preserving previous freelance gigs.');
        allJobs.freelance_gigs.push(...previousFreelance);
      }
    }

    // Merge and deduplicate
    const merged = deduplicateJobs(allJobs);

    // Final safety net: never overwrite existing freelance data with empty set.
    if (merged.freelance_gigs.length === 0 && previousFreelance.length > 0) {
      merged.freelance_gigs = previousFreelance;
      console.log('[Server] Applied freelance safety net. Restored previous freelance gigs.');
    }

    merged.last_updated = new Date().toISOString();
    
    db.save(merged);
    lastStableData = merged;
    console.log(`[Server] Scrape complete: ${merged.internships.length} internships, ${merged.job_offers.length} jobs, ${merged.freelance_gigs.length} freelance gigs`);
  } catch (err) {
    lastScanError = err.message;
    console.error('[Server] Scrape error:', err.message);
  } finally {
    isScanning = false;
  }
}

function deduplicateJobs(data) {
  const seenInternships = new Map();
  const seenJobs = new Map();
  const seenFreelance = new Map();

  const dedupList = (list, seen) => {
    return list.filter(job => {
      const key = `${(job.title || '').toLowerCase()}__${(job.company || job.client || '').toLowerCase()}__${(job.location || '').toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.set(key, true);
      return true;
    });
  };

  return {
    last_updated: data.last_updated,
    internships: dedupList(data.internships || [], seenInternships),
    job_offers: dedupList(data.job_offers || [], seenJobs),
    freelance_gigs: dedupList(data.freelance_gigs || [], seenFreelance),
  };
}

// ==================== SCHEDULER ====================

// Run every 4 hours
cron.schedule('0 */4 * * *', () => {
  console.log('[Scheduler] Running scheduled scrape...');
  triggerScrape();
});

// ==================== START ====================

app.listen(PORT, () => {
  console.log(`\n🚀 Job Scout AI Server running at http://localhost:${PORT}`);
  console.log('📡 Scheduler: every 4 hours\n');

  // Auto-run if DB is empty or missing intelligence fields
  const data = db.load();
  const needsEnrich = !data.last_updated ||
    (data.internships || []).length === 0 ||
    (data.internships[0] && data.internships[0].match_score === undefined);

  if (needsEnrich) {
    console.log('[Server] Starting initial/re-enrichment scrape...');
    triggerScrape();
  }
});
