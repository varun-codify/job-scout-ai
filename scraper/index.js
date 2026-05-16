/**
 * Job Scout AI - Core Scraper Engine
 * Searches multiple sources for internships and jobs
 */

const axios = require('axios');
const cheerio = require('cheerio');
const { v4: uuidv4 } = require('uuid');
const db = require('./database');
const { scoreJob, isPriorityJob, enhancedRankScore } = require('../intelligence/scorer');
const { classifyCompanyType, isSpam, getCompanyContext } = require('../intelligence/classifier');

// ==================== SEARCH CONFIGURATIONS ====================

const SEARCH_QUERIES = {
  internships: [
    'Frontend Developer intern Tamil Nadu',
    'Full Stack Developer intern Chennai',
    'React Developer intern Chennai',
    'Prompt Engineer intern India remote',
    'Web Developer intern Coimbatore',
    'JavaScript intern Chennai',
    'MERN stack intern Tamil Nadu',
    'Frontend intern Bangalore fresher',
  ],
  jobs: [
    'Frontend Developer fresher Chennai',
    'Full Stack Developer fresher Tamil Nadu',
    'React Developer entry level Chennai',
    'Prompt Engineer fresher India',
    'Junior Web Developer Chennai',
    'MERN stack developer fresher',
    'Full Stack Developer junior Coimbatore',
    'Frontend Developer remote India fresher',
  ],
};

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
  'Accept-Encoding': 'gzip, deflate',
  Connection: 'keep-alive',
};

// ==================== LOCATION CLASSIFICATION ====================

function classifyLocation(location) {
  if (!location) return 'Other';
  const loc = location.toLowerCase();
  const tamilNaduCities = [
    'chennai', 'coimbatore', 'madurai', 'trichy', 'tiruchirappalli',
    'salem', 'tirunelveli', 'vellore', 'erode', 'thoothukudi',
    'tiruppur', 'ranipet', 'dindigul', 'tamil nadu', 'tn',
  ];
  const nearbyCities = ['bangalore', 'bengaluru', 'hyderabad', 'kerala', 'pondicherry', 'puducherry'];

  if (tamilNaduCities.some((c) => loc.includes(c))) return 'Tamil Nadu';
  if (loc.includes('remote') && (loc.includes('india') || loc.includes('tamil'))) return 'Remote';
  if (loc.includes('remote')) return 'Remote';
  if (nearbyCities.some((c) => loc.includes(c))) return 'Nearby';
  return 'Other';
}

// ==================== COMPENSATION CLASSIFICATION ====================

function classifyCompensation(compensationStr) {
  if (!compensationStr || compensationStr === 'Not Disclosed') return 'Not Disclosed';
  const str = compensationStr.toLowerCase().replace(/,/g, '');
  const nums = str.match(/\d+/g);
  if (!nums || nums.length === 0) return 'Not Disclosed';
  const val = parseInt(nums[0]);

  // For internships (monthly stipend in INR)
  if (str.includes('month') || str.includes('stipend')) {
    if (val >= 20000) return 'High';
    if (val >= 8000) return 'Medium';
    return 'Low';
  }
  // For annual salary (INR LPA)
  if (str.includes('lpa') || str.includes('lakh') || str.includes('l/year')) {
    if (val >= 6) return 'High';
    if (val >= 3) return 'Medium';
    return 'Low';
  }
  // Fallback numeric threshold
  if (val >= 15000) return 'High';
  if (val >= 5000) return 'Medium';
  return 'Low';
}

// ==================== RANKING ====================

