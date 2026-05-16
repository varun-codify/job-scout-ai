/**
 * Job Scout AI - Extended Job Discovery
 * Crawls company career pages, startups, and social media for hiring signals
 */

const axios = require('axios');
const cheerio = require('cheerio');
const { v4: uuidv4 } = require('uuid');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
};

// ==================== HIRING SIGNAL DETECTION ====================

const HIRING_SIGNALS = [
  'We are hiring',
  "We're hiring",
  "We are looking for",
  "We're looking for",
  'Join our team',
  'Join us',
  'Open positions',
  'Open roles',
  'Careers',
  'Job opportunities',
  'Help wanted',
  'Immediate opening',
  'Looking for interns',
  'Internship opportunity',
  'Seeking talent',
  'Recruit',
  'Now hiring',
];

function detectHiringSignals(text) {
  if (!text) return [];
  const signals = [];
  HIRING_SIGNALS.forEach(signal => {
    if (text.toLowerCase().includes(signal.toLowerCase())) {
      signals.push(signal);
    }
  });
  return signals;
}

function extractJobInfo(title, description) {
  const jobInfo = {
    title: title || 'Unspecified Role',
    skills: [],
    location: 'Not specified',
  };

  // Extract location
  const locationMatch = description.match(
    /(Chennai|Coimbatore|Madurai|Trichy|Salem|Tamil Nadu|Bangalore|Remote|Pune|Hyderabad)/i
  );
  if (locationMatch) jobInfo.location = locationMatch[0];

  // Extract tech skills from description
  const techKeywords = [
    'React', 'Vue', 'Angular', 'Node.js', 'Python', 'Java',
    'TypeScript', 'JavaScript', 'C++', 'Go', 'Rust', 'PHP',
    'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes',
    'MongoDB', 'PostgreSQL', 'MySQL', 'Redis',
    'MERN', 'Full Stack', 'Frontend', 'Backend',
  ];
  techKeywords.forEach(skill => {
    if (description.toLowerCase().includes(skill.toLowerCase())) {
      jobInfo.skills.push(skill);
    }
  });

  return jobInfo;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ==================== COMPANY CAREER PAGES ====================

async function scrapeCompanyCareerPages() {
  const results = [];
  const companies = [
    { name: 'Zoho', domain: 'zoho.com', paths: ['/careers', '/jobs'] },
    { name: 'Freshworks', domain: 'freshworks.com', paths: ['/careers', '/jobs'] },
    { name: 'Razorpay', domain: 'razorpay.com', paths: ['/careers', '/open-positions'] },
    { name: 'Swiggy', domain: 'swiggy.com', paths: ['/careers', '/jobs'] },
    { name: 'Zomato', domain: 'zomato.com', paths: ['/careers', '/opportunities'] },
    { name: 'Unacademy', domain: 'unacademy.com', paths: ['/careers'] },
    { name: 'Byju\'s', domain: 'byjus.com', paths: ['/careers', '/jobs'] },
  ];

  for (const company of companies) {
    for (const path of company.paths) {
      try {
        const url = `https://${company.domain}${path}`;
        console.log(`[Company Careers] Fetching: ${url}`);
        const { data } = await axios.get(url, { headers: HEADERS, timeout: 12000 });
        const $ = cheerio.load(data);

        // Extract hiring signals
        const pageText = $.text();
        const signals = detectHiringSignals(pageText);

        if (signals.length > 0) {
          // Look for job listings
          $('[class*="job"], [class*="position"], [class*="role"], .vacancy, .opening').each((_, el) => {
            try {
              const title = $(el).find('h2, h3, .title, a').first().text().trim().split('\n')[0];
              const description = $(el).text().trim();
              const link = $(el).find('a').attr('href') || url;
              const fullLink = link.startsWith('http') ? link : `https://${company.domain}${link.startsWith('/') ? link : '/' + link}`;

              if (title && title.length > 3) {
                const jobInfo = extractJobInfo(title, description);
                results.push({
                  id: uuidv4(),
                  title: jobInfo.title,
                  company: company.name,
                  location: jobInfo.location,
                  location_tag: classifyLocation(jobInfo.location),
                  skills: jobInfo.skills,
                  url: fullLink,
                  source: 'Company Website',
                  source_category: 'Company Website',
                  posted_date: new Date().toISOString().split('T')[0],
                  category: 'job',
                  hiring_signals: signals,
                });
              }
            } catch (_) {}
          });
        }

        await sleep(1500);
      } catch (err) {
        console.error(`[Company] Error fetching ${company.name}:`, err.message);
      }
    }
  }

  return results;
}

// ==================== STARTUP WEBSITES ====================

async function scrapeStartupWebsites() {
  const results = [];
  const startups = [
    { name: 'Chargebee', domain: 'chargebee.com', paths: ['/careers'] },
    { name: 'KeepWork', domain: 'keepwork.com', paths: ['/careers'] },
    { name: 'CityMall', domain: 'citymall.co', paths: ['/careers'] },
    { name: 'SafetyPin', domain: 'safetypinapp.com', paths: ['/careers'] },
    { name: 'Hubilo', domain: 'hubilo.com', paths: ['/careers'] },
    { name: 'Saastr', domain: 'saastr.com', paths: ['/jobs', '/careers'] },
  ];

  for (const startup of startups) {
    for (const path of startup.paths) {
      try {
        const url = `https://${startup.domain}${path}`;
        console.log(`[Startup] Fetching: ${url}`);
        const { data } = await axios.get(url, { headers: HEADERS, timeout: 12000 });
        const $ = cheerio.load(data);

        const signals = detectHiringSignals($.text());

        $('[class*="job"], [class*="opening"], [class*="position"], li[data-job]').each((_, el) => {
          try {
            const title = $(el).find('h3, h2, a, .title').first().text().trim().split('\n')[0];
            const description = $(el).find('p, .description, span').first().text().trim() || $.text();
            const link = $(el).find('a').attr('href') || url;
            const fullLink = link.startsWith('http') ? link : `https://${startup.domain}${link.startsWith('/') ? link : '/' + link}`;

            if (title && title.length > 3) {
              const jobInfo = extractJobInfo(title, description);
              results.push({
                id: uuidv4(),
                title: jobInfo.title,
                company: startup.name,
                location: jobInfo.location,
                location_tag: classifyLocation(jobInfo.location),
                skills: jobInfo.skills,
                url: fullLink,
                source: 'Startup Website',
                source_category: 'Startup Website',
                posted_date: new Date().toISOString().split('T')[0],
                category: 'job',
                hiring_signals: signals,
              });
            }
          } catch (_) {}
        });

        await sleep(1500);
      } catch (err) {
        console.error(`[Startup] Error fetching ${startup.name}:`, err.message);
      }
    }
  }

  return results;
}

// ==================== SOCIAL MEDIA - LINKEDIN POSTS ====================

async function scrapeLinkedInHiringPosts() {
  // Note: LinkedIn has strict robots.txt and anti-scraping measures
  // This is a basic implementation; actual LinkedIn scraping may require authentication
  const results = [];

  try {
    const queries = [
      'hiring frontend developer Tamil Nadu',
      'looking for interns Chennai',
      'join our team react developer',
    ];

    for (const query of queries) {
      try {
        // LinkedIn public search (limited data)
        const url = `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(query)}&location=Tamil%20Nadu`;
        console.log(`[LinkedIn Posts] Searching: ${query}`);
        const { data } = await axios.get(url, { headers: HEADERS, timeout: 12000 });
        const $ = cheerio.load(data);

        $('li.jobs-search__results-list li, .base-card').each((_, el) => {
          try {
            const title = $(el).find('h3, .base-search-card__title').first().text().trim();
            const company = $(el).find('h4, .base-search-card__subtitle').first().text().trim();
            const location = $(el).find('.job-search-card__location').first().text().trim() || 'Tamil Nadu';
            const link = $(el).find('a').attr('href') || '';

            if (title && company) {
              results.push({
                id: uuidv4(),
                title,
                company,
                location,
                location_tag: classifyLocation(location),
                skills: [],
                url: link,
                source: 'LinkedIn',
                source_category: 'Social Media',
                posted_date: new Date().toISOString().split('T')[0],
                category: 'job',
                hiring_signals: ['LinkedIn Job Post'],
              });
            }
          } catch (_) {}
        });

        await sleep(2000);
      } catch (err) {
        console.error(`[LinkedIn] Error:`, err.message);
      }
    }
  } catch (err) {
    console.error(`[LinkedIn Posts] General error:`, err.message);
  }

  return results;
}

// ==================== REDDIT JOB THREADS ====================

async function scrapeRedditJobThreads() {
  const results = [];

  try {
    const subreddits = [
      'r/indiajobs',
      'r/developersIndia',
      'r/ChennaiHiring',
    ];

    for (const subreddit of subreddits) {
      try {
        const url = `https://reddit.com/${subreddit}/search?q=hiring+intern&sort=new&limit=50`;
        console.log(`[Reddit] Fetching: ${url}`);
        const { data } = await axios.get(url, { headers: HEADERS, timeout: 12000 });
        const $ = cheerio.load(data);

        $('[class*="Post"], .Post').each((_, el) => {
          try {
            const title = $(el).find('h3, [class*="title"]').first().text().trim();
            const postText = $(el).text().trim();

            if (title.toLowerCase().includes('hiring') || title.toLowerCase().includes('intern')) {
              const companyMatch = title.match(/\[([^\]]+)\]|([A-Z][A-Za-z\s]+(?:Inc|Ltd|Ltd\.|LLC|Co\.))/);
              const company = companyMatch ? (companyMatch[1] || companyMatch[2]) : 'See Post';
              const location = classifyLocation(postText);

              results.push({
                id: uuidv4(),
                title,
                company,
                location,
                location_tag: classifyLocation(location),
                skills: [],
                url: `https://reddit.com${$(el).find('a[data-testid="internal-unauthenticated-comment-count"]').parent().attr('href') || ''}`,
                source: 'Reddit',
                source_category: 'Social Media',
                posted_date: new Date().toISOString().split('T')[0],
                category: 'job',
                hiring_signals: ['Hiring Thread'],
              });
            }
          } catch (_) {}
        });

        await sleep(1500);
      } catch (err) {
        console.error(`[Reddit] Error for ${subreddit}:`, err.message);
      }
    }
  } catch (err) {
    console.error(`[Reddit] General error:`, err.message);
  }

  return results;
}

