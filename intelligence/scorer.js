/**
 * Job Scout AI - AI Match Scoring & Skill Gap Engine
 * Scores each job/gig (0-100) against the user profile.
 * Supports internships, job offers, and freelance gigs.
 */

const { USER_PROFILE } = require('./profile');

// ==================== SKILL ALIASES ====================
// Maps job description terms -> canonical user skill names
const SKILL_ALIASES = {
  'js': 'javascript',
  'es6': 'javascript',
  'ts': 'typescript',
  'reactjs': 'react',
  'react.js': 'react',
  'nextjs': 'next.js',
  'next js': 'next.js',
  'nodejs': 'node.js',
  'node js': 'node.js',
  'expressjs': 'express.js',
  'express js': 'express.js',
  'mongo': 'mongodb',
  'mongo db': 'mongodb',
  'mern': 'mern stack',
  'llm': 'prompt engineering',
  'chatgpt': 'prompt engineering',
  'openai': 'prompt engineering',
  'langchain': 'langchain',
  'scss': 'css',
  'sass': 'css',
  'styled-components': 'css',
  'figma': 'figma',
  'ui/ux': 'ui/ux design',
  'ui ux': 'ui/ux design',
  'ux design': 'ui/ux design',
  'ui design': 'ui/ux design',
  'rest': 'rest api',
  'restful': 'rest api',
  'api': 'rest api',
  'github': 'git',
  'version control': 'git',
  'tailwind': 'tailwind css',
  'bootstrap 5': 'bootstrap',
  'vuejs': 'vue',
  'vue.js': 'vue',
  'angular': 'angular',
  'aws': 'aws',
  'docker': 'docker',
  // Design skill aliases
  'adobe photoshop': 'photoshop',
  'adobe illustrator': 'illustrator',
  'adobe xd': 'ui/ux design',
  'sketch': 'ui/ux design',
  'invision': 'ui/ux design',
  'graphic design': 'illustrator',
  'poster design': 'photoshop',
  'card design': 'photoshop',
  'social media design': 'canva',
  'social media content': 'canva',
  'banner design': 'canva',
  'landing page': 'landing page design',
  'responsive': 'responsive design',
  'web design': 'ui/ux design',
};

function normalizeSkill(s) {
  const lower = s.toLowerCase().trim();
  return SKILL_ALIASES[lower] || lower;
}

// All user skills normalized
const userSkillsNorm = USER_PROFILE.skills_normalized.map(normalizeSkill);

// ==================== SCORE COMPONENTS ====================

/**
 * Score based on skill overlap (0-40 pts)
 * Returns { score, matched, gap }
 */
function scoreSkills(jobSkills) {
  if (!jobSkills || jobSkills.length === 0) {
    return { score: 20, matched: [], gap: [] }; // neutral if no skills listed
  }

  const norm = jobSkills.map(normalizeSkill);
  const matched = norm.filter(s => userSkillsNorm.some(u => u.includes(s) || s.includes(u)));
  const gap = norm.filter(s => !userSkillsNorm.some(u => u.includes(s) || s.includes(u)));

  const pct = matched.length / norm.length;
  const score = Math.round(pct * 40); // max 40 pts
  return { score, matched, gap };
}

/**
 * Score based on title relevance (0-25 pts)
 * Enhanced with freelance role keywords
 */
function scoreTitle(title) {
  if (!title) return 0;
  const t = title.toLowerCase();

  // Dev/engineering keywords
  const devTargets = ['frontend', 'full stack', 'fullstack', 'react', 'next', 'mern', 'prompt', 'web developer', 'ui developer', 'javascript', 'typescript', 'node'];

  // Design/freelance keywords
  const designTargets = ['poster design', 'card design', 'graphic design', 'web design', 'ui/ux', 'ui ux', 'landing page', 'social media', 'logo design', 'branding', 'figma'];

  const allTargets = [...devTargets, ...designTargets];
  const hits = allTargets.filter(k => t.includes(k)).length;
  return Math.min(hits * 5, 25);
}

/**
 * Score based on location preference (0-25 pts)
 */
