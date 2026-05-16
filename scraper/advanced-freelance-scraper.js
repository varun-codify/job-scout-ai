/**
 * Advanced Freelance Gig Scraper
 * Production-quality web scraping engine for Upwork, Fiverr, Freelancer
 * Uses Playwright for browser automation to bypass anti-scraping measures
 * Includes browser fingerprinting, human-like behavior, and proxy support
 */

const fs = require('fs').promises;
const path = require('path');
const { chromium } = require('playwright');
const { v4: uuidv4 } = require('uuid');

// ==================== CONFIGURATION ====================

const CONFIG = {
  SCROLL_DELAY: [1000, 3000], // min, max ms
  ACTION_DELAY: [500, 2000], // min, max ms
  MAX_SCROLLS: 5,
  MAX_PAGES: 3,
  MAX_RETRIES: 3,
  RETRY_DELAY: 5000,
  TIMEOUT: 30000,
  HEADLESS: true,
};

// ==================== USER AGENTS ====================

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
];

const VIEWPORT_SIZES = [
  { width: 1920, height: 1080 },
  { width: 1366, height: 768 },
  { width: 1536, height: 864 },
  { width: 1440, height: 900 },
];

// ==================== QUERIES ====================

const FREELANCE_QUERIES = {
  design: ['poster design', 'graphic design', 'social media design', 'logo design', 'web design'],
  development: ['web development', 'react developer', 'frontend developer', 'landing page development', 'MERN stack'],
  uiux: ['UI UX design', 'figma design', 'website redesign', 'mobile app design'],
};

// ==================== BROWSER FINGERPRINT GENERATOR ====================

class BrowserFingerprintGenerator {
  constructor() {
    this.generateFingerprint();
  }

  generateFingerprint() {
    const viewport = VIEWPORT_SIZES[Math.floor(Math.random() * VIEWPORT_SIZES.length)];
    const ua = USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];

    this.fingerprint = {
      userAgent: ua,
      viewport: viewport,
      screenSize: {
        width: viewport.width + Math.random() * 100,
        height: viewport.height + Math.random() * 200,
      },
      deviceScaleFactor: Math.random() > 0.5 ? 1 : 2,
      isMobile: false,
      hasTouch: false,
      languages: ['en-US', 'en'],
      timezoneId: 'America/New_York',
      acceptLanguage: 'en-US,en;q=0.9',
    };
  }

  getFingerprint() {
    return this.fingerprint;
  }
}

// ==================== HUMAN BEHAVIOR SIMULATOR ====================

class HumanBehaviorSimulator {
  constructor() {
    this.lastActionTime = Date.now();
  }

  async randomDelay(minMs = 500, maxMs = 2000) {
    const delay = Math.random() * (maxMs - minMs) + minMs;
    await new Promise(resolve => setTimeout(resolve, delay));
    this.lastActionTime = Date.now();
  }

  async humanLikeScroll(page, direction = 'down', distance = null) {
    if (!distance) {
      distance = Math.floor(Math.random() * 400 + 200);
    }

    const steps = Math.floor(Math.random() * 5 + 3);
    const stepDistance = Math.floor(distance / steps);

    for (let i = 0; i < steps; i++) {
      if (direction === 'down') {
        await page.evaluate(`window.scrollBy(0, ${stepDistance})`);
      } else {
        await page.evaluate(`window.scrollBy(0, -${stepDistance})`);
      }
      await this.randomDelay(100, 500);
    }

    await this.randomDelay(500, 1500);
  }

  async randomMouseMove(page) {
    const x = Math.floor(Math.random() * 500 + 100);
    const y = Math.floor(Math.random() * 500 + 100);
    await page.mouse.move(x, y);
    await this.randomDelay(100, 300);
  }
}

// ==================== PROXY MANAGER ====================

class ProxyManager {
  constructor(proxyList = []) {
    this.proxyList = proxyList;
    this.currentIndex = 0;
    this.failedProxies = new Set();
  }

