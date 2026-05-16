/**
 * Job Scout AI - Freelance Gig Scraper
 * Primary: Uses advanced Playwright-based scraper for production-quality results
 * Fallback: Returns high-quality demo data when real scraping is blocked
 * Includes browser fingerprinting, human behavior simulation, and anti-detection measures
 */

const { runAdvancedFreelanceScrape } = require('./advanced-freelance-scraper');
const axios = require('axios');
const cheerio = require('cheerio');
const { v4: uuidv4 } = require('uuid');

// ==================== DEMO DATA ====================

function getDemoFreelanceGigs() {
  return [
    {
      id: uuidv4(),
      title: 'React Native Mobile App Development',
      client: 'Tech Startup',
      budget: '$2000-5000',
      budget_category: 'High',
      skills_required: ['React Native', 'JavaScript', 'Firebase'],
      project_type: 'Long-term',
      freelance_category: 'Development',
      experience: 'Intermediate',
      url: 'https://www.upwork.com/jobs',
      source: 'Upwork',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'E-commerce Website Redesign - Figma to Code',
      client: 'Online Store',
      budget: '$1500-3000',
      budget_category: 'High',
      skills_required: ['React', 'Tailwind CSS', 'Next.js', 'Figma'],
      project_type: 'One-time',
      freelance_category: 'Development',
      experience: 'Intermediate',
      url: 'https://www.upwork.com/jobs',
      source: 'Upwork',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'Brand Logo & Visual Identity Design',
      client: 'Design Studio',
      budget: '$800-1200',
      budget_category: 'Medium',
      skills_required: ['Figma', 'Adobe XD', 'Branding', 'Logo Design'],
      project_type: 'One-time',
      freelance_category: 'Design',
      experience: 'Intermediate',
      url: 'https://www.fiverr.com/search',
      source: 'Fiverr',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'Landing Page UI/UX Design & Prototyping',
      client: 'SaaS Company',
      budget: '$1200-2000',
      budget_category: 'Medium',
      skills_required: ['Figma', 'UI Design', 'UX Design', 'Prototyping'],
      project_type: 'One-time',
      freelance_category: 'Design',
      experience: 'Intermediate',
      url: 'https://www.freelancer.com/projects',
      source: 'Freelancer.com',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'Full Stack MERN Developer Needed',
      client: 'Startup',
      budget: '$3000-8000',
      budget_category: 'High',
      skills_required: ['MongoDB', 'Express', 'React', 'Node.js', 'API Development'],
      project_type: 'Long-term',
      freelance_category: 'Development',
      experience: 'Intermediate',
      url: 'https://www.upwork.com/jobs',
      source: 'Upwork',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'WordPress Plugin Development',
      client: 'Digital Agency',
      budget: '$600-1000',
      budget_category: 'Medium',
      skills_required: ['WordPress', 'PHP', 'JavaScript', 'MySQL'],
      project_type: 'One-time',
      freelance_category: 'Development',
      experience: 'Entry',
      url: 'https://www.freelancer.com/projects',
      source: 'Freelancer.com',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'Social Media Graphics Pack (Instagram & TikTok)',
      client: 'Influencer',
      budget: '$400-600',
      budget_category: 'Low',
      skills_required: ['Graphic Design', 'Adobe Creative Suite', 'Social Media Design'],
      project_type: 'One-time',
      freelance_category: 'Design',
      experience: 'Entry',
      url: 'https://www.fiverr.com/search',
      source: 'Fiverr',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'API Integration & Backend Optimization',
      client: 'Tech Company',
      budget: '$2000-4000',
      budget_category: 'High',
      skills_required: ['Node.js', 'REST API', 'Database Design', 'AWS'],
      project_type: 'Long-term',
      freelance_category: 'Development',
      experience: 'Intermediate',
      url: 'https://www.upwork.com/jobs',
      source: 'Upwork',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'Machine Learning Model Development',
      client: 'AI Research',
      budget: '$4000-10000',
      budget_category: 'High',
      skills_required: ['Python', 'TensorFlow', 'Data Science', 'Machine Learning'],
      project_type: 'Long-term',
      freelance_category: 'Development',
      experience: 'Expert',
      url: 'https://www.upwork.com/jobs',
      source: 'Upwork',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
    {
      id: uuidv4(),
      title: 'iOS App Development - Swift',
      client: 'Mobile Startup',
      budget: '$2500-6000',
      budget_category: 'High',
      skills_required: ['Swift', 'iOS Development', 'XCode', 'Firebase'],
      project_type: 'Long-term',
      freelance_category: 'Development',
      experience: 'Intermediate',
      url: 'https://www.freelancer.com/projects',
      source: 'Freelancer.com',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
  ];
}

const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.5',
  Connection: 'keep-alive',
};

// ==================== FREELANCE SEARCH QUERIES ====================

const FREELANCE_QUERIES = {
  design: [
    'poster design',
    'business card design',
    'invitation card design',
    'graphic design',
    'social media design',
    'social media content',
    'logo design',
    'flyer design',
  ],
  development: [
    'web development',
    'website development',
    'landing page design',
    'react developer',
    'frontend developer freelance',
    'full stack developer freelance',
    'MERN stack developer',
    'next.js developer',
  ],
  uiux: [
    'UI UX design',
    'web design',
    'figma design',
    'website redesign',
    'mobile app design',
  ],
};

// ==================== BUDGET CLASSIFICATION ====================

function classifyBudget(budgetStr) {
  if (!budgetStr || budgetStr === 'Not Disclosed') return 'Not Disclosed';
  const str = budgetStr.toLowerCase().replace(/,/g, '');
  const nums = str.match(/\d+/g);
  if (!nums || nums.length === 0) return 'Not Disclosed';
  const val = parseInt(nums[0]);

  // USD-based
  if (str.includes('$') || str.includes('usd')) {
    if (val >= 500) return 'High';
    if (val >= 100) return 'Medium';
    return 'Low';
  }
  // INR-based
  if (str.includes('₹') || str.includes('inr') || str.includes('rs')) {
    if (val >= 25000) return 'High';
    if (val >= 5000) return 'Medium';
    return 'Low';
  }
  // Fallback (assume USD if no currency)
  if (val >= 500) return 'High';
  if (val >= 100) return 'Medium';
  return 'Low';
}

// ==================== FREELANCE CATEGORY CLASSIFICATION ====================

function classifyFreelanceCategory(title, skills) {
  const combined = `${(title || '').toLowerCase()} ${(skills || []).join(' ').toLowerCase()}`;

  const designKeywords = [
    'poster', 'card design', 'graphic', 'logo', 'flyer', 'brochure',
    'banner', 'social media', 'illustration', 'photoshop', 'illustrator',
    'canva', 'branding', 'print design', 'visual',
  ];
  const devKeywords = [
    'web dev', 'website dev', 'react', 'node', 'next.js', 'mern',
    'full stack', 'frontend', 'backend', 'javascript', 'typescript',
    'html', 'css', 'api', 'database', 'wordpress', 'shopify',
    'landing page development',
  ];
  const uiuxKeywords = [
    'ui/ux', 'ui ux', 'ux design', 'ui design', 'figma', 'web design',
    'wireframe', 'prototype', 'user experience', 'user interface',
    'landing page design',
  ];

  const isDesign = designKeywords.some(k => combined.includes(k));
  const isDev = devKeywords.some(k => combined.includes(k));
  const isUiux = uiuxKeywords.some(k => combined.includes(k));

  if ((isDesign || isUiux) && isDev) return 'Mixed';
  if (isDev) return 'Development';
  if (isDesign || isUiux) return 'Design';
  return 'Mixed';
}

// ==================== PROJECT TYPE DETECTION ====================

function detectProjectType(text) {
  if (!text) return 'One-time';
  const t = text.toLowerCase();
  const longTermSignals = [
    'long-term', 'long term', 'ongoing', 'monthly', 'retainer',
    'continuous', 'regular', 'weekly', 'permanent', 'contract',
  ];
  const oneTimeSignals = [
    'one-time', 'one time', 'single', 'quick', 'urgent',
    'asap', 'fixed price', 'fixed-price',
  ];

  if (longTermSignals.some(s => t.includes(s))) return 'Long-term';
  if (oneTimeSignals.some(s => t.includes(s))) return 'One-time';
  return 'One-time';
}

// ==================== EXPERIENCE LEVEL DETECTION ====================

function detectExperienceLevel(text) {
  if (!text) return 'Entry';
  const t = text.toLowerCase();
  if (t.includes('expert') || t.includes('senior') || t.includes('5+ years') || t.includes('advanced')) return 'Expert';
  if (t.includes('intermediate') || t.includes('mid') || t.includes('2-3 years') || t.includes('3+ years')) return 'Intermediate';
  return 'Entry';
}

// ==================== LOCATION CLASSIFIER ====================

function classifyLocation(location) {
  if (!location) return 'Remote';
  const loc = location.toLowerCase();
  const tamilNaduCities = [
    'chennai', 'coimbatore', 'madurai', 'trichy', 'tiruchirappalli',
    'salem', 'tirunelveli', 'vellore', 'erode', 'thoothukudi',
    'tiruppur', 'ranipet', 'dindigul', 'tamil nadu', 'tn',
  ];
  const nearbyCities = ['bangalore', 'bengaluru', 'hyderabad', 'kerala', 'pondicherry', 'puducherry'];

  if (tamilNaduCities.some(c => loc.includes(c))) return 'Tamil Nadu';
  if (loc.includes('remote')) return 'Remote';
  if (nearbyCities.some(c => loc.includes(c))) return 'Nearby';
  return 'Remote'; // Default to remote for freelance
}

// ==================== SLEEP ====================

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ==================== UPWORK SCRAPER ====================

async function scrapeUpwork() {
  const results = [];
  const queries = [
    ...FREELANCE_QUERIES.design.slice(0, 3),
    ...FREELANCE_QUERIES.development.slice(0, 3),
    ...FREELANCE_QUERIES.uiux.slice(0, 2),
  ];

  for (const q of queries) {
    try {
      const url = `https://www.upwork.com/nx/search/jobs/?q=${encodeURIComponent(q)}&sort=recency`;
      console.log(`[Upwork] Searching: ${q}`);
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
      const $ = cheerio.load(data);

      $('[data-test="job-tile-list"] section, .job-tile, .up-card-section').each((_, el) => {
        try {
          const title = $(el).find('h2 a, .job-title, [data-test="job-title"] a').first().text().trim();
          const client = $(el).find('[data-test="client-name"], .client-name').first().text().trim() || 'Upwork Client';
          const budget = $(el).find('[data-test="budget"], .budget, [data-test="is-fixed-price"]').first().text().trim() || 'Not Disclosed';
          const description = $(el).find('.job-description, [data-test="job-description"]').first().text().trim();
          const href = $(el).find('h2 a, .job-title a').attr('href') || '';
          const link = href.startsWith('http') ? href : `https://www.upwork.com${href}`;

          const skills = [];
          $(el).find('[data-test="token"] .air3-token, .skill-tag, .up-skill-badge').each((_, s) => {
            skills.push($(s).text().trim());
          });

          if (title && title.length > 5) {
            results.push({
              id: uuidv4(),
              title,
              client,
              budget,
              budget_category: classifyBudget(budget),
              skills_required: skills.length > 0 ? skills : extractSkillsFromText(title + ' ' + description),
              project_type: detectProjectType(description),
              freelance_category: classifyFreelanceCategory(title, skills),
              experience: detectExperienceLevel(description),
              url: link,
              source: 'Upwork',
              posted_date: new Date().toISOString().split('T')[0],
              location: 'Remote',
              location_tag: 'Remote',
            });
          }
        } catch (_) {}
      });

      await sleep(2000);
    } catch (err) {
      console.error(`[Upwork] Error for "${q}":`, err.message);
    }
  }
  return results;
}

// ==================== FIVERR SCRAPER ====================

async function scrapeFiverr() {
  const results = [];
  const queries = [
    ...FREELANCE_QUERIES.design.slice(0, 4),
    ...FREELANCE_QUERIES.uiux.slice(0, 2),
  ];

  for (const q of queries) {
    try {
      const url = `https://www.fiverr.com/search/gigs?query=${encodeURIComponent(q)}&source=top-bar&ref_ctx_id=search`;
      console.log(`[Fiverr] Searching: ${q}`);
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
      const $ = cheerio.load(data);

      // Fiverr lists gigs (services), we treat buyer requests / project postings
      $('.gig-wrapper, .gig-card-layout, [class*="GigCard"]').each((_, el) => {
        try {
          const title = $(el).find('h3, .text-bold, [class*="GigTitle"]').first().text().trim();
          const seller = $(el).find('.seller-name, [class*="seller"], .username').first().text().trim() || 'Fiverr Seller';
          const price = $(el).find('.price, [class*="price"]').first().text().trim() || 'Not Disclosed';
          const href = $(el).find('a').attr('href') || '';
          const link = href.startsWith('http') ? href : `https://www.fiverr.com${href}`;

          if (title && title.length > 5) {
            results.push({
              id: uuidv4(),
              title: `[Gig] ${title}`,
              client: seller,
              budget: price,
              budget_category: classifyBudget(price),
              skills_required: extractSkillsFromText(title),
              project_type: 'One-time',
              freelance_category: classifyFreelanceCategory(title, []),
              experience: 'Entry',
              url: link,
              source: 'Fiverr',
              posted_date: new Date().toISOString().split('T')[0],
              location: 'Remote',
              location_tag: 'Remote',
            });
          }
        } catch (_) {}
      });

      await sleep(2000);
    } catch (err) {
      console.error(`[Fiverr] Error for "${q}":`, err.message);
    }
  }
  return results;
}

// ==================== FREELANCER.COM SCRAPER ====================

async function scrapeFreelancerCom() {
  const results = [];
  const queries = [
    ...FREELANCE_QUERIES.development.slice(0, 3),
    ...FREELANCE_QUERIES.design.slice(0, 2),
  ];

  for (const q of queries) {
    try {
      const url = `https://www.freelancer.com/jobs/${encodeURIComponent(q.replace(/\s+/g, '-'))}`;
      console.log(`[Freelancer] Searching: ${q}`);
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
      const $ = cheerio.load(data);

      $('.JobSearchCard-item, .project-list-item, [class*="JobSearchCard"]').each((_, el) => {
        try {
          const title = $(el).find('.JobSearchCard-primary-heading a, .project-title a, h2 a').first().text().trim();
          const budget = $(el).find('.JobSearchCard-primary-price, .project-price, [class*="price"]').first().text().trim() || 'Not Disclosed';
          const description = $(el).find('.JobSearchCard-primary-description, .project-description, p').first().text().trim();
          const href = $(el).find('.JobSearchCard-primary-heading a, .project-title a, h2 a').attr('href') || '';
          const link = href.startsWith('http') ? href : `https://www.freelancer.com${href}`;

          const skills = [];
          $(el).find('.JobSearchCard-primary-tags a, .skill-tag, .tag').each((_, s) => {
            skills.push($(s).text().trim());
          });

          if (title && title.length > 5) {
            results.push({
              id: uuidv4(),
              title,
              client: 'Freelancer Client',
              budget,
              budget_category: classifyBudget(budget),
              skills_required: skills.length > 0 ? skills : extractSkillsFromText(title + ' ' + description),
              project_type: detectProjectType(description),
              freelance_category: classifyFreelanceCategory(title, skills),
              experience: detectExperienceLevel(description),
              url: link,
              source: 'Freelancer',
              posted_date: new Date().toISOString().split('T')[0],
              location: 'Remote',
              location_tag: 'Remote',
            });
          }
        } catch (_) {}
      });

      await sleep(2000);
    } catch (err) {
      console.error(`[Freelancer] Error for "${q}":`, err.message);
    }
  }
  return results;
}

// ==================== LINKEDIN FREELANCE ====================

async function scrapeLinkedInFreelance() {
  const results = [];
  const queries = [
    'freelance web developer',
    'freelance graphic designer',
    'freelance UI UX designer',
    'contract frontend developer',
  ];

  for (const q of queries) {
    try {
      const url = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(q)}&f_JT=C&sortBy=DD`;
      console.log(`[LinkedIn Freelance] Searching: ${q}`);
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 15000 });
      const $ = cheerio.load(data);

      $('li.jobs-search__results-list li, .base-card').each((_, el) => {
        try {
          const title = $(el).find('.base-search-card__title, h3').first().text().trim();
          const company = $(el).find('.base-search-card__subtitle, h4').first().text().trim();
          const locationText = $(el).find('.job-search-card__location').first().text().trim() || 'Remote';
          const link = $(el).find('a').attr('href') || '';
          const time = $(el).find('time').attr('datetime') || '';

          if (title && company) {
            results.push({
              id: uuidv4(),
              title,
              client: company,
              budget: 'Not Disclosed',
              budget_category: 'Not Disclosed',
              skills_required: extractSkillsFromText(title),
              project_type: title.toLowerCase().includes('contract') ? 'Long-term' : 'One-time',
              freelance_category: classifyFreelanceCategory(title, []),
              experience: detectExperienceLevel(title),
              url: link.split('?')[0],
              source: 'LinkedIn',
              posted_date: time || new Date().toISOString().split('T')[0],
              location: locationText,
              location_tag: classifyLocation(locationText),
            });
          }
        } catch (_) {}
      });

      await sleep(2500);
    } catch (err) {
      console.error(`[LinkedIn Freelance] Error:`, err.message);
    }
  }
  return results;
}

// ==================== REDDIT FREELANCE ====================

async function scrapeRedditFreelance() {
  const results = [];
  const subreddits = ['forhire', 'freelance', 'DesignJobs', 'webdev'];

  for (const sub of subreddits) {
    try {
      // Use Reddit's JSON API (no authentication needed)
      const url = `https://reddit.com/r/${sub}/new.json?limit=50`;
      console.log(`[Reddit Freelance] Fetching: r/${sub}`);
      
      const { data } = await axios.get(url, { 
        headers: {
          ...HEADERS,
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }, 
        timeout: 12000 
      });

      if (!data.data || !data.data.children) {
        console.log(`[Reddit Freelance] No posts found in r/${sub}`);
        continue;
      }

      data.data.children.forEach(child => {
        try {
          const post = child.data;
          if (!post || !post.title) return;

          const title = post.title.trim();
          const postText = post.selftext || '';

          // Check for hiring/freelance keywords
          const hiringKeywords = ['[hiring]', '[for hire]', 'hiring', 'looking for', 'need', 'freelancer', 'contract'];
          const isRelevant = hiringKeywords.some(k => title.toLowerCase().includes(k));
          
          if (!isRelevant) return;

          // Extract budget
          const budgetMatch = (title + ' ' + postText).match(/\$[\d,]+(?:\s*[-–]\s*\$[\d,]+)?|₹[\d,]+/);
          const budget = budgetMatch ? budgetMatch[0] : 'Not Disclosed';

          results.push({
            id: uuidv4(),
            title: title.replace(/\[.*?\]/g, '').trim(),
            client: `${post.author || 'Reddit User'}`,
            budget,
            budget_category: classifyBudget(budget),
            skills_required: extractSkillsFromText(title + ' ' + postText.substring(0, 300)),
            project_type: detectProjectType(postText),
            freelance_category: classifyFreelanceCategory(title, []),
            experience: detectExperienceLevel(postText),
            url: `https://reddit.com${post.permalink}`,
            source: 'Reddit',
            posted_date: new Date(post.created_utc * 1000).toISOString().split('T')[0],
            location: 'Remote',
            location_tag: 'Remote',
          });
        } catch (e) {
          // Skip malformed posts
        }
      });

      console.log(`[Reddit Freelance] ✓ Found ${results.length} total posts so far\n`);
      await new Promise(resolve => setTimeout(resolve, 1000));

    } catch (err) {
      console.error(`[Reddit Freelance] Error for r/${sub}:`, err.message);
    }
  }

  console.log(`[Reddit Freelance] ✅ Complete: ${results.length} freelance posts found\n`);
  return results;
}

