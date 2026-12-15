import { useEffect, useState } from "react";
import { ArrowRight, RotateCcw, AlertCircle, Loader2 } from "lucide-react";
import type { PortfolioProject } from "../data/projects";

export interface LiveDemoResult {
  primaryLabel: string;
  confidence: number;
  summary: string;
  normalizedOrTranslated: string;
  detectedEntities: Array<{
    text: string;
    type: string;
    note: string;
  }>;
  engineeringNotes: string[];
  latencyMs: number;
  modelUsed: string;
}

interface LiveModelSandboxProps {
  project: PortfolioProject;
  compact?: boolean;
  ownerToken?: string | null;
}

export function LiveModelSandbox({
  project,
  compact = false,
  ownerToken = null,
}: LiveModelSandboxProps) {
  const [input, setInput] = useState(project.demoPresets[0]?.text ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<LiveDemoResult | null>(null);

  useEffect(() => {
    setInput(project.demoPresets[0]?.text ?? "");
    setResult(null);
    setError(null);
  }, [project.id, project.demoPresets]);

  async function runInference() {
    if (!input.trim() || loading) return;
    setLoading(true);
    setError(null);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (ownerToken) {
        headers["x-owner-token"] = ownerToken;
      }
      const res = await fetch("/api/demo/analyze", {
        method: "POST",
        headers,
        body: JSON.stringify({
          projectId: project.id,
          input: input.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Inference request failed.");
      }
      setResult(data as LiveDemoResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run model analysis.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor={`sandbox-input-${project.id}`}
            className="text-sm font-medium text-[#09090B]"
          >
            {project.demoPromptLabel}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {project.demoPresets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setInput(preset.text);
                  setError(null);
                }}
                className="px-3 py-1.5 text-xs font-medium text-[#3F3F46] bg-[#F4F4F5] hover:bg-[#E4E4E7] hover:text-[#09090B] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          id={`sandbox-input-${project.id}`}
          rows={compact ? 3 : 4}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          dir="auto"
          placeholder="Enter Arabic, English, or code-switched domain input..."
          className="w-full rounded-xl border border-[#D4D4D8] bg-white px-4 py-3 text-sm leading-relaxed text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 transition-colors"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-[#71717A]">
            Pipeline: {project.modelStack.slice(0, 3).join(" · ")}
          </p>
          <div className="flex items-center gap-3">
            {result && (
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#52525B] hover:text-[#09090B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={runInference}
              disabled={loading || input.trim().length < 5}
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Analysis
                </>
              ) : (
                <>
                  Run Live Model
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-medium">Inference unavailable</p>
            <p className="text-xs leading-relaxed text-[#7F1D1D]">{error}</p>
          </div>
        </div>
      )}

      {result && (
        <div className="border-t border-[#E4E4E7] pt-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pb-5 border-b border-[#E4E4E7]">
            <div>
              <p className="text-xs text-[#71717A] mb-1">Primary Classification</p>
              <p className="text-base font-semibold text-[#09090B]">{result.primaryLabel}</p>
            </div>
            <div>
              <p className="text-xs text-[#71717A] mb-1">Calibrated Confidence</p>
              <p className="font-mono text-base font-semibold text-[#2563EB] tabular-nums">
                {Number(result.confidence).toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A] mb-1">Measured Response Time</p>
              <p className="font-mono text-base font-semibold text-[#09090B] tabular-nums">
                {result.latencyMs} ms
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-[#71717A]">Model Evaluation Summary</h4>
              <p className="text-sm leading-relaxed text-[#18181B]" dir="auto">
                {result.summary}
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-[#71717A]">
                Normalized / Bilingual Output
              </h4>
              <p
                className="rounded-lg bg-[#F4F4F5] p-4 text-sm leading-relaxed text-[#09090B]"
                dir="auto"
              >
                {result.normalizedOrTranslated}
              </p>
            </div>
          </div>

          {result.detectedEntities.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-medium text-[#71717A]">
                Extracted Entities &amp; Signals
              </h4>
              <div className="overflow-x-auto border border-[#E4E4E7] rounded-xl">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#71717A]">
                      <th className="px-4 py-2.5 font-medium">Span / Signal</th>
                      <th className="px-4 py-2.5 font-medium">Category</th>
                      <th className="px-4 py-2.5 font-medium">Interpretation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4E7] bg-white">
                    {result.detectedEntities.map((entity, idx) => (
                      <tr key={`${entity.text}-${idx}`}>
                        <td className="px-4 py-2.5 font-mono text-xs text-[#09090B]" dir="auto">
                          {entity.text}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs text-[#2563EB]">
                          {entity.type}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-[#3F3F46]" dir="auto">
                          {entity.note}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {result.engineeringNotes.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-medium text-[#71717A]">
                Production ML Engineering Notes
              </h4>
              <ul className="space-y-2 text-sm text-[#3F3F46]">
                {result.engineeringNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="font-mono text-xs text-[#2563EB] mt-1 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