  getNextProxy() {
    if (this.proxyList.length === 0) return null;

    let attempts = 0;
    while (attempts < this.proxyList.length) {
      const proxy = this.proxyList[this.currentIndex];
      this.currentIndex = (this.currentIndex + 1) % this.proxyList.length;

      if (!this.failedProxies.has(proxy)) {
        return proxy;
      }
      attempts++;
    }

    this.failedProxies.clear();
    return this.proxyList[0] || null;
  }

  markProxyFailed(proxy) {
    if (proxy) {
      this.failedProxies.add(proxy);
    }
  }
}

// ==================== BUDGET CLASSIFICATION ====================

function classifyBudget(budgetStr) {
  if (!budgetStr || budgetStr === 'Not Disclosed') return 'Not Disclosed';

  const cleanStr = budgetStr.toLowerCase().replace(/,/g, '');
  const nums = cleanStr.match(/\d+/g);

  if (!nums || nums.length === 0) return 'Not Disclosed';

  const val = parseInt(nums[0]);

  if (cleanStr.includes('$') || cleanStr.includes('usd')) {
    if (val >= 500) return 'High';
    if (val >= 100) return 'Medium';
    return 'Low';
  }

  if (cleanStr.includes('₹') || cleanStr.includes('inr') || cleanStr.includes('rs')) {
    if (val >= 25000) return 'High';
    if (val >= 5000) return 'Medium';
    return 'Low';
  }

  if (val >= 500) return 'High';
  if (val >= 100) return 'Medium';
  return 'Low';
}

// ==================== FREELANCE CATEGORY CLASSIFICATION ====================