// ==================== GITHUB DEVELOPER COMMUNITY ====================

async function scrapeGitHubJobs() {
  const results = [];

  try {
    // GitHub has a jobs board (now deprecated) but we can search discussions
    const url = 'https://github.com/jobs';
    console.log(`[GitHub] Fetching: ${url}`);
    const { data } = await axios.get(url, { headers: HEADERS, timeout: 12000 });
    const $ = cheerio.load(data);

    $('[class*="job"], .job-item, li').each((_, el) => {
      try {
        const title = $(el).find('h2, h3, a').first().text().trim();
        const company = $(el).find('[class*="company"]').first().text().trim() || 'See listing';
        const location = $(el).find('[class*="location"]').first().text().trim() || 'Remote';
        const link = $(el).find('a').attr('href') || '';

        if (title && (title.toLowerCase().includes('developer') || title.toLowerCase().includes('engineer'))) {
          results.push({
            id: uuidv4(),
            title,
            company,
            location,
            location_tag: classifyLocation(location),
            skills: [],
            url: link.startsWith('http') ? link : `https://github.com${link}`,
            source: 'GitHub',
            source_category: 'Community',
            posted_date: new Date().toISOString().split('T')[0],
            category: 'job',
            hiring_signals: ['Community Post'],
          });
        }
      } catch (_) {}
    });

    await sleep(1500);
  } catch (err) {
    console.error(`[GitHub] Error:`, err.message);
  }

  return results;
}

