export interface EducationItem {
  period: string;
  degree: string;
  institution: string;
  note?: string;
}

export interface CredentialItem {
  title: string;
  issuer: string;
  date?: string;
}

export interface GithubProjectItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  stack: string[];
  repoUrl: string;
  demoUrl?: string;
}

export const PROFILE = {
  name: "Uzma Akthar",
  role: "Full Stack (RAG & Agentic) AI/ML Engineer",
  email: "aiinfo365@gmail.com",
  phone: "+923362710451",
  phoneDisplay: "+92 336 271 0451",
  linkedin: "https://www.linkedin.com/in/uzma-akhtar-4666b35a",
  github: "https://github.com/Uzmaakhter110",
  targetMarket: "Remote & Onsite Roles",
  avatarPath:
    "/assets/aistudio/Screenshot_2026-12-13-15-53-58-788_com.linkedin.android-edit_16779321.jpg",
  summary:
    "Full Stack AI/ML Engineer specializing in Retrieval-Augmented Generation (RAG), stateful multi-agent systems (LangChain, LangGraph & CrewAI), bilingual Arabic/English NLP, and LLM evaluation & red-teaming. Builds reproducible ML benchmarks and containerized FastAPI & Docker microservices backed by open-source GitHub repositories.",
  employment: {
    period: "Present",
    title: "Full Stack (RAG & Agentic) AI/ML Engineer",
    highlights: [
      "Built and integrated stateful Agentic AI solutions (LangChain, LangGraph & CrewAI) orchestrating external tools, Pydantic schemas, and deterministic compliance checks to execute complex, multi-step workflows.",
      "Architected bilingual (English/Arabic) RAG engines, hybrid LLM red-team guardrails, and graph-based AML fraud models with reproducible ablation benchmarks published on GitHub.",
      "Designed and containerized scalable microservices using FastAPI and Docker to host and serve AI models, retrieval pipelines, and multi-agent endpoints via reliable REST APIs.",
      "Produced technical educational videos and articles demystifying AI workflows, agent orchestration, and engineering best practices.",
      "Demonstrated strong algorithmic problem-solving with 250+ LeetCode solutions and participation in MIT Coding Contest 2025, Advent of Code 2025, Advent of Code 2024, and UC Berkeley CALIGO.",
    ],
  },
  education: [
    {
      period: "Apr 2026 – Jun 2027",
      degree: "PGD (Post Graduate Diploma), Data Science & Artificial Intelligence",
      institution: "NED University of Engineering and Technology",
    },
    {
      period: "Jan 2005 – Jan 2008",
      degree: "Bachelor's Degree, Computer Science",
      institution: "Karachi University",
    },
  ] as EducationItem[],
  skillGroups: [
    {
      label: "Agentic AI & ML Serving",
      items: [
        "LangChain, LangGraph & CrewAI",
        "Bilingual RAG (FAISS / BM25)",
        "LLM Eval & Red-Teaming",
        "FastAPI & Docker",
        "REST APIs",
      ],
    },
    {
      label: "Applied ML, NLP, RDBMS & Full-Stack",
      items: [
        "PyTorch & Transformers",
        "MySQL 8.0 (ACID / EXPLAIN / CTEs)",
        "LightGBM & NetworkX",
        "SHAP & Calibration",
        "Python & TypeScript",
        "React & Tailwind CSS",
      ],
    },
    {
      label: "Algorithms & Competitive Foundations",
      items: ["Problem-Solving", "Algorithmic Thinking", "LeetCode 250+"],
    },
  ],
  hackathons: [
    {
      title: "The Internet of Agents Hackathon @ Solana Skyline",
      issuer: "LabLab.ai",
      date: "Sep 2025",
    },
    {
      title: "Llama 3 Hackathon",
      issuer: "LabLab.ai",
      date: "May 2025",
    },
    {
      title: "Generative AI Hackathon with IBM watsonx",
      issuer: "LabLab.ai",
    },
    {
      title: "Fall in Love with DeepSeek Hackathon",
      issuer: "LabLab.ai",
    },
    {
      title: "Custom GPT Hackathon",
      issuer: "LabLab.ai",
    },
    {
      title: "AI Agents Hack with LabLab and MindsDB",
      issuer: "LabLab.ai",
    },
    {
      title: "/execute: AI Genesis Hackathon",
      issuer: "LabLab.ai",
    },
    {
      title: "Falcon Hackathon",
      issuer: "LabLab.ai",
    },
  ] as CredentialItem[],
  competitions: [
    {
      title: "MIT Coding Contest 2025",
      issuer: "Massachusetts Institute of Technology",
      date: "2025",
    },
    {
      title: "Advent of Code 2025",
      issuer: "Global Coding Challenge",
      date: "Dec 2025",
    },
    {
      title: "CS50x Puzzle Day 2025",
      issuer: "Harvard CS50x",
      date: "Apr 2025",
    },
    {
      title: "CALIGO Competition",
      issuer: "University of California, Berkeley",
      date: "Dec 2024",
    },
    {
      title: "Advent of Code 2024",
      issuer: "Global Coding Challenge",
      date: "Dec 2024",
    },
  ] as CredentialItem[],
  certifications: [
    {
      title: "CrewAI Initial Multiagent Course",
      issuer: "CrewAI — AI & Agent Development",
    },
    {
      title: "Google Soft Skill Program",
      issuer: "PAFLA (Pakistan Freelancers Association)",
      date: "Aug 2024",
    },
    {
      title: "Data Science & AI Certifications (2 Certificates)",
      issuer: "Great Learning",
    },
  ] as CredentialItem[],
  githubProjects: [
    {
      id: "crunch-crisis-reasoning",
      title: "CRUNCH — Crisis Reasoning Under Novel Constraints",
      category: "Agentic Reasoning & Decision AI",
      summary:
        "Applied AI reasoning system built to evaluate complex crisis scenarios under novel, shifting operational constraints and produce structured decision guidance.",
      stack: ["Agentic AI", "LLM Reasoning", "Constraint Evaluation"],
      repoUrl:
        "https://github.com/Uzmaakhter110/CRUNCH-Crisis-Reasoning-Under-Novel-Constraints-",
    },
    {
      id: "coolscope-urban-heat",
      title: "CoolScope — Urban Heat Intelligence",
      category: "Geospatial Simulation & Climate AI",
      summary:
        "Block-level heat diagnosis and cooling-simulation tool for city planners across Karachi, Lahore, Phoenix, Madrid, Cairo, and Athens. Click any grid block to diagnose heat burden and simulate cooling interventions with instant cost, ROI, and health impact estimates.",
      stack: ["TypeScript", "React", "TanStack Start", "Tailwind CSS", "Lovable"],
      repoUrl:
        "https://github.com/Uzmaakhter110/CoolScope-Urban-Heat-Intelligence-https-lovable.dev-projects-e223cecb-38ce-46c7-892d-c0deed767a16",
      demoUrl:
        "https://lovable.dev/projects/e223cecb-38ce-46c7-892d-c0deed767a16",
    },
  ] as GithubProjectItem[],
};