function rankScore(job) {
  let score = 0;
  // Location
  if (job.location_tag === 'Tamil Nadu') score += 40;
  else if (job.location_tag === 'Remote') score += 25;
  else if (job.location_tag === 'Nearby') score += 15;
  else score += 5;

  // Compensation
  if (job.compensation_category === 'High') score += 20;
  else if (job.compensation_category === 'Medium') score += 12;
  else if (job.compensation_category === 'Low') score += 5;

  // Recency (within 7 days gets bonus)
  if (job.posted_date) {
    try {
      const days = (Date.now() - new Date(job.posted_date).getTime()) / 86400000;
      if (days <= 1) score += 15;
      else if (days <= 7) score += 10;
      else if (days <= 30) score += 5;
    } catch (_) {}
  }

  // Relevance keywords
  const relevantSkills = ['react', 'next.js', 'node', 'mern', 'javascript', 'typescript', 'full stack', 'frontend', 'prompt'];
  const skillStr = (job.skills || []).join(' ').toLowerCase();
  const titleStr = (job.title || '').toLowerCase();
  relevantSkills.forEach((s) => {
    if (skillStr.includes(s) || titleStr.includes(s)) score += 2;
  });

  return score;
}

// ==================== INTERNSHALA SCRAPER ====================

async function scrapeInternshala() {
  const results = [];
  const searches = [
    'frontend-developer',
    'full-stack-developer',
    'web-developer',
    'react-js',
    'javascript',
  ];

  for (const keyword of searches) {
    try {
      const url = `https://internshala.com/internships/${keyword}-internship/`;
      console.log(`[Internshala] Fetching: ${url}`);
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
      const $ = cheerio.load(data);

      $('.individual_internship').each((_, el) => {
        try {
          const title = $(el).find('.job-title-href, .profile').text().trim();
          const company = $(el).find('.company_name, .company-name').text().trim();
          const location = $(el).find('.location_link, .locations span').text().trim() || 'Remote';
          const stipend = $(el).find('.stipend, .stipend_container .amount').first().text().trim() || 'Not Disclosed';
          const href = $(el).find('a.job-title-href, a.view_detail_button').attr('href') || '';
          const url_link = href.startsWith('http') ? href : `https://internshala.com${href}`;
          const skills = [];
          $(el).find('.skill_tag, .skills span').each((_, s) => skills.push($(s).text().trim()));

          if (title && company) {
            results.push({
              id: uuidv4(),
              title,
              company,
              location,
              location_tag: classifyLocation(location),
              skills,
              stipend,
              compensation_category: classifyCompensation(stipend),
              url: url_link,
              source: 'Internshala',
              posted_date: new Date().toISOString().split('T')[0],
              category: 'internship',
            });
          }
        } catch (_) {}
      });

      await sleep(1500);
    } catch (err) {
      console.error(`[Internshala] Error for ${keyword}:`, err.message);
    }
  }
  return results;
}

// ==================== INDEED SCRAPER ====================

async function scrapeIndeed(category) {
  const results = [];
  const queries = category === 'internship'
    ? ['frontend developer intern', 'full stack intern', 'react intern']
    : ['frontend developer fresher', 'full stack developer fresher', 'prompt engineer junior'];

  for (const q of queries) {
    for (const loc of ['Chennai, Tamil Nadu', 'Coimbatore', 'Remote']) {
      try {
        const url = `https://in.indeed.com/jobs?q=${encodeURIComponent(q)}&l=${encodeURIComponent(loc)}&sort=date`;
        console.log(`[Indeed] Fetching: ${url}`);
        const { data } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
        const $ = cheerio.load(data);

        $('[data-jk], .job_seen_beacon').each((_, el) => {
          try {
            const title = $(el).find('[class*="jobTitle"] span, .jcs-JobTitle span').first().text().trim();
            const company = $(el).find('[class*="companyName"], .companyName').first().text().trim();
            const locationText = $(el).find('[class*="companyLocation"], .companyLocation').first().text().trim() || loc;
            const salary = $(el).find('[class*="salary-snippet"], .salary-snippet').first().text().trim() || 'Not Disclosed';
            const jobKey = $(el).attr('data-jk') || '';
            const link = jobKey ? `https://in.indeed.com/viewjob?jk=${jobKey}` : 'https://in.indeed.com';
            const skills = [];

            if (title && company) {
              results.push({
                id: uuidv4(),
                title,
                company,
                location: locationText,
                location_tag: classifyLocation(locationText),
                skills,
                [category === 'internship' ? 'stipend' : 'salary']: salary,
                compensation_category: classifyCompensation(salary),
                url: link,
                source: 'Indeed',
                posted_date: new Date().toISOString().split('T')[0],
                category,
              });
            }
          } catch (_) {}
        });

        await sleep(2000);
      } catch (err) {
        console.error(`[Indeed] Error:`, err.message);
      }
    }
  }
  return results;
}

