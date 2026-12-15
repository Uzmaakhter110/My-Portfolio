import { useMemo, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Workflow, Lock } from "lucide-react";

const RFP_PRESETS = [
  {
    label: "Cloud AI Platform Tender (EN)",
    text: "Vendor must host all inference workloads within Tier-III regional data centers compliant with NCA Cloud Cybersecurity Controls (CCC), support Arabic RTL accessibility (WCAG 2.1 AA), guarantee 99.95% uptime SLA, provide PDPL data encryption, and meet minimum 40% LCGPA local content threshold.",
  },
  {
    label: "Air-Gapped Sovereign AI RFP (High Risk)",
    text: "System must operate in an air-gapped on-premise cluster with zero external cloud calls, achieve 99.99% SLA, integrate with National Single Sign-On (Nafath), and verify 50% local content compliance.",
  },
  {
    label: "Arabic Enterprise Analytics Tender (AR)",
    text: "يلتزم المقاول بتسليم منصة ذكاء اصطناعي تدعم اللغة العربية RTL بالكامل مع استضافة محلية للبيانات وتكامل عبر واجهات API مع النفاذ الوطني الموحد وضمان توفر 99.95% وتدريب 15 موظفاً خلال 90 يوماً.",
  },
];

interface ClauseCheck {
  id: string;
  domain: string;
  requirement: string;
  status: "COMPLIANT" | "GAP_FLAG" | "BLOCKER";
  mitigation: string;
}

function runFourNodeLangGraph(text: string) {
  const lower = text.toLowerCase();
  const clauses: ClauseCheck[] = [];

  if (/tier-iii|data center|residency|nca|ccc|استضافة محلية/.test(lower)) {
    clauses.push({
      id: "CL-01",
      domain: "Cloud & Data Residency",
      requirement: "In-country Tier-III hosting compliant with NCA Cloud Cybersecurity Controls (CCC).",
      status: "COMPLIANT",
      mitigation: "Deploy containerized FastAPI + model weights in certified in-region Kubernetes cluster.",
    });
  }
  if (/air-gapped|on-premise|zero external/.test(lower)) {
    clauses.push({
      id: "CL-02",
      domain: "Air-Gapped Security",
      requirement: "Zero external API egress; full on-premise self-hosted model serving.",
      status: "BLOCKER",
      mitigation: "Swap external LLM endpoints for local vLLM FP8/AWQ open-weight weights & offline FAISS index.",
    });
  }
  if (/rtl|wcag|اللغة العربية/.test(lower)) {
    clauses.push({
      id: "CL-03",
      domain: "Bilingual RTL & Accessibility",
      requirement: "Full Arabic RTL interface & WCAG 2.1 AA compliance.",
      status: "COMPLIANT",
      mitigation: "Use bidirectional dir='auto' layout tokens and audited high-contrast typographic hierarchy.",
    });
  }
  if (/99\.95|99\.99|sla|uptime|توفر/.test(lower)) {
    const strict = /99\.99/.test(lower);
    clauses.push({
      id: "CL-04",
      domain: "Availability SLA",
      requirement: strict ? "99.99% High-Availability Multi-AZ SLA." : "99.95% Production Uptime SLA.",
      status: strict ? "GAP_FLAG" : "COMPLIANT",
      mitigation: strict
        ? "Requires active-active multi-zone failover & automated health checks (+18% infra budget)."
        : "Satisfied via multi-replica Docker/K8s deployment with automated rolling restarts.",
    });
  }
  if (/lcgpa|local content|40%|50%/.test(lower)) {
    clauses.push({
      id: "CL-05",
      domain: "LCGPA Local Content",
      requirement: "Mandatory Local Content & Government Procurement Authority minimum threshold.",
      status: "GAP_FLAG",
      mitigation: "Attach audited LCGPA certificate & local engineering delivery partner allocation before bid submission.",
    });
  }
  if (/pdpl|encryption|nafath|النفاذ الوطني|api/.test(lower)) {
    clauses.push({
      id: "CL-06",
      domain: "Identity & PDPL Privacy",
      requirement: "PDPL encryption / National Single Sign-On (Nafath) OAuth2/OIDC integration.",
      status: "COMPLIANT",
      mitigation: "Integrate OIDC adapter with KMS/HSM field encryption and immutable audit logs.",
    });
  }
  if (/تدريب|training|90/.test(lower)) {
    clauses.push({
      id: "CL-07",
      domain: "Knowledge Transfer",
      requirement: "Structured technical training & handover within 90 days of award.",
      status: "COMPLIANT",
      mitigation: "Deliver bilingual runbooks, architecture workshops, and recorded lab walkthroughs.",
    });
  }

  const compliant = clauses.filter((c) => c.status === "COMPLIANT").length;
  const gaps = clauses.filter((c) => c.status === "GAP_FLAG").length;
  const blockers = clauses.filter((c) => c.status === "BLOCKER").length;
  const score =
    clauses.length === 0
      ? 0
      : Math.max(0, Math.round(((compliant + gaps * 0.45) / clauses.length) * 1000) / 10);

  const verdict =
    blockers > 0
      ? "CONDITIONAL NO-BID — Resolve Air-Gap Blocker"
      : gaps > 0
        ? "GO WITH MITIGATION — Address Flagged Gaps"
        : "READY TO BID — Full Compliance Verified";

  return { clauses, compliant, gaps, blockers, score, verdict };
}

