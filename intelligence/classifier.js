/**
 * Job Scout AI - Company Intelligence Classifier
 * Classifies company type and detects spam/fake listings.
 * Supports jobs, internships, and freelance gigs.
 */

// Known MNCs
const MNC_KEYWORDS = [
  'google', 'microsoft', 'amazon', 'meta', 'apple', 'tcs', 'infosys', 'wipro',
  'cognizant', 'accenture', 'ibm', 'oracle', 'salesforce', 'adobe', 'intel',
  'deloitte', 'capgemini', 'hcl', 'tech mahindra', 'zoho', 'freshworks',
  'byju', 'flipkart', 'paytm', 'phonepe', 'swiggy', 'zomato', 'ola', 'razorpay',
  'atlassian', 'servicenow', 'sap', 'cisco', 'qualcomm', 'samsung',
];

// Mid-size signals
const MID_SIZE_KEYWORDS = [
  'solutions', 'technologies', 'systems', 'services', 'consulting',
  'infotech', 'softech', 'techno', 'pvt ltd', 'private limited', 'ltd',
  'global', 'digital', 'innovations', 'networks',
];

// Freelance platform client identifiers
const FREELANCE_CLIENT_SIGNALS = [
  'upwork client', 'fiverr seller', 'freelancer client',
  'reddit user', 'twitter/x user', 'see listing', 'see post',
];

// Spam / fake job signals
const SPAM_SIGNALS = [
  'earn from home', 'work from home and earn', 'data entry',
  'no experience required earn', 'part time earn',
  'home based', 'click here', '100% guaranteed', 'unlimited earnings',
  'make money online', 'urgent requirement', 'immediate joiners',
  'walk in interview', 'direct joiners', 'earn 50000',
];

// Freelance spam signals
const FREELANCE_SPAM_SIGNALS = [
  'guaranteed income', 'no skills needed', 'earn daily', 'auto pilot',
  'passive income', 'mlm', 'network marketing', 'free registration',
  'deposit required', 'pay to join', 'investment required',
  'crypto', 'binary options', 'forex trading',
];

// Suspicious title patterns
const SPAM_TITLE_PATTERNS = [
  /earn\s+\d+/i,
  /work from home.*earn/i,
  /\bdata entry\b/i,
  /ad posting/i,
  /form filling/i,
  /online job.*earn/i,
];

/**
 * Classify company type based on name
 * @returns 'MNC' | 'Mid-size' | 'Startup' | 'Freelance Client'
 */
function classifyCompanyType(companyName, isFreelance = false) {
  if (!companyName) return isFreelance ? 'Freelance Client' : 'Startup';
  const name = companyName.toLowerCase();

  // Check if it's a freelance client
  if (isFreelance || FREELANCE_CLIENT_SIGNALS.some(k => name.includes(k))) return 'Freelance Client';

  if (MNC_KEYWORDS.some(k => name.includes(k))) return 'MNC';
  if (MID_SIZE_KEYWORDS.some(k => name.includes(k))) return 'Mid-size';
  return 'Startup';
}

/**
 * Detect if a job listing looks like spam or fake.
 * Returns true if the job should be FILTERED OUT.
 */
function isSpam(job) {
  const title = (job.title || '').toLowerCase();
  const company = (job.company || job.client || '').toLowerCase();
  const combined = `${title} ${company}`;

  // Check spam signal phrases
  if (SPAM_SIGNALS.some(s => combined.includes(s))) return true;

  // Check freelance-specific spam signals
  if (FREELANCE_SPAM_SIGNALS.some(s => combined.includes(s))) return true;

  // Check title against regex patterns
  if (SPAM_TITLE_PATTERNS.some(p => p.test(title))) return true;

  // Too short or missing company
  if (!job.company && !job.client) return false; // allow but don't flag
  const clientName = job.company || job.client || '';
  if (clientName === 'See listing' || clientName === 'See Post') return false;
  if (title.length < 5) return true;

  // Obvious junk: title has too many numbers
  if ((title.match(/\d/g) || []).length > 6) return true;

  return false;
}

/**
 * Get company tech context blurb (based on type + title)
 */
function getCompanyContext(companyName, companyType) {
  if (companyType === 'Freelance Client') {
    return 'Freelance project — independent work, flexible schedule, build portfolio.';
  }
  if (companyType === 'MNC') {
    return 'Established enterprise with structured onboarding and career growth.';
  }
  if (companyType === 'Mid-size') {
    return 'Mid-size company — good exposure with moderate work-life balance.';
  }
  return 'Startup — fast-paced environment, broad ownership, equity possible.';
}

module.exports = { classifyCompanyType, isSpam, getCompanyContext };
