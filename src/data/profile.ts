// Single source of truth for profile content (from resume / LinkedIn and GitHub).
export const profile = {
  name: "Daksh Kumar Shah",
  role: "Software Developer & ML Engineer @ Alcatel-Lucent Enterprise",
  location: "Bengaluru, India",
  email: "dakshshah215@gmail.com",
  phone: "+91 7665424588",
  github: "https://github.com/dakshshah05",
  githubUser: "dakshshah05",
  linkedin: "https://www.linkedin.com/in/daksh-kumar-shah/",
  instagram: "https://instagram.com/dakshshah.05",
  resume: "/Daksh_Kumar_Shah.pdf",
  education: {
    school: "Christ (Deemed to be University)",
    degree: "Bachelor of Computer Applications",
    years: "2024 – 2027",
  },
  summary:
    "I build AI-driven products end to end: from Python and ML pipelines to polished React interfaces. I like turning messy real-world problems — energy waste, disaster dispatch, legal access, LLM security — into tools people actually use.",
};

export const achievements = [
  {
    title: "1st Place · National Science Day",
    org: "CHRIST (Deemed to be University)",
    date: "Feb 2025",
    blurb: "First place in the university's National Science Day competition.",
    tone: "#5eead4",
    icon: "🏆",
  },
  {
    title: "1st Place · Dezyra Debugging Challenge",
    org: "CHRIST (Deemed to be University)",
    date: "Mar 2025",
    blurb: "First place in Dezyra, the university's debugging challenge.",
    tone: "#a78bfa",
    icon: "🐞",
  },
  {
    title: "IBM Bob Hackathon",
    org: "IBM × LabLab AI",
    date: "Apr 2025",
    blurb: "Took part in IBM's Bob hackathon, run with LabLab AI.",
    tone: "#60a5fa",
    icon: "⚡",
  },
  {
    title: "Galactic Problem Solver",
    org: "NASA",
    date: "Jul 2024",
    blurb: "Galactic Problem Solver certificate from NASA.",
    tone: "#f472b6",
    icon: "🚀",
  },
  {
    title: "Python Programming",
    org: "Microsoft × Coursera",
    date: "Jun 2024",
    blurb: "Python Programming certificate from Microsoft, via Coursera.",
    tone: "#fbbf24",
    icon: "🐍",
  },
];

export const skills = [
  { name: "Python", level: 90, info: "ML pipelines, FastAPI, OpenCV, automation" },
  { name: "JavaScript", level: 88, info: "React, Node.js, Express, Canvas" },
  { name: "TypeScript", level: 78, info: "React 19, Vite, typed APIs" },
  { name: "AI / ML", level: 82, info: "NLP, GenAI, prompt engineering, LLM security" },
  { name: "SQL & Data", level: 75, info: "MySQL, Supabase, Firestore" },
  { name: "Cloud & DevOps", level: 70, info: "Vercel, Render, Firebase, Cloudinary, Git" },
];

export const stack = [
  "Python", "JavaScript", "TypeScript", "React", "Node.js", "Express", "FastAPI",
  "OpenCV", "Supabase", "Firebase", "MongoDB", "MySQL", "Django", "Java", "C++",
  "Tailwind", "Three.js", "GSAP", "Vercel", "Git",
  // from the skill notes above and the original stack logos
  "Next.js", "NLP", "GenAI", "Firestore", "Render", "Cloudinary",
];

// Fallback when the GitHub API is rate-limited or offline.
export const fallbackRepos = [
  { name: "maitri", language: "TypeScript", homepage: "https://maitri-vert.vercel.app" },
  { name: "owasp-ai-security-poc", language: "Python", homepage: "" },
  { name: "ProofPilot", language: "TypeScript", homepage: "" },
  { name: "daa", language: "JavaScript", homepage: "https://daa-woad.vercel.app" },
  { name: "sdg-registration", language: "TypeScript", homepage: "https://sdg-registration.vercel.app" },
  { name: "LegalSathi", language: "JavaScript", homepage: "https://legal-sathi-rho.vercel.app" },
  { name: "NLP-Project", language: "TypeScript", homepage: "https://nlp-project-kappa.vercel.app" },
  { name: "student-dashboard", language: "Python", homepage: "" },
  { name: "SevaSetu", language: "JavaScript", homepage: "https://seva-setu-pink.vercel.app" },
  { name: "AI_CIA", language: "JavaScript", homepage: "https://ai-cia-pearl.vercel.app" },
  { name: "NSD", language: "JavaScript", homepage: "https://smart-energy-system-beta.vercel.app" },
  { name: "Accounts-Website", language: "JavaScript", homepage: "https://accounts-website-chi.vercel.app" },
  { name: "Planigo", language: "JavaScript", homepage: "https://planigo-rouge.vercel.app" },
  { name: "HojaiFood", language: "JavaScript", homepage: "https://hojai-food.vercel.app" },
  { name: "YellowForm", language: "JavaScript", homepage: "https://yellow-form.vercel.app" },
  { name: "cs_department_portal", language: "Python", homepage: "" },
];