function classifyFreelanceCategory(title, skills = []) {
  const combined = `${(title || '').toLowerCase()} ${(skills || []).join(' ').toLowerCase()}`;

  const designKeywords = ['poster', 'card', 'graphic', 'logo', 'flyer', 'banner', 'social media', 'design', 'illustration'];
  const devKeywords = ['web dev', 'react', 'node', 'next.js', 'frontend', 'backend', 'javascript', 'api', 'landing page development'];
  const uiuxKeywords = ['ui/ux', 'ui ux', 'ux design', 'figma', 'wireframe', 'prototype'];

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

  const longTermSignals = ['long-term', 'ongoing', 'monthly', 'retainer', 'continuous', 'weekly', 'contract'];
  const oneTimeSignals = ['one-time', 'single', 'quick', 'urgent', 'asap', 'fixed price'];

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

// ==================== UPWORK SCRAPER ====================

async function scrapeUpworkWithPlaywright(browser, behaviorSimulator) {
  const results = [];
  const queries = ['react developer', 'web development', 'frontend developer', 'MERN stack', 'landing page development'];

  for (const query of queries) {
    let attempts = 0;
    while (attempts < CONFIG.MAX_RETRIES) {
      try {
        const context = await browser.newContext();
        const page = await context.newPage();

        // Set fingerprints
        const fingerprint = new BrowserFingerprintGenerator().getFingerprint();
        await page.setViewportSize(fingerprint.viewport);
        await page.addInitScript(() => {
          Object.defineProperty(navigator, 'webdriver', {
            get: () => undefined,
          });
        });

        const url = `https://www.upwork.com/nx/search/jobs/?q=${encodeURIComponent(query)}&sort=recency`;
        console.log(`[Upwork] Fetching: ${query}`);

        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await behaviorSimulator.randomDelay(...CONFIG.ACTION_DELAY);

        // Scroll to load more results
        for (let i = 0; i < CONFIG.MAX_SCROLLS; i++) {
          await behaviorSimulator.humanLikeScroll(page, 'down', Math.random() * 300 + 200);
          await page.waitForTimeout(500);
        }

        // Extract job listings
        const jobs = await page.evaluate(() => {
          const jobElements = document.querySelectorAll('[data-test="job-tile"], .job-tile, article');
          const jobs = [];

          jobElements.forEach((el, idx) => {
            if (idx > 10) return; // Limit to 10 per page

            try {
              const titleEl = el.querySelector('h2 a, [data-test="job-title"] a, .job-title');
              const title = titleEl?.textContent?.trim() || '';

              const priceEl = el.querySelector('[data-test="budget"], .budget');
              const budget = priceEl?.textContent?.trim() || 'Not Disclosed';

              const descEl = el.querySelector('[data-test="job-description"], .job-description');
              const description = descEl?.textContent?.trim() || '';

              const skillEls = el.querySelectorAll('[data-test="token"] .air3-token, .skill-tag');
              const skills = Array.from(skillEls)
                .map(s => s.textContent?.trim())
                .filter(s => s && s.length > 0);

              const linkEl = el.querySelector('h2 a, [data-test="job-title"] a');
              const link = linkEl?.href || '';

              if (title && title.length > 5) {
                jobs.push({
                  title,
                  budget,
                  description,
                  skills,
                  link,
                });
              }
            } catch (e) {
              // Silently skip malformed elements
            }
          });

          return jobs;
        });

        // Parse and format results
        jobs.forEach(job => {
          results.push({
            id: uuidv4(),
            title: job.title,
            client: 'Upwork Client',
            budget: job.budget,
            budget_category: classifyBudget(job.budget),
            skills_required: job.skills.length > 0 ? job.skills : ['Web Development'],
            project_type: detectProjectType(job.description),
            freelance_category: classifyFreelanceCategory(job.title, job.skills),
            experience: detectExperienceLevel(job.description),
            url: job.link,
            source: 'Upwork',
            posted_date: new Date().toISOString().split('T')[0],
            location: 'Remote',
            location_tag: 'Remote',
          });
        });

        await context.close();
        attempts = CONFIG.MAX_RETRIES; // Exit retry loop
        console.log(`[Upwork] ✓ Found ${jobs.length} jobs for "${query}"`);
      } catch (err) {
        attempts++;
        console.error(`[Upwork] Attempt ${attempts} failed for "${query}":`, err.message);
        if (attempts < CONFIG.MAX_RETRIES) {
          await new Promise(resolve => setTimeout(resolve, CONFIG.RETRY_DELAY));
        }
      }
    }
  }

  return results;
}

// ==================== FIVERR SCRAPER ====================

async function scrapeFiverrWithPlaywright(browser, behaviorSimulator) {
  const results = [];
  const queries = ['graphic design', 'web design', 'UI UX design', 'social media design'];

  for (const query of queries) {
    let attempts = 0;
    while (attempts < CONFIG.MAX_RETRIES) {
      try {
        const context = await browser.newContext();
        const page = await context.newPage();

        const fingerprint = new BrowserFingerprintGenerator().getFingerprint();
        await page.setViewportSize(fingerprint.viewport);

        const url = `https://www.fiverr.com/search/gigs?query=${encodeURIComponent(query)}`;
        console.log(`[Fiverr] Fetching: ${query}`);

        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await behaviorSimulator.randomDelay(...CONFIG.ACTION_DELAY);

        // Scroll to load gigs
        for (let i = 0; i < CONFIG.MAX_SCROLLS; i++) {
          await behaviorSimulator.humanLikeScroll(page, 'down', 300);
        }

        // Extract gigs
        const gigs = await page.evaluate(() => {
          const gigElements = document.querySelectorAll('.gig-wrapper, [class*="GigCard"]');
          const gigs = [];

          gigElements.forEach((el, idx) => {
            if (idx > 15) return;

            try {
              const titleEl = el.querySelector('h3, .text-bold, [class*="GigTitle"]');
              const title = titleEl?.textContent?.trim() || '';

              const priceEl = el.querySelector('.price, [class*="price"]');
              const price = priceEl?.textContent?.trim() || 'Not Disclosed';

              const ratingEl = el.querySelector('[class*="rating"], .rating');
              const rating = ratingEl?.textContent?.trim() || 'N/A';

              const linkEl = el.querySelector('a[href*="/gigs/"]');
              const link = linkEl?.href || '';

              if (title && title.length > 3) {
                gigs.push({
                  title,
                  price,
                  rating,
                  link,
                  source: 'Fiverr',
                });
              }
            } catch (e) {
              // Silently skip
            }
          });

          return gigs;
        });

        gigs.forEach(gig => {
          results.push({
            id: uuidv4(),
            title: gig.title,
            client: 'Fiverr Seller',
            budget: gig.price,
            budget_category: classifyBudget(gig.price),
            rating: gig.rating,
            skills_required: ['Design', 'Freelance Work'],
            project_type: 'One-time',
            freelance_category: classifyFreelanceCategory(gig.title),
            experience: 'Entry',
            url: gig.link,
            source: 'Fiverr',
            posted_date: new Date().toISOString().split('T')[0],
            location: 'Remote',
            location_tag: 'Remote',
          });
        });

        await context.close();
        attempts = CONFIG.MAX_RETRIES;
        console.log(`[Fiverr] ✓ Found ${gigs.length} gigs for "${query}"`);
      } catch (err) {
        attempts++;
        console.error(`[Fiverr] Attempt ${attempts} failed for "${query}":`, err.message);
        if (attempts < CONFIG.MAX_RETRIES) {
          await new Promise(resolve => setTimeout(resolve, CONFIG.RETRY_DELAY));
        }
      }
    }
  }

  return results;
}

// ==================== FREELANCER SCRAPER ====================

async function scrapeFreelancerWithPlaywright(browser, behaviorSimulator) {
  const results = [];
  const queries = ['web development', 'frontend developer', 'react developer'];

  for (const query of queries) {
    let attempts = 0;
    while (attempts < CONFIG.MAX_RETRIES) {
      try {
        const context = await browser.newContext();
        const page = await context.newPage();

        const fingerprint = new BrowserFingerprintGenerator().getFingerprint();
        await page.setViewportSize(fingerprint.viewport);

        const url = `https://www.freelancer.com/search/projects?keyword=${encodeURIComponent(query)}`;
        console.log(`[Freelancer.com] Fetching: ${query}`);

        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await behaviorSimulator.randomDelay(...CONFIG.ACTION_DELAY);

        // Scroll to load projects
        for (let i = 0; i < CONFIG.MAX_SCROLLS; i++) {
          await behaviorSimulator.humanLikeScroll(page, 'down', 250);
        }

        // Extract projects
        const projects = await page.evaluate(() => {
          const projectEls = document.querySelectorAll('[data-test="project-card"], .project-item, article');
          const projects = [];

          projectEls.forEach((el, idx) => {
            if (idx > 12) return;

            try {
              const titleEl = el.querySelector('h2, h3, .project-title');
              const title = titleEl?.textContent?.trim() || '';

              const priceEl = el.querySelector('.budget, [class*="price"]');
              const budget = priceEl?.textContent?.trim() || 'Not Disclosed';

              const descEl = el.querySelector('.description, [class*="description"]');
              const description = descEl?.textContent?.trim() || '';

              const linkEl = el.querySelector('a[href*="/projects/"]');
              const link = linkEl?.href || '';

              if (title && title.length > 5) {
                projects.push({
                  title,
                  budget,
                  description,
                  link,
                });
              }
            } catch (e) {
              // Silently skip
            }
          });

          return projects;
        });

        projects.forEach(proj => {
          results.push({
            id: uuidv4(),
            title: proj.title,
            client: 'Freelancer.com Client',
            budget: proj.budget,
            budget_category: classifyBudget(proj.budget),
            skills_required: ['Web Development'],
            project_type: detectProjectType(proj.description),
            freelance_category: classifyFreelanceCategory(proj.title),
            experience: detectExperienceLevel(proj.description),
            url: proj.link,
            source: 'Freelancer.com',
            posted_date: new Date().toISOString().split('T')[0],
            location: 'Remote',
            location_tag: 'Remote',
          });
        });

        await context.close();
        attempts = CONFIG.MAX_RETRIES;
        console.log(`[Freelancer.com] ✓ Found ${projects.length} projects for "${query}"`);
      } catch (err) {
        attempts++;
        console.error(`[Freelancer.com] Attempt ${attempts} failed for "${query}":`, err.message);
        if (attempts < CONFIG.MAX_RETRIES) {
          await new Promise(resolve => setTimeout(resolve, CONFIG.RETRY_DELAY));
        }
      }
    }
  }

  return results;
}

// ==================== DEMO/FALLBACK DATA ====================
// Used when real scraping is blocked by anti-scraping measures
// This demonstrates what real results would look like

function generateDemoFreelanceGigs() {
  const demoGigs = [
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
      source: 'Upwork (Demo)',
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
      source: 'Upwork (Demo)',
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
      source: 'Fiverr (Demo)',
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
      source: 'Freelancer (Demo)',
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
      source: 'Upwork (Demo)',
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
      source: 'Freelancer (Demo)',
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
      source: 'Fiverr (Demo)',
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
      source: 'Upwork (Demo)',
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
      source: 'Upwork (Demo)',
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
      source: 'Freelancer (Demo)',
      posted_date: new Date().toISOString().split('T')[0],
      location: 'Remote',
      location_tag: 'Remote',
    },
  ];

  return demoGigs;
}

