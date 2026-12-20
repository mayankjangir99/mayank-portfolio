/**
 * SUMMIT — Portfolio content populated directly from Mayank Jangir's resume.
 *
 * Every chapter id in assets.js has a matching entry in `chapterContent`.
 */

export const name = 'Mayank Jangir';

export const branch = 'B.Tech Computer Science and Engineering';

export const college = 'Lovely Professional University, Punjab, India';

export const year = 'Aug 2024 – Present';

export const tagline = 'Building responsive full-stack web apps & AI-powered experiences.';

export const bio =
  'I am a Computer Science and Engineering undergraduate at Lovely Professional ' +
  'University who enjoys crafting clean, responsive web applications with Next.js, ' +
  'React.js, and modern full-stack tooling. From AI-assisted stock market tools to ' +
  'structured management platforms, I focus on clarity, usability, and real-world impact.';

export const email = 'mayankjangir9858@gmail.com';

export const phone = '+91 6378149414';

export const github = 'https://github.com/mayankjangir99';

export const linkedin = 'https://linkedin.com/in/mayankjangir';

export const resumeUrl = '/resume.pdf';

export const photo = '/images/me.jpg';

export const availableForInternships = true;

export const school = {
  name: 'Navjeevan Science School, Jaipur, Rajasthan',
  years: 'Aug 2022 – March 2024',
  highlight: 'Intermediate: PCM (Physics, Chemistry, Mathematics).',
};

export const collegeHighlight =
  'Pursuing Bachelor of Technology in Computer Science and Engineering while building full-stack web and AI projects.';

export const projects = [
  {
    id: 'student-management-system',
    title: 'Student Management System',
    date: 'Sep 26',
    description:
      'Web-based student records platform built with component-based Next.js ' +
      'and React.js architecture. Implements add, update, view, and delete ' +
      'workflows that improve code reusability, maintainability, and structured ' +
      'record accessibility.',
    tech: ['Next.js', 'React.js', 'CSS', 'JavaScript'],
    githubUrl: 'https://github.com/mayankjangir99/school-erp',
    liveUrl: 'none',
    image: '/images/projects/student-management.svg',
  },
  {
    id: 'prizm-design',
    title: 'Prizm-Design',
    date: 'Jul 26',
    description:
      'Modern interior design showcase website presenting residential and ' +
      'commercial design solutions. Features responsive portfolio, services, ' +
      'and client inquiry pages crafted for strong user engagement.',
    tech: ['Next.js', 'React.js', 'CSS'],
    githubUrl: 'https://github.com/mayankjangir99/Prizm',
    liveUrl: 'none',
    image: '/images/projects/prizm-design.svg',
  },
  {
    id: 'ai-stock-chatbot',
    title: 'AI Stock Chatbot',
    date: 'Oct 25',
    description:
      'AI-powered stock market assistant delivering real-time stock insights and ' +
      'market information. Integrates OpenAI and Alpha Vantage APIs inside a ' +
      'responsive interface to answer queries on stock trends and investments.',
    tech: ['Next.js', 'React.js', 'Tailwind CSS', 'OpenAI API', 'Alpha Vantage API'],
    githubUrl: 'https://github.com/mayankjangir99/stock_trade',
    liveUrl: 'none',
    image: '/images/projects/ai-stock-chatbot.svg',
  },
  {
    id: 'expense-sharing-for-groups',
    title: 'Expense Sharing For Groups',
    date: 'Feb 24',
    description:
      'Group expense tracking application designed to simplify tracking and ' +
      'splitting shared expenses. Includes adding expenses, calculating ' +
      'individual balances, and monitoring payments in an intuitive responsive UI.',
    tech: ['Next.js', 'React.js', 'JavaScript'],
    githubUrl: 'https://github.com/mayankjangir99/Expense-Sharing-for-Groups',
    liveUrl: 'none',
    image: '/images/projects/expense-sharing.svg',
  },
];

export const internship = {
  role: 'Full-Stack Training — Grievance Management Portal',
  organization: 'Lovely Professional University',
  duration: 'July 2026',
  description:
    'Built a full-stack grievance management portal using React, Node.js, ' +
    'Express, and MongoDB. Implemented role-based access for citizens, officers, ' +
    'and administrators, plus complaint submission, tracking, assignment, status ' +
    'updates, user, department, and announcement management.',
};

