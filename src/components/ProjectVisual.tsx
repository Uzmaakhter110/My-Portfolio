import { useState } from "react";
import type { PortfolioProject } from "../data/projects";

interface ProjectVisualProps {
  project: PortfolioProject;
  className?: string;
}

export function ProjectVisual({ project, className = "" }: ProjectVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (project.imagePath && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#F1F5F9] ${className}`}>
        <img
          src={project.imagePath}
          alt={project.imageAlt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
        <span className="pointer-events-none absolute bottom-3 left-3 font-mono text-[11px] font-medium tracking-tight text-white/95 tabular-nums">
          {project.domainSlug}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-[#F4F4F5] p-5 border-b border-[#E4E4E7] ${className}`}
    >
      <div className="flex items-center justify-between text-[11px] font-mono text-[#52525B]">
        <span>{project.domainSlug}</span>
        <span className="tabular-nums">{project.benchmarks[0]?.value}</span>
      </div>

      <div className="my-auto py-3">
        <SchematicDiagram type={project.diagramType} />
      </div>

      <div className="flex items-center justify-between text-[11px] text-[#71717A]">
        <span className="truncate">{project.modelStack.slice(0, 2).join(" · ")}</span>
        <span className="font-mono tabular-nums text-[#2563EB] shrink-0 ml-2">
          {project.number}
        </span>
      </div>
    </div>
  );
}

function SchematicDiagram({ type }: { type: PortfolioProject["diagramType"] }) {
  switch (type) {
    case "rag-hybrid":
      return (
        <svg viewBox="0 0 360 120" className="w-full h-28" aria-hidden="true">
          <defs>
            <pattern id="grid-rag" width="18" height="18" patternUnits="userSpaceOnUse">
              <path d="M 18 0 L 0 0 0 18" fill="none" stroke="#E4E4E7" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="360" height="120" fill="url(#grid-rag)" rx="6" />
          <rect x="14" y="20" width="76" height="32" rx="4" fill="#FFFFFF" stroke="#D4D4D8" />
          <text x="52" y="40" textAnchor="middle" fill="#18181B" fontSize="9.5" fontFamily="JetBrains Mono, monospace">BM25 Sparse</text>
          <rect x="14" y="68" width="76" height="32" rx="4" fill="#FFFFFF" stroke="#D4D4D8" />
          <text x="52" y="88" textAnchor="middle" fill="#18181B" fontSize="9.5" fontFamily="JetBrains Mono, monospace">BGE-M3 Dense</text>
          <path d="M 90 36 C 118 36, 118 60, 142 60" fill="none" stroke="#2563EB" strokeWidth="1.5" />
          <path d="M 90 84 C 118 84, 118 60, 142 60" fill="none" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="142" y="42" width="84" height="36" rx="4" fill="#2563EB" />
          <text x="184" y="64" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontFamily="JetBrains Mono, monospace">RRF Rerank</text>
          <path d="M 226 60 L 258 60" fill="none" stroke="#18181B" strokeWidth="1.5" />
          <rect x="258" y="34" width="88" height="52" rx="4" fill="#FFFFFF" stroke="#18181B" />
          <text x="302" y="56" textAnchor="middle" fill="#18181B" fontSize="9.5" fontFamily="JetBrains Mono, monospace">Cited Clause</text>
          <text x="302" y="72" textAnchor="middle" fill="#2563EB" fontSize="8.5" fontFamily="JetBrains Mono, monospace">RAGAS 0.96</text>
        </svg>
      );

    case "asr-diarization":
      return (
        <svg viewBox="0 0 360 120" className="w-full h-28" aria-hidden="true">
          <line x1="16" y1="60" x2="344" y2="60" stroke="#D4D4D8" strokeWidth="1" />
          {[18, 28, 38, 48, 58, 68, 78, 88, 98, 108, 118, 128, 138, 148, 158, 168, 178, 188, 198, 208, 218, 228, 238, 248, 258, 268, 278, 288, 298, 308, 318, 328].map(
            (x, i) => {
              const h = [14, 28, 42, 22, 34, 48, 30, 18, 10, 24, 38, 44, 26, 16, 22, 36, 46, 32, 18, 12, 28, 40, 34, 22, 14, 30, 44, 26, 18, 24, 32, 16][i];
              const isAgent = i >= 12 && i <= 22;
              return (
                <rect
                  key={x}
                  x={x}
                  y={60 - h / 2}
                  width="5"
                  height={h}
                  rx="2.5"
                  fill={isAgent ? "#2563EB" : "#18181B"}
                  opacity={isAgent ? 0.9 : 0.75}
                />
              );
            }
          )}
          <text x="18" y="18" fill="#52525B" fontSize="9" fontFamily="JetBrains Mono, monospace">Speaker A · Najdi</text>
          <text x="138" y="18" fill="#2563EB" fontSize="9" fontFamily="JetBrains Mono, monospace">Speaker B · Agent</text>
          <text x="248" y="108" fill="#52525B" fontSize="9" fontFamily="JetBrains Mono, monospace">WER 11.8%</text>
        </svg>
      );

    case "llm-eval":
      return (
        <svg viewBox="0 0 360 120" className="w-full h-28" aria-hidden="true">
          <line x1="36" y1="98" x2="340" y2="98" stroke="#A1A1AA" strokeWidth="1" />
          <line x1="36" y1="16" x2="36" y2="98" stroke="#A1A1AA" strokeWidth="1" />
          <path d="M 56 82 Q 140 34, 318 24" fill="none" stroke="#2563EB" strokeWidth="1.75" strokeDasharray="4 3" />
          {[
            { cx: 76, cy: 76, r: 4, fill: "#71717A" },
            { cx: 128, cy: 52, r: 5, fill: "#18181B" },
            { cx: 184, cy: 38, r: 6, fill: "#2563EB" },
            { cx: 248, cy: 31, r: 5, fill: "#18181B" },
            { cx: 306, cy: 26, r: 4.5, fill: "#71717A" },
            { cx: 158, cy: 72, r: 3.5, fill: "#A1A1AA" },
            { cx: 230, cy: 62, r: 3.5, fill: "#A1A1AA" },
          ].map((pt, idx) => (
            <circle key={idx} cx={pt.cx} cy={pt.cy} r={pt.r} fill={pt.fill} />
          ))}
          <text x="184" y="24" textAnchor="middle" fill="#2563EB" fontSize="9" fontFamily="JetBrains Mono, monospace">Pareto Optimal (AWQ)</text>
          <text x="340" y="112" textAnchor="end" fill="#71717A" fontSize="8.5" fontFamily="JetBrains Mono, monospace">Latency / Cost</text>
          <text x="12" y="26" fill="#71717A" fontSize="8.5" fontFamily="JetBrains Mono, monospace">Acc</text>
        </svg>
      );

    case "clinical-ner":
      return (
        <svg viewBox="0 0 360 120" className="w-full h-28" aria-hidden="true">
          <rect x="14" y="16" width="332" height="88" rx="6" fill="#FFFFFF" stroke="#E4E4E7" />
          <rect x="28" y="32" width="76" height="16" rx="2" fill="#18181B" />
          <text x="66" y="43" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontFamily="JetBrains Mono, monospace">[PHI REDACTED]</text>
          <rect x="114" y="34" width="110" height="12" rx="2" fill="#E4E4E7" />
          <rect x="234" y="32" width="96" height="16" rx="2" fill="#DBEAFE" stroke="#2563EB" strokeWidth="0.75" />
          <text x="282" y="43" textAnchor="middle" fill="#1D4ED8" fontSize="8.5" fontFamily="JetBrains Mono, monospace">ICD-10: I10</text>
          <rect x="28" y="64" width="128" height="16" rx="2" fill="#DBEAFE" stroke="#2563EB" strokeWidth="0.75" />
          <text x="92" y="75" textAnchor="middle" fill="#1D4ED8" fontSize="8.5" fontFamily="JetBrains Mono, monospace">DRUG: Amlodipine 5mg</text>
          <rect x="166" y="66" width="164" height="12" rx="2" fill="#E4E4E7" />
        </svg>
      );

    case "rfp-agent":
      return (
        <svg viewBox="0 0 360 120" className="w-full h-28" aria-hidden="true">
          {[
            { x: 16, label: "Parse" },
            { x: 102, label: "NCA Check" },
            { x: 188, label: "Gap Score" },
            { x: 274, label: "Draft Bid" },
          ].map((node, idx) => (
            <g key={node.label}>
              <rect
                x={node.x}
                y="40"
                width="70"
                height="40"
                rx="5"
                fill={idx === 1 ? "#2563EB" : "#FFFFFF"}
                stroke={idx === 1 ? "#2563EB" : "#18181B"}
                strokeWidth="1.1"
              />
              <text
                x={node.x + 35}
                y="63"
                textAnchor="middle"
                fill={idx === 1 ? "#FFFFFF" : "#18181B"}
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
              >
                {node.label}
              </text>
              {idx < 3 && (
                <line x1={node.x + 70} y1="60" x2={node.x + 86} y2="60" stroke="#71717A" strokeWidth="1.3" />
              )}
            </g>
          ))}
          <path d="M 223 80 C 223 102, 137 102, 137 80" fill="none" stroke="#2563EB" strokeWidth="1.2" strokeDasharray="3 3" />
          <text x="180" y="112" textAnchor="middle" fill="#52525B" fontSize="8.5" fontFamily="JetBrains Mono, monospace">Deterministic Guardrail Loop</text>
        </svg>
      );

    case "multiformat-rag":
      return (
        <svg viewBox="0 0 360 120" className="w-full h-28" aria-hidden="true">
          <defs>
            <pattern id="grid-mfrag" width="18" height="18" patternUnits="userSpaceOnUse">
              <path d="M 18 0 L 0 0 0 18" fill="none" stroke="#E4E4E7" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="360" height="120" fill="url(#grid-mfrag)" rx="6" />
          <rect x="12" y="18" width="80" height="32" rx="4" fill="#FFFFFF" stroke="#D4D4D8" />
          <text x="52" y="38" textAnchor="middle" fill="#18181B" fontSize="9" fontFamily="JetBrains Mono, monospace">PDF / DOCX</text>
          <rect x="12" y="68" width="80" height="32" rx="4" fill="#FFFFFF" stroke="#D4D4D8" />
          <text x="52" y="88" textAnchor="middle" fill="#059669" fontSize="9" fontFamily="JetBrains Mono, monospace">CSV / XLSX</text>
          <path d="M 92 34 C 118 34, 118 60, 140 60" fill="none" stroke="#2563EB" strokeWidth="1.5" />
          <path d="M 92 84 C 118 84, 118 60, 140 60" fill="none" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="140" y="40" width="86" height="40" rx="4" fill="#2563EB" />
          <text x="183" y="57" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontFamily="JetBrains Mono, monospace">Hybrid KB</text>
          <text x="183" y="70" textAnchor="middle" fill="#DBEAFE" fontSize="7.8" fontFamily="JetBrains Mono, monospace">BM25 + Dense</text>
          <path d="M 226 60 L 254 60" fill="none" stroke="#18181B" strokeWidth="1.5" />
          <rect x="254" y="32" width="94" height="56" rx="4" fill="#FFFFFF" stroke="#18181B" />
          <text x="301" y="54" textAnchor="middle" fill="#18181B" fontSize="8.8" fontFamily="JetBrains Mono, monospace">Groq RAG</text>
          <text x="301" y="69" textAnchor="middle" fill="#2563EB" fontSize="8" fontFamily="JetBrains Mono, monospace">T=0.0 · Cited</text>
        </svg>
      );

    case "safesql-rdbms":
      return (
        <svg viewBox="0 0 360 120" className="w-full h-28" aria-hidden="true">
          <defs>
            <pattern id="grid-sql" width="18" height="18" patternUnits="userSpaceOnUse">
              <path d="M 18 0 L 0 0 0 18" fill="none" stroke="#E4E4E7" strokeWidth="0.7" />
            </pattern>
          </defs>
          <rect width="360" height="120" fill="url(#grid-sql)" rx="6" />
          <rect x="12" y="18" width="84" height="32" rx="4" fill="#FFFFFF" stroke="#D4D4D8" />
          <text x="54" y="38" textAnchor="middle" fill="#18181B" fontSize="8.8" fontFamily="JetBrains Mono, monospace">NL + AST Guard</text>
          <rect x="12" y="68" width="84" height="32" rx="4" fill="#FFFFFF" stroke="#D4D4D8" />
          <text x="54" y="88" textAnchor="middle" fill="#059669" fontSize="8.8" fontFamily="JetBrains Mono, monospace">FOR UPDATE</text>
          <path d="M 96 34 C 122 34, 122 60, 144 60" fill="none" stroke="#2563EB" strokeWidth="1.5" />
          <path d="M 96 84 C 122 84, 122 60, 144 60" fill="none" stroke="#2563EB" strokeWidth="1.5" />
          <rect x="144" y="38" width="88" height="44" rx="4" fill="#2563EB" />
          <text x="188" y="57" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontFamily="JetBrains Mono, monospace">MySQL 8.0</text>
          <text x="188" y="71" textAnchor="middle" fill="#DBEAFE" fontSize="7.6" fontFamily="JetBrains Mono, monospace">3NF + Partitioned</text>
          <path d="M 232 60 L 258 60" fill="none" stroke="#18181B" strokeWidth="1.5" />
          <rect x="258" y="32" width="90" height="56" rx="4" fill="#FFFFFF" stroke="#18181B" />
          <text x="303" y="54" textAnchor="middle" fill="#18181B" fontSize="8.8" fontFamily="JetBrains Mono, monospace">5.4x Speedup</text>
          <text x="303" y="70" textAnchor="middle" fill="#2563EB" fontSize="8" fontFamily="JetBrains Mono, monospace">100% SQLi Block</text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 360 120" className="w-full h-28" aria-hidden="true">
          <line x1="28" y1="96" x2="336" y2="96" stroke="#A1A1AA" strokeWidth="1" />
          <line x1="28" y1="18" x2="28" y2="96" stroke="#A1A1AA" strokeWidth="1" />
          <path d="M 36 88 C 96 76, 136 28, 196 30 C 256 32, 290 66, 330 80" fill="none" stroke="#18181B" strokeWidth="1.5" />
          <path d="M 36 88 C 102 68, 146 18, 206 20 C 266 22, 296 58, 330 74" fill="none" stroke="#2563EB" strokeWidth="2" />
          <circle cx="204" cy="20" r="4.5" fill="#2563EB" />
          <line x1="204" y1="20" x2="204" y2="96" stroke="#2563EB" strokeWidth="1" strokeDasharray="3 3" />
          <text x="212" y="28" fill="#2563EB" fontSize="9" fontFamily="JetBrains Mono, monospace">Optimal +6.8% Margin</text>
          <text x="334" y="110" textAnchor="end" fill="#71717A" fontSize="8.5" fontFamily="JetBrains Mono, monospace">Elasticity / Ramadan Surge</text>
        </svg>
      );
  }
}