function scoreLocation(locationTag) {
  if (locationTag === 'Tamil Nadu') return 25;
  if (locationTag === 'Remote') return 18;
  if (locationTag === 'Nearby') return 10;
  return 3;
}

/**
 * Score based on experience level suitability (0-10 pts)
 */
function scoreExperience(title, experienceField) {
  const t = `${title || ''} ${experienceField || ''}`.toLowerCase();
  const fresherTerms = ['fresher', 'entry level', 'entry-level', 'junior', '0-1', '0-2', '0 year', 'graduate', 'trainee', 'intern', 'entry', 'beginner'];
  const seniorTerms = ['senior', 'lead', 'architect', '5+', '7+', '10+', 'manager', 'head of', 'expert', 'advanced'];

  if (seniorTerms.some(k => t.includes(k))) return 2;   // not suitable
  if (fresherTerms.some(k => t.includes(k))) return 10;  // perfect fit
  return 6; // neutral
}

/**
 * Score based on budget for freelance gigs (0-10 pts)
 */
function scoreBudget(budgetCategory) {
  if (budgetCategory === 'High') return 10;
  if (budgetCategory === 'Medium') return 7;
  if (budgetCategory === 'Low') return 3;
  return 5; // Not Disclosed — neutral
}

// ==================== MAIN SCORER ====================

/**
 * Calculate full match score for a job or freelance gig.
 * Returns enriched object with new fields.
 */
function scoreJob(job) {
  const isFreelance = !!job.skills_required; // Freelance gigs use skills_required
  const jobSkills = isFreelance ? (job.skills_required || []) : (job.skills || []);

  const skillResult = scoreSkills(jobSkills);
  const titleScore = scoreTitle(job.title);
  const locationScore = scoreLocation(job.location_tag);
  const expScore = scoreExperience(job.title, job.experience);

  let rawScore = skillResult.score + titleScore + locationScore + expScore;

  // Add budget bonus for freelance gigs
  if (isFreelance && job.budget_category) {
    rawScore += scoreBudget(job.budget_category);
    // Cap at 100 since we added an extra component
    rawScore = Math.round(rawScore * (100 / 110));
  }

  const match_score = Math.min(Math.round(rawScore), 100);

  let match_label;
  if (match_score >= 90) match_label = 'Apply Immediately';
  else if (match_score >= 70) match_label = 'Strong Match';
  else if (match_score >= 50) match_label = 'Moderate Match';
  else match_label = 'Low Match';

  // Skill gap — return original (un-normalized) missing skills for readability
  const missingNorm = skillResult.gap;
  const skill_gap = jobSkills.filter(s => missingNorm.includes(normalizeSkill(s)));

  return {
    ...job,
    match_score,
    match_label,
    skill_gap,
  };
}

/**
 * Determine if a job should be flagged as high priority.
 */
function isPriorityJob(job) {
  if ((job.match_score || 0) >= 85) return true;
  if (job.compensation_category === 'High') return true;
  if (job.budget_category === 'High') return true; // High-budget freelance gigs
  if (job.location_tag === 'Tamil Nadu' && isRecent(job.posted_date)) return true;
  return false;
}

function isRecent(dateStr) {
  if (!dateStr) return false;
  try {
    const days = (Date.now() - new Date(dateStr).getTime()) / 86400000;
    return days <= 7;
  } catch { return false; }
}

/**
 * Enhanced ranking score incorporating match_score
 */
function enhancedRankScore(job) {
  let score = 0;
  score += (job.match_score || 0) * 0.5;       // up to 50 pts
  if (job.location_tag === 'Tamil Nadu') score += 20;
  else if (job.location_tag === 'Remote') score += 12;
  else if (job.location_tag === 'Nearby') score += 6;
  if (job.compensation_category === 'High' || job.budget_category === 'High') score += 15;
  else if (job.compensation_category === 'Medium' || job.budget_category === 'Medium') score += 8;
  if (job.priority_flag) score += 10;
  if (isRecent(job.posted_date)) score += 5;
  return score;
}

module.exports = { scoreJob, isPriorityJob, enhancedRankScore };