// ==================== LINKEDIN (Public Search) ====================

async function scrapeLinkedInPublic(category) {
  const results = [];
  const jobTypes = category === 'internship' ? 'I' : 'F';
  const queries = category === 'internship'
    ? ['frontend developer intern', 'react intern', 'full stack intern']
    : ['frontend developer fresher', 'full stack developer junior', 'prompt engineer'];

  for (const q of queries) {
    for (const loc of ['Tamil Nadu, India', 'Chennai, Tamil Nadu, India', 'Remote']) {
      try {
        const url = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(q)}&location=${encodeURIComponent(loc)}&f_JT=${jobTypes}&sortBy=DD`;
        console.log(`[LinkedIn] Fetching: ${url}`);
        const { data } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
        const $ = cheerio.load(data);

        $('li.jobs-search__results-list li, .base-card').each((_, el) => {
          try {
            const title = $(el).find('.base-search-card__title, h3').first().text().trim();
            const company = $(el).find('.base-search-card__subtitle, h4').first().text().trim();
            const locationText = $(el).find('.job-search-card__location, .base-search-card__metadata span').first().text().trim() || loc;
            const link = $(el).find('a').attr('href') || '';
            const time = $(el).find('time').attr('datetime') || '';

            if (title && company) {
              results.push({
                id: uuidv4(),
                title,
                company,
                location: locationText,
                location_tag: classifyLocation(locationText),
                skills: [],
                [category === 'internship' ? 'stipend' : 'salary']: 'Not Disclosed',
                compensation_category: 'Not Disclosed',
                url: link.split('?')[0],
                source: 'LinkedIn',
                posted_date: time || new Date().toISOString().split('T')[0],
                category,
              });
            }
          } catch (_) {}
        });

        await sleep(2500);
      } catch (err) {
        console.error(`[LinkedIn] Error:`, err.message);
      }
    }
  }
  return results;
}

// ==================== WELLFOUND (AngelList) ====================

async function scrapeWellfound() {
  const results = [];
  const roles = ['frontend-engineer', 'full-stack-engineer', 'prompt-engineer'];

  for (const role of roles) {
    try {
      const url = `https://wellfound.com/role/r/${role}?country_id=99`; // India
      console.log(`[Wellfound] Fetching: ${url}`);
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
      const $ = cheerio.load(data);

      $('[data-test="StartupResult"], .styles_component__Ey28k').each((_, el) => {
        try {
          const title = $(el).find('[class*="jobTitle"], h2').first().text().trim();
          const company = $(el).find('[class*="companyName"], h3').first().text().trim();
          const locationText = $(el).find('[class*="location"]').first().text().trim() || 'Remote';
          const salary = $(el).find('[class*="compensation"], [class*="salary"]').first().text().trim() || 'Not Disclosed';
          const link = $(el).find('a').attr('href') || '';

          if (title && company) {
            results.push({
              id: uuidv4(),
              title,
              company,
              location: locationText,
              location_tag: classifyLocation(locationText),
              skills: [],
              salary,
              stipend: 'Not Disclosed',
              compensation_category: classifyCompensation(salary),
              url: link.startsWith('http') ? link : `https://wellfound.com${link}`,
              source: 'Wellfound',
              posted_date: new Date().toISOString().split('T')[0],
              category: 'job',
            });
          }
        } catch (_) {}
      });

      await sleep(2000);
    } catch (err) {
      console.error(`[Wellfound] Error for ${role}:`, err.message);
    }
  }
  return results;
}