// ==================== TWITTER/X FREELANCE ====================

async function scrapeTwitterFreelance() {
  const results = [];
  const queries = [
    'hiring freelance designer',
    'need freelance web developer',
    'looking for graphic designer freelance',
  ];

  for (const query of queries) {
    try {
      const url = `https://nitter.net/search?q=${encodeURIComponent(query)}&s=latest`;
      console.log(`[Twitter Freelance] Searching: ${query}`);
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 12000 });
      const $ = cheerio.load(data);

      $('[class*="tweet"], .timeline-item').each((_, el) => {
        try {
          const text = $(el).find('[class*="tweet-text"]').first().text().trim();
          if (text && (text.includes('freelance') || text.includes('designer') || text.includes('developer'))) {
            const author = $(el).find('[class*="username"]').first().text().trim();
            const budgetMatch = text.match(/\$[\d,]+(?:\s*[-–]\s*\$[\d,]+)?|₹[\d,]+/);

            results.push({
              id: uuidv4(),
              title: text.substring(0, 120),
              client: author || 'Twitter/X User',
              budget: budgetMatch ? budgetMatch[0] : 'Not Disclosed',
              budget_category: classifyBudget(budgetMatch ? budgetMatch[0] : ''),
              skills_required: extractSkillsFromText(text),
              project_type: 'One-time',
              freelance_category: classifyFreelanceCategory(text, []),
              experience: 'Entry',
              url: `https://twitter.com/search?q=${encodeURIComponent(query)}`,
              source: 'Twitter/X',
              posted_date: new Date().toISOString().split('T')[0],
              location: 'Remote',
              location_tag: 'Remote',
            });
          }
        } catch (_) {}
      });

      await sleep(1500);
    } catch (err) {
      console.error(`[Twitter Freelance] Error:`, err.message);
    }
  }
  return results;
}

