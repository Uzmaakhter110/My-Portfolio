import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, FileText, Github, Linkedin, Lock, Mail, Phone, Play, Search } from "lucide-react";
import {
  HERO_IMAGE_PATH,
  PORTFOLIO_PROJECTS,
  type PortfolioProject,
  type ProjectCategory,
  type TargetEmployer,
} from "./data/projects";
import { PROFILE } from "./data/profile";
import { ProjectVisual } from "./components/ProjectVisual";
import { LiveModelSandbox } from "./components/LiveModelSandbox";
import { ProjectModal, type ProjectModalTab } from "./components/ProjectModal";
import { INTERACTIVE_FRONTEND_IDS } from "./components/demos/ProjectFrontendRouter";
import { CrunchModal } from "./components/demos/CrunchCrisisDemo";
import { CoolScopeModal } from "./components/demos/CoolScopeDemo";
import { ResumeDrawer } from "./components/ResumeDrawer";
import { OwnerUnlockModal } from "./components/OwnerUnlockModal";

const SHORTLIST_STORAGE_KEY = "uzma_akthar_portfolio_shortlist_v3";
const DEFAULT_SHORTLIST = [
  "najdi-nlp",
  "sama-zatca-rag",
  "fintech-fraud-graph",
  "etimad-rfp-agent",
  "sovereign-llm-eval",
  "arabic-call-center",
  "groq-multiformat-rag",
  "safesql-finledger",
];

