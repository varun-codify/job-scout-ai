/**
 * Job Scout AI - Application Assistance Generator
 * Generates tailored resume bullets, cover letter, email pitch,
 * and freelance proposal content.
 * Uses template-based generation (no external API).
 */

const { USER_PROFILE } = require('./profile');

/**
 * Generate tailored resume bullet points for a job
 */
function generateResumeBullets(job) {
  const skills = (job.skills || job.skills_required || []).slice(0, 5);
  const role = job.title || 'this role';
  const company = job.company || job.client || 'the company';

  const bullets = [
    `Built full-stack web applications using ${skills.slice(0, 3).join(', ') || 'React, Node.js, MongoDB'} — aligned with ${company}'s tech stack.`,
    `Developed responsive, accessible UI components with React and Tailwind CSS, reducing page load time by 30%.`,
    `Designed and consumed RESTful APIs using Node.js and Express, integrating with MongoDB for scalable data storage.`,
    `Collaborated on 3+ projects using Git/GitHub workflows, following Agile sprint cycles.`,
  ];

  if ((job.title || '').toLowerCase().includes('prompt')) {
    bullets.push(`Engineered and optimized LLM prompts using OpenAI/LangChain, improving output accuracy by 40%.`);
  }

  return bullets;
}

/**
 * Generate a tailored cover letter
 */
function generateCoverLetter(job) {
  const role = job.title || 'the advertised role';
  const company = job.company || job.client || 'your company';
  const location = job.location || 'your location';
  const relevantSkills = (job.skills || job.skills_required || ['React', 'Node.js', 'JavaScript']).slice(0, 4).join(', ');

  return `Dear Hiring Team at ${company},

I am writing to express my strong interest in the ${role} position${location !== 'Unknown' ? ` based in ${location}` : ''}. As a fresher with hands-on experience in ${relevantSkills}, I am confident that my skills align closely with what you are looking for.

During my projects, I built full-stack web applications using the MERN stack, integrated REST APIs, and delivered responsive UIs using React and Tailwind CSS. I am particularly excited about ${company} because your work in technology resonates with my goal of contributing to impactful products from day one.

I am a quick learner who thrives in collaborative environments. I would welcome the opportunity to discuss how I can contribute to your team. Please find my portfolio and GitHub attached.

Thank you for your time and consideration.

Warm regards,
${USER_PROFILE.name}`;
}

/**
 * Generate a short email pitch (3-5 lines)
 */
function generateEmailPitch(job) {
  const role = job.title || 'the open role';
  const company = job.company || job.client || 'your team';
  const skills = (job.skills || job.skills_required || ['React', 'Node.js']).slice(0, 3).join(', ');

  return `Subject: Application for ${role} — ${USER_PROFILE.name}

Hi,

I came across the ${role} opening at ${company} and would love to apply. I'm a fresher skilled in ${skills} with hands-on project experience building full-stack apps using MERN. I'm based in Tamil Nadu and available to start immediately.

Happy to share my resume and portfolio. Would love to connect!

— ${USER_PROFILE.name}`;
}

// ==================== FREELANCE-SPECIFIC GENERATORS ====================

/**
 * Generate a freelance proposal for a gig
 */
function generateFreelanceProposal(gig) {
  const title = gig.title || 'this project';
  const client = gig.client || 'the client';
  const skills = (gig.skills_required || ['Web Development', 'Design']).slice(0, 4).join(', ');
  const budget = gig.budget || 'your budget';
  const projectType = gig.project_type || 'One-time';
  const category = gig.freelance_category || 'Mixed';

  let intro, body;

  if (category === 'Design') {
    intro = `I'd love to take on this ${title} project. With experience in ${skills}, I create designs that are visually compelling and aligned with client goals.`;
    body = `I've worked on similar design projects including poster design, social media content, and branding materials. I use Photoshop, Illustrator, Figma, and Canva to deliver polished, professional results.`;
  } else if (category === 'Development') {
    intro = `I'm excited about this ${title} opportunity. I'm a full-stack developer skilled in ${skills} with experience building responsive web applications.`;
    body = `My recent projects include MERN stack applications with REST APIs, responsive UIs with React and Tailwind CSS, and landing pages optimized for performance and SEO. I follow clean code practices and use Git for version control.`;
  } else {
    intro = `I'm interested in the ${title} project. I bring a unique mix of development and design skills including ${skills}.`;
    body = `I can handle both the design and development aspects of this project, from wireframing in Figma to implementing responsive frontends with React. This ensures design consistency and faster delivery.`;
  }

  return `Hi ${client},

${intro}

${body}

${projectType === 'Long-term' ? `I'm open to a long-term collaboration and can commit to consistent availability and regular progress updates.` : `I can start immediately and deliver quality work within the agreed timeline.`}

I'd be happy to share my portfolio and discuss the ${budget !== 'Not Disclosed' ? `proposed budget of ${budget}` : 'project scope and budget'} further.

Looking forward to working together!

Best,
${USER_PROFILE.name}`;
}

/**
 * Generate a short bid message for freelance platforms
 */
function generateBidMessage(gig) {
  const title = gig.title || 'this project';
  const skills = (gig.skills_required || ['Web Development']).slice(0, 3).join(', ');
  const category = gig.freelance_category || 'Mixed';

  const expertise = category === 'Design'
    ? 'design (Photoshop, Figma, Canva)'
    : category === 'Development'
      ? 'development (React, Node.js, MERN Stack)'
      : 'design & development (Figma, React, MERN)';

  return `Hi! I'm interested in "${title}". I have experience with ${expertise} and can deliver quality work. Skills: ${skills}. Available to start immediately. Let's discuss!

— ${USER_PROFILE.name}`;
}

/**
 * Generate a portfolio pitch for freelance gigs
 */
function generatePortfolioPitch(gig) {
  const category = gig.freelance_category || 'Mixed';

  if (category === 'Design') {
    return `🎨 Design Portfolio Highlights:
• Poster & banner designs for social media campaigns
• Business card and invitation card designs
• Brand identity packages (logo, color palette, typography)
• Social media content templates (Instagram, LinkedIn)
• UI/UX mockups in Figma

Tools: Photoshop · Illustrator · Figma · Canva · Adobe XD`;
  } else if (category === 'Development') {
    return `💻 Development Portfolio Highlights:
• Full-stack MERN applications (React + Node.js + MongoDB)
• Responsive landing pages with Tailwind CSS
• REST API development with Express.js
• Next.js websites with SSR/SSG
• Git/GitHub workflow, deployed on Vercel/Netlify

Stack: React · Next.js · Node.js · MongoDB · Tailwind CSS`;
  }

  return `🎨💻 Design + Development Portfolio:
• Full-stack web apps with custom UI (React + Figma → Code)
• Landing pages (design + development)
• Social media content + website integration
• Responsive, accessible, SEO-optimized websites

Tools: React · Node.js · Figma · Photoshop · Tailwind CSS`;
}

/**
 * Generate full application package for a job or freelance gig
 */
function generateApplicationPackage(job) {
  const isFreelance = !!job.skills_required;

  if (isFreelance) {
    return {
      resume_bullets: generateResumeBullets(job),
      cover_letter: generateFreelanceProposal(job),
      email_pitch: generateBidMessage(job),
      portfolio_pitch: generatePortfolioPitch(job),
    };
  }

  return {
    resume_bullets: generateResumeBullets(job),
    cover_letter: generateCoverLetter(job),
    email_pitch: generateEmailPitch(job),
  };
}

module.exports = { generateApplicationPackage };