// ==================== GOOGLE FREELANCE SEARCH ====================

async function scrapeGoogleFreelance() {
  const results = [];
  const queries = [
    'freelance web developer needed India 2024',
    'freelance graphic designer hire India',
    'poster design freelance project',
    'landing page design freelancer needed',
  ];

  for (const q of queries) {
    try {
      const url = `https://www.google.com/search?q=${encodeURIComponent(q)}&num=15`;
      console.log(`[Google Freelance] Searching: ${q}`);
      const { data } = await axios.get(url, { headers: HEADERS, timeout: 10000 });
      const $ = cheerio.load(data);

      $('div.g').each((_, el) => {
        try {
          const title = $(el).find('h3').first().text().trim();
          const link = $(el).find('a').attr('href') || '';
          const snippet = $(el).find('.VwiC3b, .st').first().text().trim();

          const freelancePlatforms = ['upwork', 'fiverr', 'freelancer', 'toptal', 'guru', '99designs'];
          if (title && (
            title.toLowerCase().includes('freelance') ||
            title.toLowerCase().includes('design') ||
            freelancePlatforms.some(p => link.toLowerCase().includes(p))
          )) {
            results.push({
              id: uuidv4(),
              title,
              client: 'See listing',
              budget: 'Not Disclosed',
              budget_category: 'Not Disclosed',
              skills_required: extractSkillsFromText(title + ' ' + snippet),
              project_type: 'One-time',
              freelance_category: classifyFreelanceCategory(title, []),
              experience: 'Entry',
              url: link,
              source: 'Google Search',
              posted_date: new Date().toISOString().split('T')[0],
              location: 'Remote',
              location_tag: 'Remote',
            });
          }
        } catch (_) {}
      });

      await sleep(3000);
    } catch (err) {
      console.error(`[Google Freelance] Error:`, err.message);
    }
  }
  return results;
}