// ==================== GOOGLE JOBS (via search results) ====================

async function scrapeGoogleJobs(category) {
  const results = [];
  const queries = category === 'internship'
    ? ['site:internshala.com frontend intern Chennai 2024', 'React intern Tamil Nadu stipend']
    : ['frontend developer fresher Chennai salary 2024 LPA', 'full stack junior developer Tamil Nadu'];

  for (const q of queries) {
    try {
      const url = `https://www.google.com/search?q=${encodeURIComponent(q)}&num=20`;
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
      const $ = cheerio.load(data);

      // Extract job snippets from Google search results
      $('div.g').each((_, el) => {
        try {
          const title = $(el).find('h3').first().text().trim();
          const link = $(el).find('a').attr('href') || '';
          const snippet = $(el).find('.VwiC3b, .st').first().text().trim();

          if (title && (title.toLowerCase().includes('intern') || title.toLowerCase().includes('developer') || title.toLowerCase().includes('engineer'))) {
            const locationMatch = snippet.match(/Chennai|Coimbatore|Tamil Nadu|Bangalore|Remote/i);
            const location = locationMatch ? locationMatch[0] : 'India';

            results.push({
              id: uuidv4(),
              title,
              company: 'See listing',
              location,
              location_tag: classifyLocation(location),
              skills: [],
              [category === 'internship' ? 'stipend' : 'salary']: 'Not Disclosed',
              compensation_category: 'Not Disclosed',
              url: link,
              source: 'Google Jobs',
              posted_date: new Date().toISOString().split('T')[0],
              category,
            });
          }
        } catch (_) {}
      });

      await sleep(3000);
    } catch (err) {
      console.error(`[Google] Error:`, err.message);
    }
  }
  return results;
}

// ==================== DEDUPLICATION ====================

function deduplicate(jobs) {
  const seen = new Map();
  return jobs.filter((job) => {
    const key = `${normalizeStr(job.title)}__${normalizeStr(job.company)}__${normalizeStr(job.location)}`;
    if (seen.has(key)) return false;
    seen.set(key, true);
    return true;
  });
}

function normalizeStr(s) {
  return (s || '').toLowerCase().trim().replace(/\s+/g, ' ').replace(/[^a-z0-9 ]/g, '');
}

// ==================== SLEEP ====================

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ==================== INTELLIGENCE ENRICHMENT ====================

function enrichJob(job) {
  // 1. Company classification
  const company_type = classifyCompanyType(job.company);
  const company_context = getCompanyContext(job.company, company_type);

  // 2. Match scoring + skill gap
  const scored = scoreJob({ ...job, company_type });

  // 3. Priority flag
  const priority_flag = isPriorityJob(scored);

  return {
    ...scored,
    company_type,
    company_context,
    priority_flag,
    application_status: 'Not Applied', // default tracker state
  };
}

// ==================== MAIN SCRAPE ====================