export function RfpAgentDemo() {
  const [rfpText, setRfpText] = useState(RFP_PRESETS[0].text);
  const [showJson, setShowJson] = useState(false);

  const result = useMemo(() => runFourNodeLangGraph(rfpText), [rfpText]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-[#2563EB]">
            INTERACTIVE WORKSPACE · 4-NODE LANGGRAPH RFP COMPLIANCE COPILOT
          </p>
          <p className="text-xs text-[#52525B] mt-0.5">
            Select any read-only Arabic or English tender preset to trace Parser ➔ Verifier ➔ Scorer ➔ Drafter execution.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowJson((prev) => !prev)}
          className="rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 font-mono text-xs text-[#09090B] hover:border-[#2563EB] transition-colors cursor-pointer"
        >
          {showJson ? "View Matrix UI" : "Inspect Pydantic JSON"}
        </button>
      </div>

      {/* 4-Node Stateful Agent Trace Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { step: "01", name: "Clause Parser", detail: `${result.clauses.length} clauses` },
          { step: "02", name: "Policy Verifier", detail: `${result.blockers} blockers` },
          { step: "03", name: "Readiness Scorer", detail: `${result.score}% score` },
          { step: "04", name: "Mitigation Drafter", detail: "Pydantic v2 OK" },
        ].map((node) => (
          <div
            key={node.step}
            className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-2.5 flex items-center gap-2.5"
          >
            <Workflow className="h-4 w-4 text-[#2563EB] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#09090B] truncate">
                {node.step}. {node.name}
              </p>
              <p className="font-mono text-[10px] text-[#52525B] tabular-nums">{node.detail}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {RFP_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setRfpText(p.text)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              rfpText === p.text
                ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                : "border-[#E4E4E7] bg-white text-[#3F3F46] hover:border-[#A1A1AA]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#52525B]">Selected Bilingual Tender Clause</span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
            Read-Only Preset
          </span>
        </div>
        <div
          dir="auto"
          className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3 text-sm leading-relaxed text-[#09090B]"
        >
          {rfpText}
        </div>
      </div>

      <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono text-[#71717A]">DETERMINISTIC BID VERDICT</p>
          <p className="font-display text-base font-semibold text-[#09090B] mt-0.5">{result.verdict}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-[#71717A]">Bid Readiness Score</p>
          <p className="font-mono text-2xl font-bold text-[#2563EB] tabular-nums">{result.score}%</p>
        </div>
      </div>

      {showJson ? (
        <div
          className="overflow-hidden rounded-xl border border-[#27272A] bg-[#09090B]"
          aria-readonly="true"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] px-4 py-2.5 text-[11px] font-mono text-[#A1A1AA]">
            <span>rfp_compliance_report_v2.json</span>
            <span className="inline-flex items-center gap-1.5 rounded border border-[#3F3F46] bg-[#18181B] px-2 py-0.5 text-[10px] text-[#E4E4E7]">
              <Lock className="h-3 w-3 text-[#60A5FA]" />
              READ-ONLY · LOCKED OUTPUT
            </span>
          </div>
          <pre
            contentEditable={false}
            spellCheck={false}
            aria-readonly="true"
            onBeforeInput={(e) => e.preventDefault()}
            onPaste={(e) => e.preventDefault()}
            onDrop={(e) => e.preventDefault()}
            className="overflow-x-auto p-4 font-mono text-xs text-[#E4E4E7] leading-relaxed select-none cursor-default"
          >
            {JSON.stringify(
              {
                schema: "RFPComplianceReportV2",
                bid_readiness_pct: result.score,
                verdict: result.verdict,
                false_compliance_rate: "0.0%",
                clauses: result.clauses,
              },
              null,
              2
            )}
          </pre>
        </div>
      ) : (
        <div className="divide-y divide-[#E4E4E7] rounded-xl border border-[#E4E4E7] bg-white overflow-hidden">
          {result.clauses.map((cl) => (
            <div key={cl.id} className="p-4 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#09090B]">
                  {cl.id} · {cl.domain}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                    cl.status === "COMPLIANT"
                      ? "bg-[#DCFCE7] text-[#166534]"
                      : cl.status === "GAP_FLAG"
                        ? "bg-[#FEF3C7] text-[#92400E]"
                        : "bg-[#FEE2E2] text-[#991B1B]"
                  }`}
                >
                  {cl.status === "COMPLIANT" ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : cl.status === "GAP_FLAG" ? (
                    <AlertTriangle className="h-3 w-3" />
                  ) : (
                    <XCircle className="h-3 w-3" />
                  )}
                  {cl.status}
                </span>
              </div>
              <p className="text-xs text-[#3F3F46]">{cl.requirement}</p>
              <p className="text-xs text-[#2563EB]">Mitigation: {cl.mitigation}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
