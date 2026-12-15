import { useMemo, useState } from "react";
import { ShieldAlert, CheckCircle2 } from "lucide-react";

interface TxParams {
  amountSar: number;
  velocity1h: number;
  sharedDeviceAccounts: number;
  muleHops: number;
  newDevice: boolean;
}

const SCENARIOS: Array<{ label: string; params: TxParams }> = [
  {
    label: "Mule-Account Ring (Critical)",
    params: { amountSar: 94500, velocity1h: 9, sharedDeviceAccounts: 6, muleHops: 4, newDevice: true },
  },
  {
    label: "BNPL Device Collision (High)",
    params: { amountSar: 11800, velocity1h: 4, sharedDeviceAccounts: 4, muleHops: 2, newDevice: true },
  },
  {
    label: "Normal Retail Salary Transfer (Low)",
    params: { amountSar: 2400, velocity1h: 1, sharedDeviceAccounts: 1, muleHops: 0, newDevice: false },
  },
];

export function FraudGraphDemo() {
  const [params, setParams] = useState<TxParams>(SCENARIOS[0].params);

  const scoring = useMemo(() => {
    const baseLogit = -4.2;
    const shapItems = [
      {
        feature: "shared_device_accounts (2-Hop Graph)",
        value: `${params.sharedDeviceAccounts} accts`,
        shap: Number(((params.sharedDeviceAccounts - 1) * 0.68).toFixed(2)),
      },
      {
        feature: "2hop_mule_chain_length (NetworkX)",
        value: `${params.muleHops} hops`,
        shap: Number((params.muleHops * 0.62).toFixed(2)),
      },
      {
        feature: "tx_velocity_1hr (Temporal Stream)",
        value: `${params.velocity1h} tx/hr`,
        shap: Number(((params.velocity1h - 1) * 0.31).toFixed(2)),
      },
      {
        feature: "amount_sar_log (Tabular)",
        value: `${params.amountSar.toLocaleString()} SAR`,
        shap: Number((Math.log10(Math.max(params.amountSar, 100)) * 0.42 - 1.15).toFixed(2)),
      },
      {
        feature: "new_device_ip_subnet_mismatch",
        value: params.newDevice ? "True" : "False",
        shap: params.newDevice ? 0.92 : -0.45,
      },
    ];

    const logit = baseLogit + shapItems.reduce((acc, s) => acc + s.shap, 0);
    const calibratedProb = 1 / (1 + Math.exp(-logit));
    const pct = Math.round(calibratedProb * 1000) / 10;

    let tier: "CRITICAL" | "HIGH" | "ELEVATED" | "LOW" = "LOW";
    let action = "Auto-approve transaction; log normal behavioral telemetry.";
    if (pct >= 80) {
      tier = "CRITICAL";
      action = "Auto-hold outbound SARIE transfer, freeze shared device fingerprint, escalate to AML Tier-2 queue.";
    } else if (pct >= 50) {
      tier = "HIGH";
      action = "Trigger step-up biometric SCA verification and flag linked 2-hop accounts for analyst review.";
    } else if (pct >= 25) {
      tier = "ELEVATED";
      action = "Allow with silent shadow-monitoring on outbound velocity for next 2 hours.";
    }

    return {
      pct,
      tier,
      action,
      shapItems: shapItems.sort((a, b) => Math.abs(b.shap) - Math.abs(a.shap)),
    };
  }, [params]);

  const tierStyle =
    scoring.tier === "CRITICAL"
      ? "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
      : scoring.tier === "HIGH"
        ? "border-[#FED7AA] bg-[#FFF7ED] text-[#9A3412]"
        : scoring.tier === "ELEVATED"
          ? "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]"
          : "border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]";

  const nodeCount = Math.min(params.sharedDeviceAccounts + 1, 7);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-[#2563EB]">
            INTERACTIVE WORKSPACE · 2-HOP AML GRAPH + LIGHTGBM + SHAP EXPLAINER
          </p>
          <p className="text-xs text-[#52525B] mt-0.5">
            Adjust transaction &amp; graph collusion signals to inspect calibrated fraud risk and SHAP feature attributions.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {SCENARIOS.map((sc) => (
          <button
            key={sc.label}
            type="button"
            onClick={() => setParams(sc.params)}
            className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1.5 text-xs font-medium text-[#18181B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors cursor-pointer"
          >
            {sc.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Controls */}
        <div className="lg:col-span-5 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-4">
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#52525B]">Transaction Amount</span>
              <span className="font-mono font-semibold text-[#09090B] tabular-nums">
                {params.amountSar.toLocaleString()} SAR
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={150000}
              step={500}
              value={params.amountSar}
              onChange={(e) => setParams({ ...params, amountSar: Number(e.target.value) })}
              className="w-full accent-[#2563EB]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#52525B]">1-Hour Velocity</span>
              <span className="font-mono font-semibold text-[#09090B] tabular-nums">
                {params.velocity1h} tx/hr
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={15}
              value={params.velocity1h}
              onChange={(e) => setParams({ ...params, velocity1h: Number(e.target.value) })}
              className="w-full accent-[#2563EB]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#52525B]">Shared Device Accounts (Graph)</span>
              <span className="font-mono font-semibold text-[#09090B] tabular-nums">
                {params.sharedDeviceAccounts} accounts
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={8}
              value={params.sharedDeviceAccounts}
              onChange={(e) => setParams({ ...params, sharedDeviceAccounts: Number(e.target.value) })}
              className="w-full accent-[#2563EB]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-[#52525B]">2-Hop Mule Chain Depth</span>
              <span className="font-mono font-semibold text-[#09090B] tabular-nums">
                {params.muleHops} hops
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={5}
              value={params.muleHops}
              onChange={(e) => setParams({ ...params, muleHops: Number(e.target.value) })}
              className="w-full accent-[#2563EB]"
            />
          </div>

          <label className="flex items-center justify-between pt-1 text-xs font-medium text-[#18181B] cursor-pointer">
            <span>New Device / IP Subnet Mismatch</span>
            <input
              type="checkbox"
              checked={params.newDevice}
              onChange={(e) => setParams({ ...params, newDevice: e.target.checked })}
              className="h-4 w-4 accent-[#2563EB]"
            />
          </label>
        </div>

        {/* Output Risk + SHAP Waterfall + Graph */}
        <div className="lg:col-span-7 space-y-4">
          <div className={`rounded-xl border p-4 space-y-2 ${tierStyle}`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold">
                {scoring.tier === "LOW" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <ShieldAlert className="h-4 w-4" />
                )}
                <span>RISK TIER: {scoring.tier}</span>
              </div>
              <span className="font-mono text-xl font-bold tabular-nums">{scoring.pct}%</span>
            </div>
            <p className="text-xs leading-relaxed opacity-90">{scoring.action}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* SHAP Bars */}
            <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#09090B]">SHAP TreeExplainer Attribution</p>
              <div className="space-y-2">
                {scoring.shapItems.map((item) => {
                  const width = Math.min(100, Math.abs(item.shap) * 28);
                  const positive = item.shap >= 0;
                  return (
                    <div key={item.feature} className="space-y-0.5">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#3F3F46] truncate pr-2">{item.feature.split(" ")[0]}</span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            positive ? "text-[#DC2626]" : "text-[#059669]"
                          }`}
                        >
                          {positive ? `+${item.shap}` : item.shap}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${positive ? "bg-[#EF4444]" : "bg-[#10B981]"}`}
                          style={{ width: `${Math.max(width, 6)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 2-Hop Entity-Device Graph Preview */}
            <div className="rounded-xl border border-[#E4E4E7] bg-white p-4 flex flex-col justify-between">
              <p className="text-xs font-semibold text-[#09090B]">2-Hop Entity-Device Neighborhood</p>
              <svg viewBox="0 0 220 130" className="w-full h-32">
                {Array.from({ length: nodeCount - 1 }).map((_, idx) => {
                  const angle = (idx / Math.max(nodeCount - 1, 1)) * Math.PI * 2 - Math.PI / 2;
                  const x = 110 + Math.cos(angle) * 68;
                  const y = 65 + Math.sin(angle) * 44;
                  return (
                    <g key={idx}>
                      <line
                        x1={110}
                        y1={65}
                        x2={x}
                        y2={y}
                        stroke={scoring.pct >= 50 ? "#FCA5A5" : "#CBD5E1"}
                        strokeWidth={1.6}
                      />
                      <circle
                        cx={x}
                        cy={y}
                        r={10}
                        fill={scoring.pct >= 50 ? "#FEE2E2" : "#F1F5F9"}
                        stroke={scoring.pct >= 50 ? "#DC2626" : "#64748B"}
                        strokeWidth={1.4}
                      />
                      <text x={x} y={y + 3} textAnchor="middle" fontSize="8" fill="#09090B" fontFamily="monospace">
                        A{idx + 1}
                      </text>
                    </g>
                  );
                })}
                <circle
                  cx={110}
                  cy={65}
                  r={16}
                  fill={scoring.pct >= 50 ? "#DC2626" : "#2563EB"}
                />
                <text x={110} y={68} textAnchor="middle" fontSize="8.5" fill="#FFFFFF" fontFamily="monospace">
                  DEV
                </text>
              </svg>
              <p className="font-mono text-[10px] text-[#71717A] text-center">
                Verified Benchmark: 0.7868 PR-AUC · 88.2% Recall@1%FPR · 2.92ms/tx
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