// ==================== TWITTER/X JOB POSTS ====================

async function scrapeTwitterJobs() {
  // Note: Twitter/X has strict API requirements. This is a placeholder
  // In production, use Twitter API or alternatives like Nitter
  const results = [];

  try {
    const queries = [
      'hiring frontend developer',
      'looking for interns',
      'startup hiring full stack',
    ];

    for (const query of queries) {
      try {
        // Using Nitter (free alternative)
        const url = `https://nitter.net/search?q=${encodeURIComponent(query)}%20Tamil%20Nadu&s=latest`;
        console.log(`[Twitter] Searching: ${query}`);
        const { data } = await axios.get(url, { headers: HEADERS, timeout: 12000 });
        const $ = cheerio.load(data);

        $('[class*="tweet"], .timeline-item').each((_, el) => {
          try {
            const text = $(el).find('[class*="tweet-text"]').first().text().trim();
            if (text && (text.includes('hiring') || text.includes('intern'))) {
              const author = $(el).find('[class*="username"]').first().text().trim();
              results.push({
                id: uuidv4(),
                title: text.substring(0, 100),
                company: author || 'Twitter/X User',
                location: 'Remote',
                location_tag: 'Remote',
                skills: [],
                url: `https://twitter.com/search?q=${encodeURIComponent(query)}`,
                source: 'Twitter/X',
                source_category: 'Social Media',
                posted_date: new Date().toISOString().split('T')[0],
                category: 'job',
                hiring_signals: ['Tweet'],
              });
            }
          } catch (_) {}
        });

        await sleep(1500);
      } catch (err) {
        console.error(`[Twitter] Error:`, err.message);
      }
    }
  } catch (err) {
    console.error(`[Twitter] General error:`, err.message);
  }

  return results;
}

