/**
 * Job Scout AI - User Profile
 * Edit this file to match YOUR skills and preferences.
 */

const USER_PROFILE = {
  name: 'Varun',
  target_roles: ['Frontend Developer', 'Full Stack Developer', 'Prompt Engineer', 'Web Designer', 'Graphic Designer'],
  location_preference: ['Tamil Nadu', 'Remote', 'Nearby'],

  // Current skill set
  skills: [
    'HTML', 'CSS', 'JavaScript', 'TypeScript',
    'React', 'Next.js', 'Tailwind CSS', 'Bootstrap',
    'Node.js', 'Express.js', 'REST API',
    'MongoDB', 'Mongoose',
    'Git', 'GitHub',
    'Prompt Engineering', 'ChatGPT', 'LangChain',
    'Python', 'Figma',
    'MERN Stack', 'Vercel', 'Netlify',
    // Design skills
    'Photoshop', 'Illustrator', 'Canva',
    'UI/UX Design', 'Responsive Design',
    'Landing Page Design', 'Social Media Design',
  ],

  // Experience level
  experience_level: 'fresher', // fresher | junior | mid

  // Preferred compensation (monthly stipend in INR or annual CTC in LPA)
  min_stipend_inr: 5000,
  min_salary_lpa: 3,

  // Freelance preferences
  min_budget_usd: 50,
  min_budget_inr: 3000,
  preferred_project_types: ['One-time', 'Long-term'],
};

// Normalized skills for fuzzy matching
USER_PROFILE.skills_normalized = USER_PROFILE.skills.map(s => s.toLowerCase().trim());

module.exports = { USER_PROFILE };
