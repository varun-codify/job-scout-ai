/**
 * Job Scout AI - Persistent JSON Database
 * Supports internships, job_offers, and freelance_gigs
 */

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'jobs.json');

const DEFAULT_DATA = { last_updated: null, internships: [], job_offers: [], freelance_gigs: [] };

function ensureDir() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function load() {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    return { ...DEFAULT_DATA };
  }
  try {
    const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    // Ensure freelance_gigs array exists (backward compat)
    if (!data.freelance_gigs) data.freelance_gigs = [];
    return data;
  } catch {
    return { ...DEFAULT_DATA };
  }
}

function save(data) {
  ensureDir();
  // Ensure all arrays exist before saving
  if (!data.freelance_gigs) data.freelance_gigs = [];
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

function getStats() {
  const d = load();
  const allJobs = [...(d.internships || []), ...(d.job_offers || [])];
  const freelance = d.freelance_gigs || [];
  const allItems = [...allJobs, ...freelance];

  return {
    last_updated: d.last_updated,
    total_internships: (d.internships || []).length,
    total_jobs: (d.job_offers || []).length,
    total_freelance: freelance.length,
    tamil_nadu_internships: (d.internships || []).filter(j => j.location_tag === 'Tamil Nadu').length,
    tamil_nadu_jobs: (d.job_offers || []).filter(j => j.location_tag === 'Tamil Nadu').length,
    remote_internships: (d.internships || []).filter(j => j.location_tag === 'Remote').length,
    remote_jobs: (d.job_offers || []).filter(j => j.location_tag === 'Remote').length,
    high_priority_count: allItems.filter(j => j.priority_flag).length,
    applied_count: allItems.filter(j => j.application_status && j.application_status !== 'Not Applied').length,
    top_match_count: allItems.filter(j => (j.match_score || 0) >= 70).length,
    // Freelance-specific stats
    freelance_design: freelance.filter(g => g.freelance_category === 'Design').length,
    freelance_dev: freelance.filter(g => g.freelance_category === 'Development').length,
    freelance_mixed: freelance.filter(g => g.freelance_category === 'Mixed').length,
    freelance_high_budget: freelance.filter(g => g.budget_category === 'High').length,
  };
}


module.exports = { load, save, getStats };