// ==================== LOCATION CLASSIFIER ====================

function classifyLocation(location) {
  if (!location) return 'Other';
  const loc = location.toLowerCase();
  const tamilNaduCities = [
    'chennai', 'coimbatore', 'madurai', 'trichy', 'tiruchirappalli',
    'salem', 'tirunelveli', 'vellore', 'erode', 'thoothukudi',
    'tiruppur', 'ranipet', 'dindigul', 'tamil nadu', 'tn',
  ];
  const nearbyCities = ['bangalore', 'bengaluru', 'hyderabad', 'kerala', 'pondicherry'];

  if (tamilNaduCities.some(c => loc.includes(c))) return 'Tamil Nadu';
  if (loc.includes('remote') && (loc.includes('india') || loc.includes('tamil'))) return 'Remote';
  if (loc.includes('remote')) return 'Remote';
  if (nearbyCities.some(c => loc.includes(c))) return 'Nearby';
  return 'Other';
}

// ==================== EXPORTS ====================

async function runExtendedScrape() {
  console.log('\n=== EXTENDED JOB DISCOVERY ===');
  const allResults = [];

  try {
    console.log('\n[1/6] Scraping company career pages...');
    const companyResults = await scrapeCompanyCareerPages();
    allResults.push(...companyResults);
    console.log(`✓ Found ${companyResults.length} jobs from company websites`);
  } catch (err) {
    console.error('Company scrape error:', err.message);
  }

  try {
    console.log('[2/6] Scraping startup websites...');
    const startupResults = await scrapeStartupWebsites();
    allResults.push(...startupResults);
    console.log(`✓ Found ${startupResults.length} jobs from startups`);
  } catch (err) {
    console.error('Startup scrape error:', err.message);
  }

  try {
    console.log('[3/6] Scraping LinkedIn hiring posts...');
    const linkedinResults = await scrapeLinkedInHiringPosts();
    allResults.push(...linkedinResults);
    console.log(`✓ Found ${linkedinResults.length} jobs from LinkedIn`);
  } catch (err) {
    console.error('LinkedIn scrape error:', err.message);
  }

  try {
    console.log('[4/6] Scraping Reddit job threads...');
    const redditResults = await scrapeRedditJobThreads();
    allResults.push(...redditResults);
    console.log(`✓ Found ${redditResults.length} jobs from Reddit`);
  } catch (err) {
    console.error('Reddit scrape error:', err.message);
  }

  try {
    console.log('[5/6] Scraping GitHub jobs...');
    const githubResults = await scrapeGitHubJobs();
    allResults.push(...githubResults);
    console.log(`✓ Found ${githubResults.length} jobs from GitHub`);
  } catch (err) {
    console.error('GitHub scrape error:', err.message);
  }

  try {
    console.log('[6/6] Scraping Twitter/X job posts...');
    const twitterResults = await scrapeTwitterJobs();
    allResults.push(...twitterResults);
    console.log(`✓ Found ${twitterResults.length} jobs from Twitter/X`);
  } catch (err) {
    console.error('Twitter scrape error:', err.message);
  }

  console.log(`\n✓ Extended scrape complete: ${allResults.length} total results`);
  return allResults;
}

module.exports = {
  runExtendedScrape,
  detectHiringSignals,
  extractJobInfo,
  scrapeCompanyCareerPages,
  scrapeStartupWebsites,
  scrapeLinkedInHiringPosts,
  scrapeRedditJobThreads,
  scrapeGitHubJobs,
  scrapeTwitterJobs,
};
