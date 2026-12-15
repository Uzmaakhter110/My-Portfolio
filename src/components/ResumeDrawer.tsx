import { useEffect, useState } from "react";
import {
  X,
  Copy,
  Check,
  Download,
  Printer,
  Mail,
  Phone,
  Linkedin,
  Github,
  ArrowUpRight,
  Loader2,
  AlertCircle,
  Trash2,
  UserCircle2,
} from "lucide-react";
import type { PortfolioProject, TargetEmployer } from "../data/projects";
import { PROFILE } from "../data/profile";

interface TailoredResumeResult {
  headline: string;
  executiveSummary: string;
  quantifiedBullets: string[];
  interviewTalkingPoints: string[];
}

interface ResumeDrawerProps {
  open: boolean;
  onClose: () => void;
  projects: PortfolioProject[];
  targetEmployers: TargetEmployer[];
  shortlistIds: string[];
  isOwnerMode: boolean;
  onToggleShortlist: (id: string) => void;
  onApplyPresetBundle: (ids: string[]) => void;
}

const PUBLIC_TRACK_BUNDLES = [
  {
    label: "All 8 Flagship Projects",
    ids: [
      "najdi-nlp",
      "sama-zatca-rag",
      "fintech-fraud-graph",
      "etimad-rfp-agent",
      "sovereign-llm-eval",
      "arabic-call-center",
      "groq-multiformat-rag",
      "safesql-finledger",
    ],
  },
  {
    label: "Arabic NLP, Voice AI & Red-Team",
    ids: ["arabic-call-center", "sovereign-llm-eval", "najdi-nlp", "sama-zatca-rag"],
  },
  {
    label: "FinTech, MySQL RDBMS, RAG & Agents",
    ids: [
      "safesql-finledger",
      "groq-multiformat-rag",
      "fintech-fraud-graph",
      "sama-zatca-rag",
      "etimad-rfp-agent",
    ],
  },
];

const DEFAULT_ROLE_TARGETS = [
  "AI / ML Engineering Team",
  "Applied NLP & LLM Team",
  "FinTech Risk & Fraud ML Team",
  "Enterprise Agentic AI & Automation Team",
];