async function runScrape() {
  console.log('\n========================================');
  console.log(`[Job Scout AI] Starting scrape at ${new Date().toISOString()}`);
  console.log('========================================\n');

  // Preserve existing tracking statuses so we don't overwrite user changes on re-scrape
  const existing = db.load();
  const trackingMap = {};
  [...(existing.internships || []), ...(existing.job_offers || [])].forEach(j => {
    if (j.application_status && j.application_status !== 'Not Applied') {
      const key = `${normalizeStr(j.title)}__${normalizeStr(j.company)}`;
      trackingMap[key] = j.application_status;
    }
  });

  let allInternships = [];
  let allJobs = [];

  // --- Internshala (best for Indian internships) ---
  try {
    const r = await scrapeInternshala();
    allInternships.push(...r);
    console.log(`[Internshala] Found ${r.length} internships`);
  } catch (e) { console.error('[Internshala] Fatal:', e.message); }

  // --- Indeed Internships ---
  try {
    const r = await scrapeIndeed('internship');
    allInternships.push(...r);
    console.log(`[Indeed Internships] Found ${r.length}`);
  } catch (e) { console.error('[Indeed Internships] Fatal:', e.message); }

  // --- Indeed Jobs ---
  try {
    const r = await scrapeIndeed('job');
    allJobs.push(...r);
    console.log(`[Indeed Jobs] Found ${r.length}`);
  } catch (e) { console.error('[Indeed Jobs] Fatal:', e.message); }

  // --- LinkedIn Internships ---
  try {
    const r = await scrapeLinkedInPublic('internship');
    allInternships.push(...r);
    console.log(`[LinkedIn Internships] Found ${r.length}`);
  } catch (e) { console.error('[LinkedIn Internships] Fatal:', e.message); }

  // --- LinkedIn Jobs ---
  try {
    const r = await scrapeLinkedInPublic('job');
    allJobs.push(...r);
    console.log(`[LinkedIn Jobs] Found ${r.length}`);
  } catch (e) { console.error('[LinkedIn Jobs] Fatal:', e.message); }

  // --- Wellfound Jobs ---
  try {
    const r = await scrapeWellfound();
    allJobs.push(...r);
    console.log(`[Wellfound] Found ${r.length}`);
  } catch (e) { console.error('[Wellfound] Fatal:', e.message); }

  // --- Google Jobs ---
  try {
    const ri = await scrapeGoogleJobs('internship');
    allInternships.push(...ri);
    const rj = await scrapeGoogleJobs('job');
    allJobs.push(...rj);
    console.log(`[Google] Found ${ri.length} internships, ${rj.length} jobs`);
  } catch (e) { console.error('[Google] Fatal:', e.message); }

  // 1. Spam filter
  const beforeSpam = allInternships.length + allJobs.length;
  allInternships = allInternships.filter(j => !isSpam(j));
  allJobs = allJobs.filter(j => !isSpam(j));
  console.log(`[Intelligence] Removed ${beforeSpam - allInternships.length - allJobs.length} spam/fake listings`);

  // 2. Deduplicate
  allInternships = deduplicate(allInternships);
  allJobs = deduplicate(allJobs);

  // 3. Enrich with intelligence (score, company, priority)
  allInternships = allInternships.map(enrichJob);
  allJobs = allJobs.map(enrichJob);

  // 4. Restore existing tracking statuses
  const restoreStatus = (job) => {
    const key = `${normalizeStr(job.title)}__${normalizeStr(job.company)}`;
    if (trackingMap[key]) job.application_status = trackingMap[key];
    return job;
  };
  allInternships = allInternships.map(restoreStatus);
  allJobs = allJobs.map(restoreStatus);

  // 5. Enhanced rank sort
  allInternships.sort((a, b) => enhancedRankScore(b) - enhancedRankScore(a));
  allJobs.sort((a, b) => enhancedRankScore(b) - enhancedRankScore(a));

  const highPriorityCount = [...allInternships, ...allJobs].filter(j => j.priority_flag).length;

  // 6. Save to database
  db.save({
    last_updated: new Date().toISOString(),
    internships: allInternships,
    job_offers: allJobs,
  });

  console.log(`\n[Job Scout AI] Scrape complete!`);
  console.log(`  Internships found: ${allInternships.length}`);
  console.log(`  Job offers found:  ${allJobs.length}`);
  console.log(`  High priority:     ${highPriorityCount}`);
  console.log(`  Total unique jobs:  ${allInternships.length + allJobs.length}`);
}

module.exports = { runScrape, rankScore, enhancedRankScore, classifyLocation, classifyCompensation };

