import { useEffect, useState } from "react";
import { X, Github, ArrowUpRight } from "lucide-react";
import type { PortfolioProject } from "../data/projects";
import { ProjectVisual } from "./ProjectVisual";
import { LiveModelSandbox } from "./LiveModelSandbox";
import {
  INTERACTIVE_FRONTEND_IDS,
  ProjectFrontendRouter,
} from "./demos/ProjectFrontendRouter";

export type ProjectModalTab = "blueprint" | "frontend" | "demo" | "resume";

interface ProjectModalProps {
  project: PortfolioProject | null;
  initialTab?: ProjectModalTab;
  isOwnerMode: boolean;
  ownerToken: string | null;
  onClose: () => void;
}

export function ProjectModal({
  project,
  initialTab = "blueprint",
  isOwnerMode,
  ownerToken,
  onClose,
}: ProjectModalProps) {
  const [activeTab, setActiveTab] = useState<ProjectModalTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [project?.id, initialTab]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 sm:p-6 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white border border-[#E4E4E7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E4E4E7] px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs text-[#71717A] truncate">
              {project.number}. {project.category} · {project.domainSlug}
              {project.isOwnerOnly ? " · Owner Only (Hidden)" : ""}
            </p>
            <h2
              id="project-modal-title"
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#09090B] truncate"
            >
              {project.title}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {project.notebookUrl && (
              <a
                href={project.notebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={project.notebookUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Github className="pointer-events-none h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">GitHub Notebook</span>
                <span className="sm:hidden">Notebook</span>
                <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#71717A]" />
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="border-b border-[#E4E4E7] bg-[#FAFAFA] px-6 py-3 overflow-x-auto">
          <div className="inline-flex items-center gap-1 rounded-lg bg-[#E4E4E7]/70 p-1">
            {[
              ...(INTERACTIVE_FRONTEND_IDS.has(project.id)
                ? [{ id: "frontend" as const, label: "Interactive Frontend" }]
                : []),
              { id: "blueprint" as const, label: "Architecture & Benchmarks" },
              ...(isOwnerMode
                ? [{ id: "demo" as const, label: "Live Model Runner (Admin)" }]
                : []),
              {
                id: "resume" as const,
                label: isOwnerMode
                  ? "Resume Bullets & Build Plan"
                  : "Key Engineering Highlights",
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-white text-[#09090B] shadow-xs"
                    : "text-[#52525B] hover:text-[#09090B]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
          {activeTab === "frontend" && INTERACTIVE_FRONTEND_IDS.has(project.id) && (
            <ProjectFrontendRouter projectId={project.id} />
          )}

          {activeTab === "blueprint" && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-5">
                  <ProjectVisual
                    project={project}
                    className="h-56 lg:h-full w-full rounded-xl border border-[#E4E4E7]"
                  />
                </div>
                <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
                  <div className="space-y-3">
                    <p className="text-base leading-relaxed text-[#18181B]">
                      {project.tagline}
                    </p>
                    <p className="text-sm leading-relaxed text-[#52525B]">
                      {project.whyHiringTeamsCare}
                    </p>
                  </div>

                  <div className="space-y-2 border-t border-[#E4E4E7] pt-4">
                    <p className="text-xs text-[#71717A]">
                      {isOwnerMode && project.targetCompanies.length > 0
                        ? "Target Enterprise AI Teams (Owner Note)"
                        : "Project Scope & Industry Domain"}
                    </p>
                    <p className="text-sm font-medium text-[#09090B]">
                      {isOwnerMode && project.targetCompanies.length > 0
                        ? project.targetCompanies.join(" · ")
                        : `${project.projectType ?? "Independent Applied AI Project"} · ${project.industryDomain ?? project.category}`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 border-y border-[#E4E4E7] py-6">
                <p className="text-xs text-[#71717A]">
                  Reference Architecture Targets · Public Dataset Evaluation Framework
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  {project.benchmarks.map((metric) => (
                    <div key={metric.label}>
                      <p className="text-xs text-[#71717A]">{metric.label}</p>
                      <p className="mt-1 font-mono text-2xl font-semibold text-[#09090B] tabular-nums">
                        {metric.value}
                      </p>
                      <p className="mt-1 text-xs text-[#52525B]">{metric.context}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-[#09090B]">
                  End-to-End Pipeline Architecture
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {project.architectureSteps.map((step, idx) => (
                    <div
                      key={step}
                      className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2"
                    >
                      <span className="font-mono text-xs text-[#2563EB] tabular-nums">
                        Stage 0{idx + 1}
                      </span>
                      <p className="text-sm font-medium text-[#09090B] leading-snug">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                <div className="space-y-1.5">
                  <p className="text-xs text-[#71717A]">Core Model Stack</p>
                  <p className="text-sm text-[#09090B] leading-relaxed">
                    {project.modelStack.join(" · ")}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[#71717A]">Serving &amp; MLOps</p>
                  <p className="text-sm text-[#09090B] leading-relaxed">
                    {project.servingInfra}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <p className="text-xs text-[#71717A]">Evaluation Datasets</p>
                  <p className="text-sm text-[#09090B] leading-relaxed">
                    {project.datasets.join(" · ")}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "demo" && isOwnerMode && (
            <LiveModelSandbox project={project} ownerToken={ownerToken} />
          )}

          {activeTab === "resume" && (
            <div className="space-y-8">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#09090B]">
                  {isOwnerMode ? "ATS-Ready Resume Bullets" : "Key Engineering Highlights"}
                </h3>
                <p className="text-sm text-[#52525B]">
                  Measured accuracy, inference latency, and production architecture outcomes.
                </p>
              </div>

              <div className="divide-y divide-[#E4E4E7] border-y border-[#E4E4E7]">
                {project.resumeBullets.map((bullet, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 py-4"
                  >
                    <span className="font-mono text-xs text-[#2563EB] mt-1 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <p className="text-sm leading-relaxed text-[#18181B]">
                      {bullet}
                    </p>
                  </div>
                ))}
              </div>

              {isOwnerMode && (
                <div className="space-y-4">
                  <h3 className="font-display text-lg font-semibold text-[#09090B]">
                    Private 2-Week Ship Roadmap (Owner Only)
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 space-y-2">
                      <p className="font-mono text-xs text-[#2563EB]">
                        Week 01 · Modeling &amp; Evals
                      </p>
                      <p className="text-sm leading-relaxed text-[#18181B]">
                        {project.twoWeekPlan.week1}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-5 space-y-2">
                      <p className="font-mono text-xs text-[#2563EB]">
                        Week 02 · Live Site &amp; Benchmarks
                      </p>
                      <p className="text-sm leading-relaxed text-[#18181B]">
                        {project.twoWeekPlan.week2}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
