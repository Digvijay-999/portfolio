// Site-wide facts. Every line traces to docs/FACTS.md or docs/SPEC.md.

export const site = {
  name: "Digvijay Patil",
  short: "Dig",
  role: "Full-stack developer · backend focus",
  heroLine: "Full-stack developer with a backend focus. I also build GenAI and data systems.",
  location: "Pune, Maharashtra, India",
  timezone: "Asia/Kolkata",
  email: "digvijay.patil.s.116@kalvium.community",
  links: {
    github: "https://github.com/Digvijay-999",
    linkedin: "https://www.linkedin.com/in/digvijay-patil-732035379",
    leetcode: "https://leetcode.com/u/diggu__99/",
    resume: "/resume.pdf",
  },
  githubUser: "Digvijay-999",
  education: {
    degree: "B.Tech, Computer Science",
    school: "Kalvium, MIT-ADT University, Pune",
    years: "2025–2029",
    cgpa: "8.68 / 10",
  },
  certification: { name: "AWS Certified Cloud Practitioner", by: "Amazon Web Services", year: "2026" },
  achievement: {
    name: "Smart India Hackathon internal winner",
    years: "2025 and 2026",
    detail: "Built GeoRecon AI's 3D reconstruction pipeline.",
  },
  community: { name: "Member, AWS Student Builder Group", where: "MIT-ADT University", year: "2026" },
  offKeyboard: "A diploma in tabla, and basketball at state level.",
} as const;

export const experience = [
  {
    when: "2025, 2026",
    title: "Smart India Hackathon internal winner",
    body: "Won the internal round in 2025 and 2026. Built GeoRecon AI's 3D reconstruction pipeline.",
    href: "#georecon",
  },
  {
    when: "",
    title: "Frontend development work",
    body: "Frontend development work.",
  },
  {
    when: "",
    title: "Team projects",
    body: "StageSync: backend and Firebase lead. Stucart: the storefront frontend.",
    href: "#stagesync",
  },
  {
    when: "2026",
    title: "AWS Certified Cloud Practitioner",
    body: "Amazon Web Services.",
  },
] as const;
