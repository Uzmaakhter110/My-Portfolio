import { useEffect, useMemo, useState } from "react";
import {
  X,
  Github,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  SlidersHorizontal,
  GitBranch,
  RotateCcw,
  Lock,
} from "lucide-react";

interface CrisisScenario {
  id: string;
  label: string;
  domain: string;
  brief: string;
  baselinePlaybook: string;
  plans: Array<{
    id: string;
    title: string;
    summary: string;
    requiresComms: boolean;
    highResourceCost: boolean;
    slowExecution: boolean;
    safetyRisk: boolean;
    singleNodeDependent: boolean;
  }>;
}

const CRISIS_SCENARIOS: CrisisScenario[] = [
  {
    id: "grid-hospital",
    label: "Grid & Hospital Microgrid Outage",
    domain: "Critical Infrastructure",
    brief:
      "48°C heatwave tripped Substation S-14, cutting primary grid power to 3 district hospitals (420 ICU beds) and water pumping stations. Backup diesel generators have 3.5 hours of fuel remaining.",
    baselinePlaybook:
      "Standard playbook routes cloud SCADA load-shedding and dispatches centralized fuel tankers along Highway 7.",
    plans: [
      {
        id: "P1",
        title: "Decentralized Islanded Microgrid + Local Solar-Battery Load Shedding",
        summary:
          "Isolate ICU & chilled-water feeders onto local battery/solar microgrids, execute deterministic offline breaker schedules, and pre-stage compact fuel bladders via secondary municipal corridors.",
        requiresComms: false,
        highResourceCost: false,
        slowExecution: false,
        safetyRisk: false,
        singleNodeDependent: false,
      },
      {
        id: "P2",
        title: "Centralized Cloud SCADA Re-Routing + Heavy Tanker Convoy",
        summary:
          "Use cloud telemetry to rebalance neighboring substation S-15 and dispatch 4 heavy diesel tankers via primary expressway.",
        requiresComms: true,
        highResourceCost: true,
        slowExecution: true,
        safetyRisk: false,
        singleNodeDependent: true,
      },
      {
        id: "P3",
        title: "Emergency Patient Evacuation to Peripheral Clinics",
        summary:
          "Initiate rapid ambulance transfer of 140 stable step-down patients to peripheral facilities while shedding non-critical hospital HVAC.",
        requiresComms: false,
        highResourceCost: true,
        slowExecution: true,
        safetyRisk: true,
        singleNodeDependent: false,
      },
    ],
  },
  {
    id: "cold-chain",
    label: "Cold-Chain Medical Supply Disruption",
    domain: "Logistics & Healthcare",
    brief:
      "Flash flooding closed the main port bridge stranding 18,000 temperature-sensitive insulin & vaccine doses (2–8°C). Refrigerated container battery packs drop below threshold in 110 minutes.",
    baselinePlaybook:
      "Standard playbook waits for highway clearance and reroutes via central customs warehouse using cloud ERP manifests.",
    plans: [
      {
        id: "P1",
        title: "Split-Lot Drone + Local Pharmacy Cold-Vault Triage",
        summary:
          "Decompose cargo into priority medical batches, transfer immediately to certified clinic cold-rooms within 6 km using local municipal vehicles, and log paper + offline QR chain-of-custody.",
        requiresComms: false,
        highResourceCost: false,
        slowExecution: false,
        safetyRisk: false,
        singleNodeDependent: false,
      },
      {
        id: "P2",
        title: "Re-Route Full Refrigerated Convoy via 95 km Northern Detour",
        summary:
          "Keep containers sealed and reroute all heavy reefers via northern bypass with cloud GPS temperature telemetry.",
        requiresComms: true,
        highResourceCost: true,
        slowExecution: true,
        safetyRisk: false,
        singleNodeDependent: true,
      },
      {
        id: "P3",
        title: "Bypass Cold-Chain Audit & Distribute Directly to Field Shelters",
        summary:
          "Skip batch temperature verification to accelerate immediate field distribution before battery depletion.",
        requiresComms: false,
        highResourceCost: false,
        slowExecution: false,
        safetyRisk: true,
        singleNodeDependent: false,
      },
    ],
  },
  {
    id: "telecom-blackout",
    label: "Telecom & Emergency Dispatch Blackout",
    domain: "Public Safety & Comms",
    brief:
      "Dual metro fiber cut severed 65% of regional cellular towers and 911/emergency VoIP routing during a coastal dust storm. Citizen distress calls are queuing with 18-minute delays.",
    baselinePlaybook:
      "Standard playbook fails over to cloud SIP trunks and pushes SMS broadcast alerts via centralized telecom NOC.",
    plans: [
      {
        id: "P1",
        title: "VHF Mesh Relay + Edge-Cached Bilingual Voice Triage Nodes",
        summary:
          "Activate municipal VHF/LoRa mesh bridges across district fire stations, deploy offline edge speech triage at shelters, and prioritize life-safety dispatches via deterministic severity rules.",
        requiresComms: false,
        highResourceCost: false,
        slowExecution: false,
        safetyRisk: false,
        singleNodeDependent: false,
      },
      {
        id: "P2",
        title: "Cloud Satellite Backhaul Failover for Central NOC",
        summary:
          "Spin up single-hub LEO satellite backhaul at headquarters to restore centralized cloud VoIP queues.",
        requiresComms: true,
        highResourceCost: true,
        slowExecution: true,
        safetyRisk: false,
        singleNodeDependent: true,
      },
      {
        id: "P3",
        title: "Autonomous Unverified Broadcast Re-Routing",
        summary:
          "Allow automated AI dispatchers to redirect ambulances without human dispatcher verification to clear backlog.",
        requiresComms: false,
        highResourceCost: false,
        slowExecution: false,
        safetyRisk: true,
        singleNodeDependent: false,
      },
    ],
  },
];