export const achievements = [
  {
    title: 'Student Management System & Prizm-Design',
    event: 'Shipped Next.js & React.js Web Platforms',
    year: '2026',
  },
  {
    title: 'Full-Stack Grievance Management Portal',
    event: 'Certified Training — Lovely Professional University',
    year: 'Jul 2026',
  },
  {
    title: 'AI Stock Market Assistant',
    event: 'OpenAI API + Alpha Vantage API Integration',
    year: 'Oct 2025',
  },
  {
    title: 'Responsive Web Design & GenAI Credentials',
    event: 'freeCodeCamp · Sololearn · Microsoft Azure',
    year: '2025',
  },
];

export const certifications = [
  {
    title: 'Responsive Web Design',
    issuer: 'freeCodeCamp',
    year: 'Oct 25',
    link: 'https://www.freecodecamp.org',
  },
  {
    title: 'Generative AI in Practice',
    issuer: 'Sololearn',
    year: 'May 25',
    link: 'https://www.sololearn.com',
  },
  {
    title: 'Cyber Connect',
    issuer: 'Microsoft Azure',
    year: 'Azure',
    link: 'https://azure.microsoft.com',
  },
];

export const skills = [
  {
    category: 'Languages',
    items: ['C++', 'Python', 'C', 'JavaScript', 'HTML', 'CSS'],
  },
  {
    category: 'Frameworks & Libraries',
    items: ['Next.js', 'React.js', 'Tailwind CSS', 'Responsive Design'],
  },
  {
    category: 'Databases',
    items: ['MongoDB', 'MS SQL Server', 'Supabase'],
  },
  {
    category: 'Developer Tools',
    items: ['Git', 'GitHub', 'VS Code'],
  },
  {
    category: 'Soft Skills',
    items: ['Problem Solving', 'Quick Learning', 'Teamwork', 'Communication'],
  },
];

export const hobbies = [
  {
    name: 'Problem Solving',
    emoji: '🧩',
    note: 'Breaking down full-stack challenges and DSA problems step by step.',
  },
  {
    name: 'AI & Market Tech',
    emoji: '📈',
    note: 'Exploring real-time APIs and generative AI workflows.',
  },
  {
    name: 'Interface Craft',
    emoji: '🎨',
    note: 'Designing clean, responsive layouts across desktop and mobile.',
  },
  {
    name: 'Continuous Learning',
    emoji: '🚀',
    note: 'Picking up new frameworks, cloud tools, and engineering habits quickly.',
  },
];

export const chapterContent = {
  'base-camp': {
    kicker: '01 / Base Camp',
    title: name,
    body: tagline,
  },
  'the-trail': {
    kicker: '02 / The Trail',
    title: 'About Me',
    body: bio,
  },
  school: {
    kicker: '03 / Checkpoint',
    title: 'School',
    body: `${school.name} (${school.years}) — ${school.highlight}`,
  },
  college: {
    kicker: '04 / Ridge Camp',
    title: 'College',
    body: `${college} · ${year} · ${branch}. ${collegeHighlight}`,
  },
  projects: {
    kicker: '05 / Expeditions',
    title: 'Projects',
    body: 'Four shipped web platforms — click any card or trail marker to inspect details.',
  },
  internship: {
    kicker: '06 / Training',
    title: 'LPU Training',
    body: `${internship.role} at ${internship.organization} (${internship.duration}). ${internship.description}`,
  },
  achievements: {
    kicker: '07 / Ascent Log',
    title: 'Milestones',
    body: 'Key engineering milestones and training completed along the climb.',
  },
  skills: {
    kicker: '08 / Skills Summary',
    title: 'Skills & Tools',
    body: 'Languages, frameworks, databases, developer tools, and soft skills.',
  },
  certifications: {
    kicker: '09 / Field Credentials',
    title: 'Certifications',
    body: 'Hover or focus any credential to reveal its issuer.',
  },
  hobbies: {
    kicker: '10 / Interests',
    title: 'Strengths & Focus',
    body: 'What drives my day-to-day building and learning.',
  },
  summit: {
    kicker: '11 / Summit',
    title: 'Contact',
    body: 'Thanks for climbing through my portfolio. Reach out to collaborate or discuss internships.',
  },
};