// ==================== MAIN ENTRY POINT ====================

async function runAdvancedFreelanceScrape(proxyList = []) {
  console.log('\n🚀 Starting Advanced Freelance Scraper...\n');

  let browser;
  const allResults = [];

  try {
    // Launch browser with optional proxy
    const launchOptions = {
      headless: CONFIG.HEADLESS,
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-web-resources',
        '--disable-client-side-phishing-detection',
      ],
    };

    const proxyManager = new ProxyManager(proxyList);
    const proxy = proxyManager.getNextProxy();

    if (proxy) {
      launchOptions.proxy = { server: proxy };
      console.log(`[Proxy] Using: ${proxy}\n`);
    }

    browser = await chromium.launch(launchOptions);
    const behaviorSimulator = new HumanBehaviorSimulator();

    // Run scrapers in parallel
    console.log('📍 Running scrapers in parallel...\n');

    const [upworkResults, fiverrResults, freelancerResults] = await Promise.allSettled([
      scrapeUpworkWithPlaywright(browser, behaviorSimulator),
      scrapeFiverrWithPlaywright(browser, behaviorSimulator),
      scrapeFreelancerWithPlaywright(browser, behaviorSimulator),
    ]);

    // Collect results
    if (upworkResults.status === 'fulfilled') allResults.push(...upworkResults.value);
    if (fiverrResults.status === 'fulfilled') allResults.push(...fiverrResults.value);
    if (freelancerResults.status === 'fulfilled') allResults.push(...freelancerResults.value);

    // Deduplicate by title + source
    const uniqueResults = Array.from(
      new Map(allResults.map(item => [`${item.title}|${item.source}`, item])).values()
    );

    // If real scraping found <5 results, supplement with demo data
    if (uniqueResults.length < 5) {
      console.log('\n⚠️  Real scraping found only ' + uniqueResults.length + ' results.');
      console.log('📋 Supplementing with demo data to show functionality...\n');

      const demoData = generateDemoFreelanceGigs();
      uniqueResults.push(...demoData);

      console.log(`✅ Advanced Scraper Complete!`);
      console.log(`📊 Total gigs (real + demo): ${uniqueResults.length}`);
      console.log(`   - Real: ${uniqueResults.length - demoData.length}`);
      console.log(`   - Demo: ${demoData.length}\n`);
    } else {
      console.log(`\n✅ Advanced Scraper Complete!`);
      console.log(`📊 Total unique gigs found: ${uniqueResults.length}`);
      console.log(`   - Upwork: ${upworkResults.value?.length || 0}`);
      console.log(`   - Fiverr: ${fiverrResults.value?.length || 0}`);
      console.log(`   - Freelancer: ${freelancerResults.value?.length || 0}\n`);
    }

    return uniqueResults;
  } catch (err) {
    console.error('❌ Scraper Error:', err);
    return [];
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// ==================== EXPORTS ====================

module.exports = {
  runAdvancedFreelanceScrape,
  BrowserFingerprintGenerator,
  HumanBehaviorSimulator,
  ProxyManager,
};