interface ConstraintToggle {
  id: string;
  label: string;
  impact: string;
}

const NOVEL_CONSTRAINTS: ConstraintToggle[] = [
  { id: "comms_blackout", label: "Comms Blackout (Offline Only)", impact: "Eliminates cloud/API-dependent playbooks" },
  { id: "resource_cap", label: "Resource / Budget Cap (-40%)", impact: "Penalizes heavy fuel/fleet logistics" },
  { id: "hard_window", label: "Hard Time Horizon (<90 min)", impact: "Rejects slow multi-hour mobilization" },
  { id: "safety_redline", label: "Strict Safety Red-Line", impact: "Blocks unverified / high-risk shortcuts" },
  { id: "cascade_failure", label: "Cascade Node Failure", impact: "Penalizes single-hub dependencies" },
];

export function CrunchCrisisDemo() {
  const [scenarioId, setScenarioId] = useState(CRISIS_SCENARIOS[0].id);
  const [activeConstraints, setActiveConstraints] = useState<string[]>([
    "comms_blackout",
    "hard_window",
    "safety_redline",
  ]);
  const [showJson, setShowJson] = useState(false);

  const scenario =
    CRISIS_SCENARIOS.find((s) => s.id === scenarioId) ?? CRISIS_SCENARIOS[0];

  function toggleConstraint(id: string) {
    setActiveConstraints((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const evaluation = useMemo(() => {
    const activeSet = new Set(activeConstraints);

    const evaluatedPlans = scenario.plans
      .map((plan) => {
        const violations: string[] = [];
        let score = 96;

        if (activeSet.has("comms_blackout") && plan.requiresComms) {
          violations.push("Violates Offline Constraint (requires cloud telemetry)");
          score -= 48;
        }
        if (activeSet.has("resource_cap") && plan.highResourceCost) {
          violations.push("Exceeds -40% Resource Cap");
          score -= 26;
        }
        if (activeSet.has("hard_window") && plan.slowExecution) {
          violations.push("Breaches <90 min Time Horizon");
          score -= 34;
        }
        if (activeSet.has("safety_redline") && plan.safetyRisk) {
          violations.push("Blocked by Safety Red-Line (unverified risk)");
          score -= 60;
        }
        if (activeSet.has("cascade_failure") && plan.singleNodeDependent) {
          violations.push("Vulnerable to Secondary Cascade Failure");
          score -= 28;
        }

        // Light penalty if all 5 constraints stack even on resilient plan
        if (violations.length === 0 && activeConstraints.length >= 4) {
          score -= (activeConstraints.length - 3) * 3;
        }

        const clamped = Math.max(8, Math.min(98, score));
        const status: "RECOMMENDED" | "DEGRADED" | "REJECTED" =
          violations.length === 0
            ? "RECOMMENDED"
            : clamped >= 45
              ? "DEGRADED"
              : "REJECTED";

        return { ...plan, violations, score: clamped, status };
      })
      .sort((a, b) => b.score - a.score);

    const topPlan = evaluatedPlans[0];
    const rejectedCount = evaluatedPlans.filter((p) => p.status === "REJECTED").length;

    return {
      evaluatedPlans,
      topPlan,
      rejectedCount,
      activeCount: activeConstraints.length,
    };
  }, [scenario, activeConstraints]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-[#2563EB]">
            INTERACTIVE WORKSPACE · AGENTIC CRISIS REASONING UNDER NOVEL CONSTRAINTS
          </p>
          <p className="text-xs text-[#52525B] mt-0.5">
            Inject shifting operational constraints live to see how CRUNCH invalidates brittle playbooks and synthesizes verified decision guidance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJson((prev) => !prev)}
            className="rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 font-mono text-xs text-[#09090B] hover:border-[#2563EB] transition-colors cursor-pointer"
          >
            {showJson ? "View Decision UI" : "Inspect JSON Plan"}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveConstraints(["comms_blackout", "hard_window", "safety_redline"]);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-medium text-[#3F3F46] hover:border-[#09090B] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Scenario Switcher */}
      <div className="flex flex-wrap gap-2">
        {CRISIS_SCENARIOS.map((sc) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => {
              setScenarioId(sc.id);
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              scenarioId === sc.id
                ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                : "border-[#E4E4E7] bg-[#FAFAFA] text-[#3F3F46] hover:border-[#A1A1AA]"
            }`}
          >
            {sc.label}
          </button>
        ))}
      </div>

      {/* Read-Only Crisis Brief Display */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#52525B]">
            Active Crisis Situation Brief ({scenario.domain})
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
            Read-Only Verified Scenario
          </span>
        </div>
        <div className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3 text-xs leading-relaxed text-[#09090B]">
          {scenario.brief}
        </div>
      </div>

      {/* Novel Shifting Operational Constraints Toggles */}
      <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#09090B]">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#2563EB]" />
            <span>Inject Novel Operational Constraints ({activeConstraints.length}/5 Active)</span>
          </div>
          <span className="font-mono text-[11px] text-[#52525B]">
            Click to shift live environment rules
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {NOVEL_CONSTRAINTS.map((c) => {
            const active = activeConstraints.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleConstraint(c.id)}
                className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? "border-[#DC2626] bg-[#FEF2F2]"
                    : "border-[#E4E4E7] bg-white hover:border-[#A1A1AA]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      active ? "text-[#991B1B]" : "text-[#09090B]"
                    }`}
                  >
                    {c.label}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      active ? "text-[#DC2626]" : "text-[#A1A1AA]"
                    }`}
                  >
                    {active ? "ON" : "OFF"}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#52525B]">{c.impact}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4-Stage Agentic Reasoning Trace */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          { step: "01", title: "Constraint Parser", meta: `${evaluation.activeCount} active rules` },
          { step: "02", title: "Playbook Pruner", meta: `${evaluation.rejectedCount} plans pruned` },
          { step: "03", title: "Trade-Off Ranker", meta: `Top ${evaluation.topPlan.score}% fit` },
          { step: "04", title: "Red-Line Verifier", meta: evaluation.topPlan.violations.length === 0 ? "Verified Safe" : "Risk Flagged" },
        ].map((stage) => (
          <div
            key={stage.step}
            className="rounded-xl border border-[#E4E4E7] bg-white px-3 py-2.5 flex items-center gap-2"
          >
            <GitBranch className="h-4 w-4 text-[#2563EB] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#09090B] truncate">
                {stage.step}. {stage.title}
              </p>
              <p className="font-mono text-[10px] text-[#52525B] tabular-nums">{stage.meta}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Decision Output */}
      {showJson ? (
        <div
          className="overflow-hidden rounded-xl border border-[#27272A] bg-[#09090B]"
          aria-readonly="true"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] px-4 py-2.5 text-[11px] font-mono text-[#A1A1AA]">
            <span>decision_plan.json</span>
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
                system: "CRUNCH-v1-Constraint-Reasoning",
                scenario: scenario.label,
                active_novel_constraints: activeConstraints,
                selected_decision: {
                  plan_id: evaluation.topPlan.id,
                  title: evaluation.topPlan.title,
                  feasibility_score_pct: evaluation.topPlan.score,
                  status: evaluation.topPlan.status,
                  constraint_violations: evaluation.topPlan.violations,
                },
                evaluated_alternatives: evaluation.evaluatedPlans.map((p) => ({
                  id: p.id,
                  status: p.status,
                  score: p.score,
                  violations: p.violations,
                })),
              },
              null,
              2
            )}
          </pre>
        </div>
      ) : (
        <div className="space-y-3">
          {evaluation.evaluatedPlans.map((plan) => (
            <div
              key={plan.id}
              className={`rounded-xl border p-4 space-y-2 ${
                plan.status === "RECOMMENDED"
                  ? "border-[#BBF7D0] bg-[#F0FDF4]"
                  : plan.status === "DEGRADED"
                    ? "border-[#FDE68A] bg-[#FFFBEB]"
                    : "border-[#E4E4E7] bg-[#FAFAFA] opacity-85"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {plan.status === "RECOMMENDED" ? (
                    <CheckCircle2 className="h-4 w-4 text-[#166534] shrink-0" />
                  ) : plan.status === "DEGRADED" ? (
                    <AlertTriangle className="h-4 w-4 text-[#92400E] shrink-0" />
                  ) : (
                    <ShieldAlert className="h-4 w-4 text-[#DC2626] shrink-0" />
                  )}
                  <h4 className="font-display text-sm font-semibold text-[#09090B]">
                    {plan.id}. {plan.title}
                  </h4>
                </div>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                    plan.status === "RECOMMENDED"
                      ? "bg-[#DCFCE7] text-[#166534]"
                      : plan.status === "DEGRADED"
                        ? "bg-[#FEF3C7] text-[#92400E]"
                        : "bg-[#FEE2E2] text-[#991B1B]"
                  }`}
                >
                  {plan.status} · {plan.score}%
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#3F3F46]">{plan.summary}</p>

              {plan.violations.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {plan.violations.map((v, idx) => (
                    <span
                      key={idx}
                      className="rounded-md bg-[#FEE2E2] px-2 py-0.5 font-mono text-[10px] font-medium text-[#991B1B]"
                    >
                      ✗ {v}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface CrunchModalProps {
  open: boolean;
  repoUrl: string;
  onClose: () => void;
}

export function CrunchModal({ open, repoUrl, onClose }: CrunchModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 sm:p-6 backdrop-blur-[2px] print:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crunch-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white border border-[#E4E4E7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E4E4E7] px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs text-[#71717A] truncate">
              GH-01 · Agentic Reasoning &amp; Decision AI · GitHub Repository
            </p>
            <h2
              id="crunch-modal-title"
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#09090B] truncate"
            >
              CRUNCH — Crisis Reasoning Under Novel Constraints
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href={repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Github className="pointer-events-none h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">View GitHub Repo</span>
              <span className="sm:hidden">GitHub</span>
              <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#71717A]" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close CRUNCH workspace"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
          <CrunchCrisisDemo />
        </div>
      </div>
    </div>
  );
}