type OwnerVisibilityFilter = "all" | "public" | "hidden";

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory>("All");
  const [ownerVisibility, setOwnerVisibility] = useState<OwnerVisibilityFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeModalProject, setActiveModalProject] = useState<PortfolioProject | null>(null);
  const [modalInitialTab, setModalInitialTab] = useState<ProjectModalTab>("blueprint");
  const [activeLabProjectId, setActiveLabProjectId] = useState<string>(PORTFOLIO_PROJECTS[0].id);

  function openProjectModal(project: PortfolioProject, tab: ProjectModalTab = "blueprint") {
    setModalInitialTab(tab);
    setActiveModalProject(project);
  }
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [crunchModalOpen, setCrunchModalOpen] = useState(false);
  const [coolScopeModalOpen, setCoolScopeModalOpen] = useState(false);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [ownerToken, setOwnerToken] = useState<string | null>(null);
  const [hiddenProjects, setHiddenProjects] = useState<PortfolioProject[]>([]);
  const [targetEmployers, setTargetEmployers] = useState<TargetEmployer[]>([]);
  const [heroImgError, setHeroImgError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const isOwnerMode = Boolean(ownerToken);

  const allAccessibleProjects = useMemo(
    () => (isOwnerMode ? [...PORTFOLIO_PROJECTS, ...hiddenProjects] : PORTFOLIO_PROJECTS),
    [isOwnerMode, hiddenProjects]
  );

  const availableCategories = useMemo<ProjectCategory[]>(() => {
    const present = new Set(allAccessibleProjects.map((p) => p.category));
    const ordered: ProjectCategory[] = ["All"];
    (
      [
        "Arabic NLP & LLMs",
        "Enterprise Agents & RAG",
        "FinTech & Tabular ML",
        "Vision & Time-Series",
      ] as const
    ).forEach((cat) => {
      if (present.has(cat)) ordered.push(cat);
    });
    return ordered;
  }, [allAccessibleProjects]);

  const [shortlistIds, setShortlistIds] = useState<string[]>(() => {
    try {
      const saved = window.localStorage.getItem(SHORTLIST_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage access errors in restricted frames
    }
    return DEFAULT_SHORTLIST;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(SHORTLIST_STORAGE_KEY, JSON.stringify(shortlistIds));
    } catch {
      // Ignore storage errors
    }
  }, [shortlistIds]);

  // Dynamically resolve canonical and OpenGraph/Twitter absolute URLs for SEO & social cards
  useEffect(() => {
    try {
      const origin = window.location.origin;
      const canonicalUrl = origin + window.location.pathname;
      const canonicalEl = document.getElementById("canonical-url") as HTMLLinkElement | null;
      if (canonicalEl) canonicalEl.href = canonicalUrl;
      const ogUrlEl = document.getElementById("og-url") as HTMLMetaElement | null;
      if (ogUrlEl) ogUrlEl.content = canonicalUrl;
      const absoluteAvatar = origin + PROFILE.avatarPath;
      const ogImgEl = document.getElementById("og-image") as HTMLMetaElement | null;
      if (ogImgEl) ogImgEl.content = absoluteAvatar;
      const twImgEl = document.getElementById("twitter-image") as HTMLMetaElement | null;
      if (twImgEl) twImgEl.content = absoluteAvatar;
    } catch {
      // Ignore DOM access errors in restricted environments
    }
  }, []);

  // Discreet keyboard shortcut (Ctrl+Shift+O / Cmd+Shift+O) to open Owner Access
  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "o") {
        e.preventDefault();
        if (!isOwnerMode) {
          setOwnerModalOpen(true);
        }
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [isOwnerMode]);

  const visibleShortlistIds = useMemo(() => {
    const accessibleSet = new Set(allAccessibleProjects.map((p) => p.id));
    return shortlistIds.filter((id) => accessibleSet.has(id));
  }, [allAccessibleProjects, shortlistIds]);

  const filteredProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allAccessibleProjects.filter((project) => {
      if (isOwnerMode) {
        if (ownerVisibility === "public" && project.isOwnerOnly) return false;
        if (ownerVisibility === "hidden" && !project.isOwnerOnly) return false;
      }
      const matchesCategory =
        selectedCategory === "All" || project.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      const searchable = [
        project.title,
        project.tagline,
        project.category,
        project.domainSlug,
        ...project.targetCompanies,
        ...project.modelStack,
      ]
        .join(" ")
        .toLowerCase();
      return searchable.includes(query);
    });
  }, [allAccessibleProjects, isOwnerMode, ownerVisibility, selectedCategory, searchQuery]);

  const activeLabProject = useMemo(
    () =>
      allAccessibleProjects.find((p) => p.id === activeLabProjectId) ?? PORTFOLIO_PROJECTS[0],
    [allAccessibleProjects, activeLabProjectId]
  );

  function toggleShortlist(id: string) {
    setShortlistIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function applyEmployerBundle(projectIds: string[]) {
    setShortlistIds(projectIds);
    setDrawerOpen(true);
  }

  async function handleLockOwnerMode() {
    if (ownerToken) {
      try {
        await fetch("/api/owner/lock", {
          method: "POST",
          headers: { "x-owner-token": ownerToken },
        });
      } catch {
        // Ignore network errors while locking locally
      }
    }
    setOwnerToken(null);
    setHiddenProjects([]);
    setTargetEmployers([]);
    setOwnerVisibility("all");
    setSelectedCategory("All");
    if (activeModalProject?.isOwnerOnly) {
      setActiveModalProject(null);
    }
    if (!PORTFOLIO_PROJECTS.some((p) => p.id === activeLabProjectId)) {
      setActiveLabProjectId(PORTFOLIO_PROJECTS[0].id);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B]">
      {/* Strict 3-zone, 1-row Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-[#E4E4E7] bg-[#FAFAFA]/95 backdrop-blur-sm print:hidden">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#09090B] whitespace-nowrap shrink-0"
          >
            {PROFILE.name}
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B]"
          >
            <a
              href="#about"
              className="hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
            >
              About
            </a>
            <a
              href="#projects"
              className="hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
            >
              Projects
            </a>
            <a
              href="#credentials"
              className="hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
            >
              Credentials
            </a>
            {isOwnerMode && (
              <>
                <a
                  href="#live-lab"
                  className="hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
                >
                  Live Lab (Admin)
                </a>
                <a
                  href="#employers"
                  className="hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0"
                >
                  Employer Fit
                </a>
              </>
            )}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#09090B] px-4 py-2 text-xs font-medium text-white hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              Full CV
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="print:hidden">
        {/* Split-Screen Editorial Personal Hero */}
        <section className="mx-auto max-w-[1280px] px-6 pt-12 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-7 py-1">
              <div className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[#D4D4D8] bg-[#E4E4E7]">
                      {!avatarError ? (
                        <img
                          src={PROFILE.avatarPath}
                          alt="Portrait of Uzma Akthar, Full Stack RAG and Agentic AI/ML Engineer"
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarError(true)}
                          className="h-full w-full scale-[1.12] object-cover object-center"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#09090B] font-display text-xl font-semibold text-white">
                          UA
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="font-display text-lg font-semibold text-[#09090B]">
                        {PROFILE.name}
                      </p>
                      <p className="text-xs text-[#52525B]">
                        {PROFILE.role} · {PROFILE.targetMarket}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-[#3F3F46]">
                        <a
                          href={`mailto:${PROFILE.email}`}
                          className="inline-flex items-center gap-1.5 hover:text-[#2563EB] transition-colors"
                        >
                          <Mail className="h-3.5 w-3.5 text-[#71717A]" />
                          <span>{PROFILE.email}</span>
                        </a>
                        <a
                          href={`tel:${PROFILE.phone}`}
                          className="inline-flex items-center gap-1.5 font-mono tabular-nums hover:text-[#2563EB] transition-colors"
                        >
                          <Phone className="h-3.5 w-3.5 text-[#71717A]" />
                          <span>{PROFILE.phoneDisplay}</span>
                        </a>
                      </div>
                    </div>
                  </div>

                  <div className="relative z-10 flex flex-wrap items-center gap-3">
                    <a
                      href={PROFILE.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={PROFILE.linkedin}
                      aria-label={`Open LinkedIn profile (${PROFILE.linkedin})`}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
                    >
                      <Linkedin className="pointer-events-none h-4 w-4 shrink-0 text-[#0A66C2]" />
                      <span>LinkedIn</span>
                      <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                    </a>
                    <a
                      href={PROFILE.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={PROFILE.github}
                      aria-label={`Open GitHub profile (${PROFILE.github})`}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
                    >
                      <Github className="pointer-events-none h-4 w-4 shrink-0 text-[#09090B]" />
                      <span>GitHub</span>
                      <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                    </a>
                  </div>
                </div>

                <h1
                  className="font-display font-semibold tracking-tight text-[#09090B] text-balance"
                  style={{ fontSize: "clamp(2.2rem, 3.8vw, 3.5rem)", lineHeight: 1.07 }}
                >
                  Agentic AI, NLP systems, and production ML engineering
                </h1>

                <p className="max-w-xl text-base leading-relaxed text-[#52525B]">
                  {PROFILE.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <a
                  href="#projects"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-6 py-3 text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                >
                  Explore Flagship Projects
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="text-sm font-medium text-[#09090B] underline decoration-[#D4D4D8] underline-offset-4 hover:decoration-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  View Full CV
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              {!heroImgError ? (
                <div className="relative h-72 sm:h-96 lg:h-full min-h-[360px] w-full overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#E4E4E7]">
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="Modern geometric glass architectural skyline representing enterprise AI and FinTech engineering"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-6 py-5">
                    <p className="text-xs font-medium text-white/95">
                      Production AI Systems, Multi-Agent Orchestration &amp; NLP Engineering
                    </p>
                    <p className="text-xs text-white/75 mt-0.5">
                      FastAPI · Docker · LangChain · LangGraph · CrewAI · Arabic NLP · Enterprise RAG
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex h-72 sm:h-96 lg:h-full min-h-[360px] w-full flex-col justify-between rounded-2xl border border-[#E4E4E7] bg-[#18181B] p-8 text-white">
                  <span className="font-mono text-xs text-white/60">UZMA AKTHAR · AI &amp; ML</span>
                  <p className="font-display text-2xl font-semibold">
                    Agentic AI, Arabic NLP &amp; Production ML Portfolio
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Full-width 4-column quantitative proof strip below the hero split */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-[#E4E4E7] py-7">
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#09090B] tabular-nums">
                {PORTFOLIO_PROJECTS.filter((p) => Boolean(p.notebookUrl)).length +
                  PROFILE.githubProjects.length}
              </p>
              <p className="mt-1 text-sm font-medium text-[#18181B]">Verified GitHub Repos</p>
              <p className="mt-0.5 text-xs text-[#71717A]">
                {PORTFOLIO_PROJECTS.filter((p) => Boolean(p.notebookUrl)).length} Flagship Notebooks + CRUNCH &amp; CoolScope
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#09090B] tabular-nums">
                {allAccessibleProjects.length}
              </p>
              <p className="mt-1 text-sm font-medium text-[#18181B]">Flagship AI Systems</p>
              <p className="mt-0.5 text-xs text-[#71717A]">
                NLP, Multi-Format RAG, MySQL RDBMS, Fraud &amp; Voice AI
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#09090B] tabular-nums">
                8
              </p>
              <p className="mt-1 text-sm font-medium text-[#18181B]">LabLab.ai Hackathons</p>
              <p className="mt-0.5 text-xs text-[#71717A]">
                Solana Skyline, Llama 3, IBM watsonx
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#2563EB] tabular-nums">
                250+
              </p>
              <p className="mt-1 text-sm font-medium text-[#18181B]">LeetCode &amp; Contests</p>
              <p className="mt-0.5 text-xs text-[#71717A]">
                MIT 2025, Advent of Code, UC Berkeley
              </p>
            </div>
          </div>
        </section>

        {/* Subtle Editorial Marquee Divider */}
        <div
          aria-hidden="true"
          className="overflow-hidden border-y border-[#E4E4E7] bg-white py-3.5 text-xs font-mono text-[#71717A]"
        >
          <div className="animate-marquee whitespace-nowrap">
            {[0, 1].map((loop) => (
              <span key={loop} className="inline-flex items-center gap-8 pr-8">
                <span>fastapi &amp; docker serving</span>
                <span>·</span>
                <span>agentic ai &amp; crewai</span>
                <span>·</span>
                <span>langgraph &amp; pydantic v2</span>
                <span>·</span>
                <span>najdi &amp; khaleeji nlp</span>
                <span>·</span>
                <span>sama &amp; zatca hybrid rag</span>
                <span>·</span>
                <span>sarie fraud graphsage</span>
                <span>·</span>
                <span>etimad langgraph agents</span>
                <span>·</span>
                <span>llm eval &amp; red-team arena</span>
                <span>·</span>
                <span>faster-whisper voice ai</span>
                <span>·</span>
                <span>python · typescript · react</span>
                <span>·</span>
              </span>
            ))}
          </div>
        </div>

        {/* Section 01: Experience, Skills & Academic Background */}
        <section id="about" className="mx-auto max-w-[1280px] px-6 py-16 lg:py-24">
          <div className="max-w-2xl space-y-2 pb-10 border-b border-[#E4E4E7]">
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B] text-balance">
              01. Experience, Stack &amp; Academic Foundation
            </h2>
            <p className="text-sm sm:text-base text-[#52525B] leading-relaxed">
              Bridging production RAG &amp; agentic AI systems, containerized ML microservices,
              and verifiable data science engineering for high-impact teams.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-7 space-y-10">
              <div className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-semibold text-[#09090B]">
                    {PROFILE.employment.title}
                  </h3>
                  <span className="font-mono text-xs text-[#2563EB]">
                    {PROFILE.employment.period}
                  </span>
                </div>

                <ul className="divide-y divide-[#E4E4E7] border-y border-[#E4E4E7]">
                  {PROFILE.employment.highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 py-3.5 text-sm leading-relaxed text-[#3F3F46]"
                    >
                      <span className="font-mono text-xs text-[#2563EB] mt-0.5 tabular-nums">
                        0{idx + 1}.
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4">
                <h3 className="font-display text-lg font-semibold text-[#09090B]">
                  Core AI, ML &amp; Full-Stack Engineering Stack
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 border-t border-[#E4E4E7] pt-5">
                  {PROFILE.skillGroups.map((group) => (
                    <div key={group.label} className="space-y-2">
                      <p className="text-xs font-medium text-[#71717A]">{group.label}</p>
                      <p className="text-sm leading-relaxed text-[#09090B]">
                        {group.items.join(" · ")}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <h3 className="font-display text-xl font-semibold text-[#09090B]">
                Education
              </h3>
              <div className="divide-y divide-[#E4E4E7] border-y border-[#E4E4E7]">
                {PROFILE.education.map((edu) => (
                  <div key={edu.degree} className="py-5 space-y-1.5">
                    <p className="font-mono text-xs text-[#2563EB] tabular-nums">
                      {edu.period}
                    </p>
                    <p className="font-display text-base font-semibold text-[#09090B]">
                      {edu.degree}
                    </p>
                    <p className="text-sm text-[#52525B]">{edu.institution}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[#E4E4E7] bg-white p-5 space-y-2">
                <p className="text-xs font-medium text-[#71717A]">
                  Technical Communication &amp; AI Education
                </p>
                <p className="text-sm leading-relaxed text-[#18181B]">
                  Produces technical video walkthroughs and written guides explaining
                  production AI workflows, multi-agent tool orchestration, and automation
                  architecture best practices for developers and business stakeholders.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 02: Flagship Projects (6 Public, +4 Private Drafts only when Owner Mode is unlocked) */}
        <section
          id="projects"
          className="border-t border-[#E4E4E7] bg-white py-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1280px] px-6">
            {isOwnerMode && (
              <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#D4D4D8] bg-[#FAFAFA] px-5 py-3.5">
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[#09090B]">
                    Owner Mode Active · 7 Public Projects, 4 Hidden Drafts &amp; Private Employer Matrix
                  </p>
                  <p className="text-xs text-[#71717A]">
                    Public visitors only see projects 01–07. Hidden drafts 08–11 and Section 05 are locked on the server.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-1 rounded-lg bg-[#E4E4E7]/70 p-1">
                    {(
                      [
                        { id: "all", label: `All (${allAccessibleProjects.length})` },
                        { id: "public", label: `Public (${PORTFOLIO_PROJECTS.length})` },
                        { id: "hidden", label: `Hidden (${hiddenProjects.length})` },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setOwnerVisibility(opt.id)}
                        className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          ownerVisibility === opt.id
                            ? "bg-white text-[#09090B] shadow-xs"
                            : "text-[#52525B] hover:text-[#09090B]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleLockOwnerMode}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#09090B] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    Lock Owner Mode
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-[#E4E4E7]">
              <div className="space-y-2 max-w-2xl">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B] text-balance">
                  {isOwnerMode
                    ? "02. All Portfolio Projects (Public & Owner Vault)"
                    : "02. Seven Flagship AI, ML & NLP Systems"}
                </h2>
                <p className="text-sm sm:text-base text-[#52525B] leading-relaxed">
                  {isOwnerMode
                    ? "Public independent flagship systems (01–07) alongside your 4 private server-locked drafts (08–11)."
                    : "Independent applied AI systems with live interactive browser frontends, verified GitHub notebooks, and reproducible ablation benchmarks."}
                </p>
              </div>

              <div className="relative w-full lg:w-72 shrink-0">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter by model, stack, or domain..."
                  aria-label="Filter projects by model, stack, or domain"
                  className="w-full rounded-lg border border-[#D4D4D8] bg-[#FAFAFA] py-2.5 pl-10 pr-4 text-sm text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
                />
              </div>
            </div>

            {/* Functional Segmented Filter Bar */}
            <div className="mt-6 flex items-center gap-1 overflow-x-auto pb-2">
              <div
                role="tablist"
                aria-label="Project domains"
                className="inline-flex items-center gap-1 rounded-lg bg-[#E4E4E7]/65 p-1"
              >
                {availableCategories.map((category) => {
                  const active = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedCategory(category)}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? "bg-white text-[#09090B] shadow-xs"
                          : "text-[#52525B] hover:text-[#09090B]"
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="mt-12 rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] p-12 text-center space-y-3">
                <p className="font-display text-lg font-semibold text-[#09090B]">
                  No matching projects
                </p>
                <p className="text-sm text-[#52525B]">
                  Try clearing your search or switching back to all ML &amp; NLP tracks.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("All");
                    setOwnerVisibility("all");
                    setSearchQuery("");
                  }}
                  className="mt-2 rounded-lg bg-[#09090B] px-4 py-2 text-xs font-medium text-white hover:bg-[#2563EB] transition-colors cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div
                className={`mt-8 grid grid-cols-1 gap-6 ${
                  isOwnerMode ? "md:grid-cols-2 lg:grid-cols-3" : "md:grid-cols-2"
                }`}
              >
                {filteredProjects.map((project) => (
                  <article
                    key={project.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] transition-colors duration-200 hover:border-[#A1A1AA]"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setActiveModalProject(project)}
                        className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                      >
                        <ProjectVisual
                          project={project}
                          className={isOwnerMode ? "h-48 w-full" : "h-56 w-full"}
                        />
                      </button>

                      <div className="p-6 space-y-3">
                        <div className="flex items-center gap-2 text-xs text-[#71717A] truncate">
                          <span className="font-mono text-[#2563EB] tabular-nums">
                            {project.number}
                          </span>
                          <span aria-hidden="true">·</span>
                          {project.isOwnerOnly ? (
                            <>
                              <span className="font-medium text-[#09090B]">
                                Owner Only (Hidden)
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          ) : (
                            <>
                              <span>Independent Project</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span className="truncate">
                            {project.industryDomain ?? project.category}
                          </span>
                        </div>

                        <h3 className="font-display text-xl font-semibold tracking-tight text-[#09090B]">
                          <button
                            type="button"
                            onClick={() => setActiveModalProject(project)}
                            className="text-left hover:text-[#2563EB] transition-colors cursor-pointer"
                          >
                            {project.title}
                          </button>
                        </h3>

                        <p className="text-sm leading-relaxed text-[#52525B]">
                          {project.tagline}
                        </p>

                        <p className="pt-1 font-mono text-xs text-[#3F3F46] truncate">
                          {project.modelStack.join(" · ")}
                        </p>

                        {project.notebookUrl && (
                          <div className="pt-1">
                            <a
                              href={project.notebookUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={project.notebookUrl}
                              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
                            >
                              <Github className="pointer-events-none h-3.5 w-3.5 shrink-0" />
                              <span>GitHub Notebook</span>
                              <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-[#E4E4E7] bg-white px-6 py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[11px] text-[#71717A] truncate">
                          {project.benchmarks[0].label}
                        </p>
                        <p className="font-mono text-sm font-semibold text-[#09090B] tabular-nums">
                          {project.benchmarks[0].value}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {INTERACTIVE_FRONTEND_IDS.has(project.id) && (
                          <button
                            type="button"
                            onClick={() => openProjectModal(project, "frontend")}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Live App
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openProjectModal(project, "blueprint")}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#09090B] px-3 py-2 text-xs font-medium text-white hover:bg-[#27272A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {isOwnerMode ? "Blueprint" : "Case Study"}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Real GitHub Repositories Showcase */}
            <div className="mt-14 pt-12 border-t border-[#E4E4E7]">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="font-mono text-xs text-[#2563EB]">
                    GitHub Source Repositories
                  </p>
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-[#09090B]">
                    Featured GitHub Projects
                  </h3>
                  <p className="text-sm text-[#52525B]">
                    Inspect source code and shipped full-stack AI applications directly on GitHub.
                  </p>
                </div>
                <a
                  href={PROFILE.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#D4D4D8] bg-white px-4 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Github className="pointer-events-none h-4 w-4 shrink-0" />
                  <span>All Repositories</span>
                  <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                </a>
              </div>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                {PROFILE.githubProjects.map((repo, idx) => (
                  <article
                    key={repo.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E4E4E7] bg-[#FAFAFA] transition-colors hover:border-[#A1A1AA] overflow-hidden"
                  >
                    <div className="p-6 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-[#71717A]">
                        <span className="font-mono text-[#2563EB] tabular-nums">
                          GH-0{idx + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>GitHub Repository</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{repo.category}</span>
                      </div>

                      <h4 className="font-display text-lg font-semibold tracking-tight text-[#09090B]">
                        <a
                          href={repo.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#2563EB] transition-colors"
                        >
                          {repo.title}
                        </a>
                      </h4>

                      <p className="text-sm leading-relaxed text-[#52525B]">
                        {repo.summary}
                      </p>

                      <p className="pt-1 font-mono text-xs text-[#3F3F46]">
                        {repo.stack.join(" · ")}
                      </p>
                    </div>

                    <div className="border-t border-[#E4E4E7] bg-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                      <a
                        href={repo.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={repo.repoUrl}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-[#09090B] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Github className="pointer-events-none h-3.5 w-3.5 shrink-0" />
                        <span>View Code on GitHub</span>
                        <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0" />
                      </a>

                      <div className="flex flex-wrap items-center gap-2">
                        {repo.id === "crunch-crisis-reasoning" && (
                          <button
                            type="button"
                            onClick={() => setCrunchModalOpen(true)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>Live App</span>
                          </button>
                        )}

                        {repo.id === "coolscope-urban-heat" && (
                          <button
                            type="button"
                            onClick={() => setCoolScopeModalOpen(true)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>Live App</span>
                          </button>
                        )}

                        {repo.demoUrl && (
                          <a
                            href={repo.demoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={repo.demoUrl}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <span>Lovable Project</span>
                            <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 03: Interactive Live ML & NLP Lab (Admin Only) */}
        {isOwnerMode && (
          <section
            id="live-lab"
            className="border-t border-[#E4E4E7] bg-[#FAFAFA] py-16 lg:py-24"
          >
            <div className="mx-auto max-w-[1280px] px-6">
              <div className="max-w-2xl space-y-2 pb-10">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#09090B] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                    Admin Vault
                  </span>
                  <p className="font-mono text-xs text-[#2563EB]">Internal Live Testing</p>
                </div>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B] text-balance">
                  Live ML &amp; NLP Model Testing Sandbox
                </h2>
                <p className="text-sm sm:text-base text-[#52525B] leading-relaxed">
                  Interactive API model sandbox for owner diagnostics and testing.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-4 border border-[#E4E4E7] rounded-2xl overflow-hidden bg-white">
                  <div className="divide-y divide-[#E4E4E7]">
                    {allAccessibleProjects.map((project) => {
                      const isSelected = project.id === activeLabProject.id;
                      return (
                        <button
                          key={project.id}
                          type="button"
                          onClick={() => setActiveLabProjectId(project.id)}
                          className={`flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[#09090B] text-white"
                              : "text-[#18181B] hover:bg-[#F4F4F5]"
                          }`}
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-medium truncate ${
                                isSelected ? "text-white" : "text-[#09090B]"
                              }`}
                            >
                              {project.number}. {project.title}
                            </p>
                            <p
                              className={`text-xs truncate mt-0.5 ${
                                isSelected ? "text-white/70" : "text-[#71717A]"
                              }`}
                            >
                              {project.isOwnerOnly ? "Owner Only · " : ""}
                              {project.category} · {project.domainSlug}
                            </p>
                          </div>
                          <span
                            className={`font-mono text-xs shrink-0 tabular-nums ${
                              isSelected ? "text-[#93C5FD]" : "text-[#71717A]"
                            }`}
                          >
                            {project.benchmarks[0].value}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-8 rounded-2xl border border-[#E4E4E7] bg-white p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E4E7] pb-5">
                    <div className="space-y-1">
                      <p className="text-xs text-[#71717A]">
                        {activeLabProject.number} ·{" "}
                        {activeLabProject.projectType ?? "Independent Applied AI Project"} ·{" "}
                        {activeLabProject.industryDomain ?? activeLabProject.category}
                      </p>
                      <h3 className="font-display text-2xl font-semibold tracking-tight text-[#09090B]">
                        {activeLabProject.title}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveModalProject(activeLabProject)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-[#FAFAFA] px-3.5 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {isOwnerMode ? "Full Blueprint" : "Full Case Study"}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <LiveModelSandbox project={activeLabProject} ownerToken={ownerToken} />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Section 03 (Public) / 04 (Admin): Hackathons, Certifications & Global Competitions */}
        <section
          id="credentials"
          className="border-t border-[#E4E4E7] bg-white py-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1280px] px-6 space-y-12">
            <div className="max-w-2xl space-y-2">
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B] text-balance">
                {isOwnerMode ? "04." : "03."} Hackathons, Competitions &amp; Certifications
              </h2>
              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed">
                Verified rapid-prototyping credentials across 8 global LabLab.ai generative
                and agentic AI hackathons, international algorithmic contests, and
                multi-agent engineering coursework.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
              <div className="border-t border-[#09090B] pt-5 space-y-4">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-xl font-semibold text-[#09090B]">
                    AI Hackathons
                  </h3>
                  <span className="font-mono text-xs text-[#2563EB] tabular-nums">
                    {PROFILE.hackathons.length} Certificates
                  </span>
                </div>
                <ul className="divide-y divide-[#E4E4E7]">
                  {PROFILE.hackathons.map((item) => (
                    <li key={item.title} className="py-3 space-y-0.5">
                      <p className="text-sm font-medium text-[#09090B]">{item.title}</p>
                      <p className="text-xs text-[#71717A] tabular-nums">
                        {item.issuer}
                        {item.date ? ` · ${item.date}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#09090B] pt-5 space-y-4">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-xl font-semibold text-[#09090B]">
                    Global Competitions
                  </h3>
                  <span className="font-mono text-xs text-[#2563EB] tabular-nums">
                    250+ LeetCode
                  </span>
                </div>
                <ul className="divide-y divide-[#E4E4E7]">
                  {PROFILE.competitions.map((item) => (
                    <li key={item.title} className="py-3.5 space-y-0.5">
                      <p className="text-sm font-medium text-[#09090B]">{item.title}</p>
                      <p className="text-xs text-[#71717A] tabular-nums">
                        {item.issuer}
                        {item.date ? ` · ${item.date}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-[#09090B] pt-5 space-y-4">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-display text-xl font-semibold text-[#09090B]">
                    Certifications
                  </h3>
                  <span className="font-mono text-xs text-[#2563EB] tabular-nums">
                    Agentic &amp; Core
                  </span>
                </div>
                <ul className="divide-y divide-[#E4E4E7]">
                  {PROFILE.certifications.map((item) => (
                    <li key={item.title} className="py-3.5 space-y-0.5">
                      <p className="text-sm font-medium text-[#09090B]">{item.title}</p>
                      <p className="text-xs text-[#71717A] tabular-nums">
                        {item.issuer}
                        {item.date ? ` · ${item.date}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Section 05: Enterprise AI Employer Alignment Matrix (Strictly Owner Only) */}
        {isOwnerMode && targetEmployers.length > 0 && (
          <section
            id="employers"
            className="border-t border-[#E4E4E7] bg-[#FAFAFA] py-16 lg:py-24"
          >
            <div className="mx-auto max-w-[1280px] px-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10">
                <div className="max-w-2xl space-y-2">
                  <p className="text-xs font-mono text-[#2563EB]">Owner Only · Hidden From Public</p>
                  <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#09090B] text-balance">
                    05. Enterprise AI Employer Alignment Matrix
                  </h2>
                  <p className="text-sm sm:text-base text-[#52525B] leading-relaxed">
                    Load a 3-project flagship stack tailored to leading AI employers to
                    generate a bespoke CV combining Uzma Akthar&apos;s verified background with
                    each engineering team&apos;s technical priorities.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-auto"
                >
                  Open CV Builder ({visibleShortlistIds.length})
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-[#E4E4E7] bg-white">
                <table className="w-full min-w-[820px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#71717A]">
                      <th className="px-6 py-3.5 font-medium">Employer</th>
                      <th className="px-6 py-3.5 font-medium">Hub &amp; Domain</th>
                      <th className="px-6 py-3.5 font-medium">Key Hiring Signal</th>
                      <th className="px-6 py-3.5 font-medium">Recommended Systems</th>
                      <th className="px-6 py-3.5 font-medium text-right">CV Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7]">
                    {targetEmployers.map((employer) => (
                      <tr
                        key={employer.name}
                        className="hover:bg-[#FAFAFA]/80 transition-colors"
                      >
                        <td className="px-6 py-4 align-top">
                          <p className="font-display text-base font-semibold text-[#09090B]">
                            {employer.name}
                          </p>
                          <p className="text-xs text-[#71717A] mt-0.5">{employer.sector}</p>
                        </td>
                        <td className="px-6 py-4 align-top text-xs text-[#3F3F46]">
                          <p className="font-medium text-[#09090B]">{employer.district}</p>
                          <p className="mt-1 leading-relaxed text-[#52525B]">
                            {employer.coreFocus}
                          </p>
                        </td>
                        <td className="px-6 py-4 align-top text-xs leading-relaxed text-[#3F3F46] max-w-xs">
                          {employer.hiringSignal}
                        </td>
                        <td className="px-6 py-4 align-top">
                          <div className="flex flex-col gap-1.5">
                            {employer.recommendedProjectIds.map((pid) => {
                              const proj = allAccessibleProjects.find((p) => p.id === pid);
                              if (!proj) return null;
                              return (
                                <button
                                  key={pid}
                                  type="button"
                                  onClick={() => setActiveModalProject(proj)}
                                  className="text-left text-xs font-medium text-[#2563EB] hover:underline underline-offset-2 cursor-pointer"
                                >
                                  {proj.number}. {proj.title}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="px-6 py-4 align-top text-right">
                          <button
                            type="button"
                            onClick={() => applyEmployerBundle(employer.recommendedProjectIds)}
                            className="rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Load 3-Site Stack
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-[#E4E4E7] bg-white py-10 print:hidden">
        <div className="mx-auto flex max-w-[1280px] flex-col sm:flex-row items-start sm:items-center justify-between gap-4 px-6 text-xs text-[#71717A]">
          <p className="font-display text-sm font-semibold text-[#09090B]">
            {PROFILE.name}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href={`mailto:${PROFILE.email}`}
              className="hover:text-[#09090B] transition-colors"
            >
              {PROFILE.email}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={`tel:${PROFILE.phone}`}
              className="font-mono tabular-nums hover:text-[#09090B] transition-colors"
            >
              {PROFILE.phoneDisplay}
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={PROFILE.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              title={PROFILE.linkedin}
              aria-label={`Open LinkedIn profile (${PROFILE.linkedin})`}
              className="inline-flex items-center gap-1.5 py-1 font-medium text-[#09090B] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              <Linkedin className="pointer-events-none h-3.5 w-3.5 text-[#0A66C2]" />
              <span>LinkedIn</span>
              <ArrowUpRight className="pointer-events-none h-3 w-3 text-[#71717A]" />
            </a>
            <span aria-hidden="true">·</span>
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noopener noreferrer"
              title={PROFILE.github}
              aria-label={`Open GitHub profile (${PROFILE.github})`}
              className="inline-flex items-center gap-1.5 py-1 font-medium text-[#09090B] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              <Github className="pointer-events-none h-3.5 w-3.5 text-[#09090B]" />
              <span>GitHub</span>
              <ArrowUpRight className="pointer-events-none h-3 w-3 text-[#71717A]" />
            </a>
            <span aria-hidden="true">·</span>
            <span>{PROFILE.role}</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="font-medium text-[#09090B] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              View Full CV
            </button>
            <button
              type="button"
              onClick={() =>
                isOwnerMode ? handleLockOwnerMode() : setOwnerModalOpen(true)
              }
              className="text-[#A1A1AA] hover:text-[#09090B] transition-colors cursor-pointer"
            >
              {isOwnerMode ? "Lock Vault" : "Owner"}
            </button>
          </div>
        </div>
      </footer>

      <ProjectModal
        project={activeModalProject}
        initialTab={modalInitialTab}
        isOwnerMode={isOwnerMode}
        ownerToken={ownerToken}
        onClose={() => setActiveModalProject(null)}
      />

      <ResumeDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        projects={allAccessibleProjects}
        targetEmployers={targetEmployers}
        shortlistIds={visibleShortlistIds}
        isOwnerMode={isOwnerMode}
        onToggleShortlist={toggleShortlist}
        onApplyPresetBundle={(ids) => setShortlistIds(ids)}
      />

      <CrunchModal
        open={crunchModalOpen}
        repoUrl={
          PROFILE.githubProjects.find((p) => p.id === "crunch-crisis-reasoning")?.repoUrl ??
          PROFILE.github
        }
        onClose={() => setCrunchModalOpen(false)}
      />

      <CoolScopeModal
        open={coolScopeModalOpen}
        repoUrl={
          PROFILE.githubProjects.find((p) => p.id === "coolscope-urban-heat")?.repoUrl ??
          PROFILE.github
        }
        demoUrl={PROFILE.githubProjects.find((p) => p.id === "coolscope-urban-heat")?.demoUrl}
        onClose={() => setCoolScopeModalOpen(false)}
      />

      <OwnerUnlockModal
        open={ownerModalOpen}
        onClose={() => setOwnerModalOpen(false)}
        onUnlocked={(token, projectsFromVault, employersFromVault) => {
          setOwnerToken(token);
          setHiddenProjects(projectsFromVault);
          setTargetEmployers(employersFromVault);
        }}
      />
    </div>
  );
}