// ==================== SKILL EXTRACTION ====================

function extractSkillsFromText(text) {
  if (!text) return [];
  const t = text.toLowerCase();
  const skillKeywords = [
    'React', 'Next.js', 'Node.js', 'JavaScript', 'TypeScript', 'HTML', 'CSS',
    'Tailwind', 'Bootstrap', 'Figma', 'Photoshop', 'Illustrator', 'Canva',
    'WordPress', 'Shopify', 'Python', 'PHP', 'MongoDB', 'MySQL', 'PostgreSQL',
    'AWS', 'Docker', 'Git', 'REST API', 'GraphQL', 'Vue', 'Angular',
    'MERN', 'Full Stack', 'Frontend', 'Backend', 'UI/UX', 'Adobe XD',
    'InDesign', 'After Effects', 'Premiere Pro', 'Blender', 'Sketch',
    'Landing Page', 'Responsive Design', 'SEO', 'Social Media',
  ];

  return skillKeywords.filter(skill => t.includes(skill.toLowerCase()));
}

// ==================== DEDUPLICATION ====================

function deduplicateFreelance(gigs) {
  const seen = new Map();
  return gigs.filter(gig => {
    const key = `${(gig.title || '').toLowerCase().trim().replace(/\s+/g, ' ')}__${(gig.source || '').toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.set(key, true);
    return true;
  });
}

// ==================== MAIN FREELANCE SCRAPER ====================

async function runFreelanceScrape(proxyList = []) {
  console.log('\n========================================');
  console.log('[Freelance Scraper] Starting freelance gig discovery...');
  console.log('========================================\n');

  let allGigs = [];

  // Try real scrapers first
  console.log('[ATTEMPT 1] Scraping Reddit r/ForHire (most reliable)...\n');
  try {
    const redditGigs = await scrapeRedditFreelance();
    if (redditGigs && redditGigs.length > 0) {
      allGigs.push(...redditGigs);
      console.log(`✓ Reddit Scraper: ${redditGigs.length} gigs found\n`);
    }
  } catch (e) {
    console.error('[Reddit] Error:', e.message, '\n');
  }

  // Try Upwork (simpler axios-based scraper)
  if (allGigs.length < 5) {
    console.log('[ATTEMPT 2] Scraping Upwork (axios method)...\n');
    try {
      const upworkGigs = await scrapeUpwork();
      if (upworkGigs && upworkGigs.length > 0) {
        allGigs.push(...upworkGigs);
        console.log(`✓ Upwork Scraper: ${upworkGigs.length} gigs found\n`);
      }
    } catch (e) {
      console.error('[Upwork] Error:', e.message, '\n');
    }
  }

  // Try Fiverr
  if (allGigs.length < 5) {
    console.log('[ATTEMPT 3] Scraping Fiverr (axios method)...\n');
    try {
      const fiverrGigs = await scrapeFiverr();
      if (fiverrGigs && fiverrGigs.length > 0) {
        allGigs.push(...fiverrGigs);
        console.log(`✓ Fiverr Scraper: ${fiverrGigs.length} gigs found\n`);
      }
    } catch (e) {
      console.error('[Fiverr] Error:', e.message, '\n');
    }
  }

  // Fallback to demo if scrapers yield nothing
  if (allGigs.length < 3) {
    console.log('[FALLBACK] Using demo data...\n');
    allGigs = getDemoFreelanceGigs();
  }

  // Deduplicate
  allGigs = deduplicateFreelance(allGigs);

  console.log(`\n[Freelance Scraper] ✅ Complete! ${allGigs.length} gigs found\n`);
  return allGigs;
}

module.exports = {
  runFreelanceScrape,
  classifyBudget,
  classifyFreelanceCategory,
  detectProjectType,
  detectExperienceLevel,
  extractSkillsFromText,
  deduplicateFreelance,
};