export function ResumeDrawer({
  open,
  onClose,
  projects,
  targetEmployers,
  shortlistIds,
  isOwnerMode,
  onToggleShortlist,
  onApplyPresetBundle,
}: ResumeDrawerProps) {
  const targetOptions =
    targetEmployers.length > 0
      ? targetEmployers.map((emp) => emp.name)
      : DEFAULT_ROLE_TARGETS;

  const [activeTab, setActiveTab] = useState<"cv" | "tailor">("cv");
  const [targetCompany, setTargetCompany] = useState(targetOptions[0]);
  const [seniority, setSeniority] = useState("Mid-to-Senior AI / ML Engineer");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tailored, setTailored] = useState<TailoredResumeResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPhoto, setShowPhoto] = useState(true);
  const [cvAvatarError, setCvAvatarError] = useState(false);

  useEffect(() => {
    if (!targetOptions.includes(targetCompany)) {
      setTargetCompany(targetOptions[0]);
    }
  }, [targetEmployers.length]);

  useEffect(() => {
    if (!isOwnerMode && activeTab !== "cv") {
      setActiveTab("cv");
    }
  }, [isOwnerMode, activeTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  // In public view, always display all public flagship projects on the Full CV.
  // In Owner Mode, respect shortlisted projects if customized, otherwise all public projects.
  const cvProjects = isOwnerMode
    ? projects.filter((p) => shortlistIds.includes(p.id))
    : projects.filter((p) => !p.isOwnerOnly);

  const displayProjects = cvProjects.length > 0 ? cvProjects : projects.filter((p) => !p.isOwnerOnly);

  async function generateTailoredResume() {
    if (displayProjects.length === 0 || loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/tailor-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selectedTitles: displayProjects.map(
            (p) => `${p.title} (${p.modelStack.join(", ")}; ${p.benchmarks[0].label}: ${p.benchmarks[0].value})`
          ),
          targetCompany,
          seniority,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to generate tailored resume.");
      }
      setTailored(data.result as TailoredResumeResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to tailor resume.");
    } finally {
      setLoading(false);
    }
  }

  function buildFullMarkdown() {
    const lines: string[] = [
      `# ${PROFILE.name} — ${PROFILE.role}`,
      `Email: ${PROFILE.email} | Phone: ${PROFILE.phoneDisplay} | Availability: ${PROFILE.targetMarket}`,
      `LinkedIn: ${PROFILE.linkedin} | GitHub: ${PROFILE.github}`,
      "",
    ];

    if (tailored && isOwnerMode) {
      lines.push(`## ${tailored.headline}`, "", tailored.executiveSummary, "");
      lines.push("## Tailored Impact Highlights");
      tailored.quantifiedBullets.forEach((b) => lines.push(`- ${b}`));
      lines.push("", "## Technical Interview Talking Points");
      tailored.interviewTalkingPoints.forEach((pt) => lines.push(`- ${pt}`));
      lines.push("");
    } else {
      lines.push("## Professional Summary", PROFILE.summary, "");
    }

    lines.push("## Core Technical Skills");
    PROFILE.skillGroups.forEach((group) => {
      lines.push(`- **${group.label}:** ${group.items.join(" · ")}`);
    });
    lines.push("");

    lines.push("## Flagship Applied AI & ML Projects");
    displayProjects.forEach((p) => {
      lines.push(
        "",
        `### ${p.number}. ${p.title}`,
        `Stack: ${p.modelStack.join(" · ")} | Serving: ${p.servingInfra}`,
        ...(p.notebookUrl ? [`GitHub: ${p.notebookUrl}`] : []),
        ...p.resumeBullets.map((b) => `- ${b}`)
      );
    });

    lines.push(
      "",
      "## Featured Open-Source Repositories",
      ...PROFILE.githubProjects.map(
        (repo) =>
          `- **${repo.title}** (${repo.stack.join(", ")}): ${repo.summary} — ${repo.repoUrl}${
            repo.demoUrl ? ` | Live Demo: ${repo.demoUrl}` : ""
          }`
      ),
      "",
      "## Experience",
      `### ${PROFILE.employment.title} (${PROFILE.employment.period})`,
      ...PROFILE.employment.highlights.map((item) => `- ${item}`),
      "",
      "## Education",
      ...PROFILE.education.map(
        (edu) => `- **${edu.degree}** — ${edu.institution} (${edu.period})`
      ),
      "",
      "## Hackathons, Competitions & Certifications",
      `- **LabLab.ai Hackathons (8):** ${PROFILE.hackathons.map((h) => h.title).join(", ")}`,
      `- **Coding Competitions:** ${PROFILE.competitions
        .map((c) => `${c.title} (${c.issuer}${c.date ? `, ${c.date}` : ""})`)
        .join("; ")}`,
      `- **Certifications:** ${PROFILE.certifications
        .map((c) => `${c.title} — ${c.issuer}${c.date ? ` (${c.date})` : ""}`)
        .join("; ")}`
    );

    return lines.join("\n");
  }

  function handleCopyAll() {
    navigator.clipboard.writeText(buildFullMarkdown());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadMarkdown() {
    const blob = new Blob([buildFullMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "uzma-akthar-full-cv.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handlePrintPdf() {
    setActiveTab("cv");
    window.setTimeout(() => {
      window.print();
    }, 50);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6 backdrop-blur-[2px] print:static print:inset-auto print:block print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="full-cv-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-2xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:shadow-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Toolbar (hidden in print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4E7] bg-[#FAFAFA] px-5 py-3.5 sm:px-6 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#2563EB]">
                Curriculum Vitae
              </p>
              <h2
                id="full-cv-title"
                className="font-display text-lg font-semibold text-[#09090B] truncate"
              >
                {PROFILE.name} — Full CV
              </h2>
            </div>

            {isOwnerMode && (
              <div className="ml-2 inline-flex items-center gap-1 rounded-lg bg-[#E4E4E7]/70 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("cv")}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === "cv"
                      ? "bg-white text-[#09090B] shadow-xs"
                      : "text-[#52525B] hover:text-[#09090B]"
                  }`}
                >
                  Full CV
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("tailor")}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === "tailor"
                      ? "bg-white text-[#09090B] shadow-xs"
                      : "text-[#52525B] hover:text-[#09090B]"
                  }`}
                >
                  AI Tailor (Admin)
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPhoto((prev) => !prev)}
              title="Toggle profile photo for regional PDF vs strict no-photo US/UK ATS portals"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCircle2 className="h-3.5 w-3.5 text-[#52525B]" />
              <span>Photo: {showPhoto ? "On" : "Off"}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-xs font-medium text-[#09090B] hover:bg-[#F4F4F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download .md</span>
              <span className="sm:hidden">.md</span>
            </button>
            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-xs font-medium text-[#09090B] hover:bg-[#F4F4F5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#2563EB]" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Copy CV</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Full CV"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#E4E4E7]/70 hover:text-[#09090B] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto bg-white px-6 py-7 sm:px-10 sm:py-9 print:overflow-visible print:p-0">
          {activeTab === "cv" ? (
            <article id="full-cv-document" className="mx-auto max-w-3xl space-y-7 text-[#18181B]">
              {/* CV Header Block — Single-Column ATS-Friendly Semantic Header */}
              <header className="border-b-2 border-[#09090B] pb-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    {showPhoto && (
                      <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[#D4D4D8] bg-[#E4E4E7]">
                        {!cvAvatarError ? (
                          <img
                            src={PROFILE.avatarPath}
                            alt="Profile photo of Uzma Akthar"
                            referrerPolicy="no-referrer"
                            onError={() => setCvAvatarError(true)}
                            className="h-full w-full scale-[1.12] object-cover object-center"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#09090B] font-display text-base font-semibold text-white">
                            UA
                          </div>
                        )}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h1 className="font-display text-3xl font-bold tracking-tight text-[#09090B]">
                        {PROFILE.name}
                      </h1>
                      <p className="mt-0.5 text-sm font-semibold text-[#2563EB]">
                        {PROFILE.role}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-[#52525B] shrink-0">
                    {PROFILE.targetMarket}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#3F3F46]">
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
                  <a
                    href={PROFILE.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#2563EB] transition-colors"
                  >
                    <Linkedin className="h-3.5 w-3.5 text-[#0A66C2]" />
                    <span>linkedin.com/in/uzma-akhtar-4666b35a</span>
                  </a>
                  <a
                    href={PROFILE.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-[#2563EB] transition-colors"
                  >
                    <Github className="h-3.5 w-3.5 text-[#09090B]" />
                    <span>github.com/Uzmaakhter110</span>
                  </a>
                </div>
              </header>

              {/* Professional Summary */}
              <section className="space-y-2">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] border-b border-[#E4E4E7] pb-1">
                  Professional Summary
                </h3>
                <p className="text-sm leading-relaxed text-[#27272A]">
                  {tailored && isOwnerMode ? tailored.executiveSummary : PROFILE.summary}
                </p>
              </section>

              {/* Core Technical Skills (Linear single-column in print for strict ATS parsing) */}
              <section className="space-y-2.5">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] border-b border-[#E4E4E7] pb-1">
                  Core Technical Skills
                </h3>
                <div className="space-y-1.5">
                  {PROFILE.skillGroups.map((group) => (
                    <p key={group.label} className="text-xs leading-relaxed text-[#27272A]">
                      <span className="font-semibold text-[#09090B]">{group.label}: </span>
                      <span>{group.items.join(", ")}</span>
                    </p>
                  ))}
                </div>
              </section>

              {/* Flagship Applied AI & ML Projects */}
              <section className="space-y-4">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] border-b border-[#E4E4E7] pb-1">
                  Flagship Applied AI &amp; ML Projects ({displayProjects.length} Verified Systems)
                </h3>
                <div className="space-y-5">
                  {displayProjects.map((project) => (
                    <div key={project.id} className="space-y-1.5 break-inside-avoid">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="font-display text-base font-semibold text-[#09090B]">
                          {project.number}. {project.title}
                        </h4>
                        {project.notebookUrl && (
                          <a
                            href={project.notebookUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline"
                          >
                            <span>GitHub Repo</span>
                            <ArrowUpRight className="h-3 w-3 print:hidden" />
                          </a>
                        )}
                      </div>
                      <p className="font-mono text-[11px] text-[#52525B]">
                        Stack: {project.modelStack.join(" · ")} | Key Metrics:{" "}
                        {project.benchmarks.map((b) => `${b.label}: ${b.value}`).join(" · ")}
                      </p>
                      <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-[#27272A]">
                        {project.resumeBullets.map((bullet, idx) => (
                          <li key={idx}>{bullet}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              {/* Featured Open-Source Repositories */}
              <section className="space-y-3 break-inside-avoid">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] border-b border-[#E4E4E7] pb-1">
                  Additional Open-Source Repositories
                </h3>
                <div className="space-y-2.5">
                  {PROFILE.githubProjects.map((repo) => (
                    <div key={repo.id} className="space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="text-sm font-semibold text-[#09090B]">
                          {repo.title}{" "}
                          <span className="font-normal text-xs text-[#71717A]">
                            ({repo.stack.join(", ")})
                          </span>
                        </p>
                        <div className="flex items-center gap-3 text-xs">
                          <a
                            href={repo.repoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#2563EB] hover:underline"
                          >
                            GitHub
                          </a>
                          {repo.demoUrl && (
                            <a
                              href={repo.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#2563EB] hover:underline"
                            >
                              Live Demo
                            </a>
                          )}
                        </div>
                      </div>
                      <p className="text-xs leading-relaxed text-[#3F3F46]">{repo.summary}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Experience */}
              <section className="space-y-2.5 break-inside-avoid">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] border-b border-[#E4E4E7] pb-1">
                  Experience
                </h3>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="font-display text-sm font-semibold text-[#09090B]">
                      {PROFILE.employment.title}
                    </h4>
                    <span className="font-mono text-xs text-[#52525B]">
                      {PROFILE.employment.period}
                    </span>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-[#27272A]">
                    {PROFILE.employment.highlights.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              </section>

              {/* Education */}
              <section className="space-y-2.5 break-inside-avoid">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] border-b border-[#E4E4E7] pb-1">
                  Education
                </h3>
                <div className="space-y-2">
                  {PROFILE.education.map((edu) => (
                    <div
                      key={edu.degree}
                      className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#09090B]">{edu.degree}</span>
                        <span className="text-[#52525B]"> — {edu.institution}</span>
                      </div>
                      <span className="font-mono text-[#52525B] tabular-nums">{edu.period}</span>
                    </div>
                  ))}
                </div>
              </section>

              {/* Hackathons, Competitions & Certifications */}
              <section className="space-y-2.5 break-inside-avoid">
                <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] border-b border-[#E4E4E7] pb-1">
                  Hackathons, Competitions &amp; Certifications
                </h3>
                <div className="space-y-2 text-xs leading-relaxed text-[#27272A]">
                  <p>
                    <span className="font-semibold text-[#09090B]">
                      LabLab.ai AI Hackathons (8):{" "}
                    </span>
                    {PROFILE.hackathons
                      .map((h) => (h.date ? `${h.title} (${h.date})` : h.title))
                      .join(" · ")}
                  </p>
                  <p>
                    <span className="font-semibold text-[#09090B]">
                      Competitive Programming (250+ LeetCode):{" "}
                    </span>
                    {PROFILE.competitions
                      .map((c) => `${c.title} (${c.issuer})`)
                      .join(" · ")}
                  </p>
                  <p>
                    <span className="font-semibold text-[#09090B]">Certifications: </span>
                    {PROFILE.certifications
                      .map((c) => `${c.title} — ${c.issuer}${c.date ? ` (${c.date})` : ""}`)
                      .join(" · ")}
                  </p>
                </div>
              </section>
            </article>
          ) : (
            /* Owner-Only AI Tailor Tab */
            <div className="mx-auto max-w-2xl space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#71717A]">Quick Role Tracks</p>
                <div className="flex flex-wrap gap-2">
                  {PUBLIC_TRACK_BUNDLES.map((bundle) => (
                    <button
                      key={bundle.label}
                      type="button"
                      onClick={() => {
                        onApplyPresetBundle(bundle.ids);
                        setTailored(null);
                      }}
                      className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {bundle.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-base font-semibold text-[#09090B]">
                  Included CV Projects ({displayProjects.length})
                </h3>
                <ul className="divide-y divide-[#E4E4E7] border-y border-[#E4E4E7]">
                  {displayProjects.map((project) => (
                    <li
                      key={project.id}
                      className="flex items-center justify-between gap-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#09090B] truncate">
                          {project.number}. {project.title}
                        </p>
                        <p className="text-xs text-[#71717A] truncate">
                          {project.domainSlug} · {project.projectType ?? "Independent Applied AI Project"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onToggleShortlist(project.id)}
                        aria-label={`Remove ${project.title}`}
                        className="rounded-md p-2 text-[#71717A] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-4 border-t border-[#E4E4E7] pt-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="target-company" className="text-xs font-medium text-[#52525B]">
                      {targetEmployers.length > 0 ? "Target Employer" : "Target Role Track"}
                    </label>
                    <select
                      id="target-company"
                      value={targetCompany}
                      onChange={(e) => setTargetCompany(e.target.value)}
                      className="w-full rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#09090B] focus:border-[#2563EB] focus:outline-none"
                    >
                      {targetOptions.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="seniority-level" className="text-xs font-medium text-[#52525B]">
                      Role Seniority
                    </label>
                    <select
                      id="seniority-level"
                      value={seniority}
                      onChange={(e) => setSeniority(e.target.value)}
                      className="w-full rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#09090B] focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="Junior AI / ML Engineer">Junior AI / ML Engineer</option>
                      <option value="Mid-to-Senior AI / ML Engineer">Mid-to-Senior AI / ML Engineer</option>
                      <option value="Senior NLP & LLM Engineer">Senior NLP &amp; LLM Engineer</option>
                      <option value="Staff Applied Scientist">Staff Applied Scientist</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={generateTailoredResume}
                  disabled={displayProjects.length === 0 || loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating Tailored Resume Summary
                    </>
                  ) : (
                    "Generate Tailored Resume Summary"
                  )}
                </button>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-xs text-[#991B1B]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {tailored && (
                  <div className="space-y-5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5">
                    <div className="space-y-1.5">
                      <p className="text-xs text-[#2563EB] font-medium">Tailored Headline</p>
                      <p className="font-display text-base font-semibold text-[#09090B]">
                        {tailored.headline}
                      </p>
                      <p className="text-sm leading-relaxed text-[#3F3F46]">
                        {tailored.executiveSummary}
                      </p>
                    </div>

                    <div className="space-y-2 border-t border-[#E4E4E7] pt-4">
                      <p className="text-xs font-medium text-[#71717A]">Combined Resume Bullets</p>
                      <ul className="space-y-2 text-sm text-[#18181B]">
                        {tailored.quantifiedBullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                            <span className="font-mono text-xs text-[#2563EB] mt-1 tabular-nums">
                              0{i + 1}.
                            </span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2 border-t border-[#E4E4E7] pt-4">
                      <p className="text-xs font-medium text-[#71717A]">
                        Interview Talking Points
                      </p>
                      <ul className="space-y-2 text-sm text-[#3F3F46]">
                        {tailored.interviewTalkingPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2.5 leading-relaxed">
                            <span className="font-mono text-xs text-[#71717A] mt-1 tabular-nums">
                              —
                            </span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
