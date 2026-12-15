import { useEffect, useMemo, useState } from "react";
import {
  X,
  Github,
  ArrowUpRight,
  ThermometerSun,
  Trees,
  HeartPulse,
  DollarSign,
  RotateCcw,
  Lock,
} from "lucide-react";

interface CityBlock {
  id: string;
  zone: string;
  baseTempC: number;
  imperviousPct: number;
  canopyPct: number;
  vulnerablePop: number;
}

interface CityProfile {
  id: string;
  name: string;
  country: string;
  ambientPeakC: number;
  climateNote: string;
  blocks: CityBlock[];
}

const ZONE_TYPES = [
  "Dense Residential",
  "Commercial Core",
  "Transit Corridor",
  "Clinic / School Zone",
  "Industrial Yard",
  "Mixed-Use Plaza",
  "Waterfront / Park Edge",
  "High-Rise District",
];

function buildCityBlocks(seedOffset: number, basePeak: number): CityBlock[] {
  const offsets = [
    3.8, 2.6, 1.4, 0.3,
    4.4, 3.1, 2.2, 0.8,
    2.9, 4.7, 3.5, 1.9,
    1.2, 2.4, 3.9, 2.7,
  ];
  return offsets.map((delta, i) => {
    const shift = ((i * 7 + seedOffset * 3) % 5) * 0.25 - 0.5;
    const baseTempC = Number((basePeak + delta + shift).toFixed(1));
    const imperviousPct = Math.min(94, Math.max(46, Math.round(58 + delta * 7.5)));
    const canopyPct = Math.max(4, Math.min(34, Math.round(28 - delta * 4.8)));
    const vulnerablePop = Math.round(620 + delta * 340 + ((i + seedOffset) % 4) * 140);
    return {
      id: `B-${String(i + 1).padStart(2, "0")}`,
      zone: ZONE_TYPES[(i + seedOffset) % ZONE_TYPES.length],
      baseTempC,
      imperviousPct,
      canopyPct,
      vulnerablePop,
    };
  });
}

const CITIES: CityProfile[] = [
  {
    id: "karachi",
    name: "Karachi",
    country: "Pakistan",
    ambientPeakC: 41.5,
    climateNote: "Coastal humidity amplifies Urban Heat Island stress across dense concrete blocks.",
    blocks: buildCityBlocks(1, 41.5),
  },
  {
    id: "lahore",
    name: "Lahore",
    country: "Pakistan",
    ambientPeakC: 43.2,
    climateNote: "Intense pre-monsoon solar load with low inner-city vegetative canopy.",
    blocks: buildCityBlocks(2, 43.2),
  },
  {
    id: "phoenix",
    name: "Phoenix",
    country: "USA",
    ambientPeakC: 44.0,
    climateNote: "High-albedo asphalt corridors retain nighttime thermal load past midnight.",
    blocks: buildCityBlocks(3, 44.0),
  },
  {
    id: "madrid",
    name: "Madrid",
    country: "Spain",
    ambientPeakC: 39.4,
    climateNote: "Historic stone plazas and narrow canyons trap afternoon radiative heat.",
    blocks: buildCityBlocks(4, 39.4),
  },
  {
    id: "cairo",
    name: "Cairo",
    country: "Egypt",
    ambientPeakC: 42.1,
    climateNote: "High-density concrete rooftops create sharp thermal spikes across residential grids.",
    blocks: buildCityBlocks(5, 42.1),
  },
  {
    id: "athens",
    name: "Athens",
    country: "Greece",
    ambientPeakC: 40.2,
    climateNote: "Mediterranean heat domes elevate pediatric and elderly heat-stroke risk.",
    blocks: buildCityBlocks(6, 40.2),
  },
];

interface Intervention {
  id: string;
  label: string;
  coolingC: number;
  costUsdK: number;
  annualSavingsUsdK: number;
  erReductionPct: number;
}

const INTERVENTIONS: Intervention[] = [
  {
    id: "cool_roofs",
    label: "Reflective Cool Roofs (+0.45 Albedo)",
    coolingC: 1.9,
    costUsdK: 42,
    annualSavingsUsdK: 14.5,
    erReductionPct: 16,
  },
  {
    id: "urban_canopy",
    label: "Urban Tree Canopy Corridor (+25% Shade)",
    coolingC: 2.6,
    costUsdK: 68,
    annualSavingsUsdK: 16.2,
    erReductionPct: 24,
  },
  {
    id: "cool_pavement",
    label: "Permeable Cool Pavement Coating",
    coolingC: 1.4,
    costUsdK: 55,
    annualSavingsUsdK: 10.8,
    erReductionPct: 12,
  },
  {
    id: "shade_mist",
    label: "Transit & Clinic Shade Canopies",
    coolingC: 1.2,
    costUsdK: 34,
    annualSavingsUsdK: 13.0,
    erReductionPct: 18,
  },
];

function heatTileColor(tempC: number) {
  if (tempC >= 46) return "bg-[#991B1B] text-white border-[#7F1D1D]";
  if (tempC >= 44) return "bg-[#DC2626] text-white border-[#B91C1C]";
  if (tempC >= 42) return "bg-[#EA580C] text-white border-[#C2410C]";
  if (tempC >= 40) return "bg-[#F59E0B] text-[#09090B] border-[#D97706]";
  return "bg-[#10B981] text-white border-[#059669]";
}

export function CoolScopeDemo() {
  const [cityId, setCityId] = useState(CITIES[0].id);
  const [selectedBlockId, setSelectedBlockId] = useState("B-10");
  const [activeInterventions, setActiveInterventions] = useState<string[]>([
    "cool_roofs",
    "urban_canopy",
  ]);
  const [showJson, setShowJson] = useState(false);

  const city = CITIES.find((c) => c.id === cityId) ?? CITIES[0];
  const block = city.blocks.find((b) => b.id === selectedBlockId) ?? city.blocks[0];

  function toggleIntervention(id: string) {
    setActiveInterventions((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  const sim = useMemo(() => {
    const chosen = INTERVENTIONS.filter((item) => activeInterventions.includes(item.id));
    // Slight diminishing return when stacking 3-4 interventions
    const rawDrop = chosen.reduce((sum, item) => sum + item.coolingC, 0);
    const effectiveDrop = Number((rawDrop * (chosen.length >= 3 ? 0.88 : 1.0)).toFixed(1));
    const projectedTemp = Number((block.baseTempC - effectiveDrop).toFixed(1));

    const totalCostK = chosen.reduce((sum, item) => sum + item.costUsdK, 0);
    const annualSavingsK = Number(
      chosen.reduce((sum, item) => sum + item.annualSavingsUsdK, 0).toFixed(1)
    );
    const paybackYears =
      annualSavingsK > 0 ? Number((totalCostK / annualSavingsK).toFixed(1)) : 0;
    const erReductionPct = Math.min(
      62,
      chosen.reduce((sum, item) => sum + item.erReductionPct, 0)
    );
    const avoidedErVisits = Math.round((block.vulnerablePop / 1000) * (erReductionPct * 0.65));

    const riskTier =
      projectedTemp >= 45
        ? "CRITICAL"
        : projectedTemp >= 42.5
          ? "HIGH"
          : projectedTemp >= 40
            ? "MODERATE"
            : "RESILIENT";

    return {
      chosen,
      effectiveDrop,
      projectedTemp,
      totalCostK,
      annualSavingsK,
      paybackYears,
      erReductionPct,
      avoidedErVisits,
      riskTier,
    };
  }, [block, activeInterventions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-[#2563EB]">
            INTERACTIVE WORKSPACE · URBAN HEAT ISLAND DIAGNOSIS &amp; COOLING ROI SIMULATOR
          </p>
          <p className="text-xs text-[#52525B] mt-0.5">
            Select any of the 6 cities, click a grid block to inspect heat burden, and toggle cooling interventions for live ROI &amp; health impact.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowJson((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 font-mono text-xs text-[#09090B] hover:border-[#2563EB] transition-colors cursor-pointer"
          >
            {!showJson && <Lock className="h-3 w-3 text-[#71717A]" />}
            {showJson ? "View Map & ROI UI" : "Inspect JSON Sim (Read-Only)"}
          </button>
          {!showJson && (
            <button
              type="button"
              onClick={() => {
                setSelectedBlockId("B-10");
                setActiveInterventions(["cool_roofs", "urban_canopy"]);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-medium text-[#3F3F46] hover:border-[#09090B] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* 6-City Selector (visible in interactive map mode; locked in Read-Only JSON mode) */}
      {!showJson && (
        <div className="flex flex-wrap gap-2">
          {CITIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCityId(c.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                cityId === c.id
                  ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                  : "border-[#E4E4E7] bg-[#FAFAFA] text-[#3F3F46] hover:border-[#A1A1AA]"
              }`}
            >
              {c.name} <span className="font-mono text-[10px] opacity-75">({c.ambientPeakC}°C)</span>
            </button>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[#3F3F46]">
          <strong className="text-[#09090B]">
            {city.name}, {city.country} · Block {block.id}:
          </strong>{" "}
          {city.climateNote}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
          <Lock className="h-3 w-3" />
          {showJson ? "Read-Only JSON Snapshot" : "Read-Only Geospatial Grid"}
        </span>
      </div>

      {showJson ? (
        <div
          className="overflow-hidden rounded-xl border border-[#27272A] bg-[#09090B]"
          aria-readonly="true"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] px-4 py-2.5 text-[11px] font-mono text-[#A1A1AA]">
            <span>coolscope_block_simulation.json</span>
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
                city: `${city.name}, ${city.country}`,
                block_id: block.id,
                land_use_zone: block.zone,
                baseline_surface_temp_c: block.baseTempC,
                projected_surface_temp_c: sim.projectedTemp,
                cooling_delta_c: -sim.effectiveDrop,
                active_interventions: sim.chosen.map((i) => i.label),
                capex_usd: sim.totalCostK * 1000,
                annual_energy_savings_usd: Math.round(sim.annualSavingsK * 1000),
                payback_roi_years: sim.paybackYears,
                estimated_summer_er_visits_avoided: sim.avoidedErVisits,
                post_intervention_risk: sim.riskTier,
              },
              null,
              2
            )}
          </pre>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Interactive 4x4 City Grid Block Heatmap */}
          <div className="lg:col-span-6 rounded-xl border border-[#E4E4E7] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#09090B]">
                Click Any City Block ({city.name} 4×4 Urban Grid)
              </span>
              <span className="font-mono text-[10px] text-[#71717A]">Surface LST (°C)</span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {city.blocks.map((b) => {
                const isSelected = b.id === block.id;
                const displayTemp = isSelected ? sim.projectedTemp : b.baseTempC;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBlockId(b.id)}
                    className={`rounded-lg border p-2.5 text-left transition-all cursor-pointer ${heatTileColor(
                      displayTemp
                    )} ${
                      isSelected
                        ? "ring-2 ring-[#09090B] ring-offset-2 scale-[1.02]"
                        : "opacity-90 hover:opacity-100"
                    }`}
                  >
                    <p className="font-mono text-[10px] font-semibold opacity-90">{b.id}</p>
                    <p className="font-mono text-sm font-bold tabular-nums mt-0.5">
                      {displayTemp}°C
                    </p>
                    <p className="text-[9px] truncate opacity-85 mt-0.5">{b.zone.split(" ")[0]}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[10px] font-mono text-[#52525B]">
              <span>Selected: {block.id} ({block.zone})</span>
              <span>Impervious {block.imperviousPct}% · Canopy {block.canopyPct}%</span>
            </div>
          </div>

          {/* Right Panel: Interventions + Instant Cost, ROI & Health Impact */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#09090B]">
                  Cooling Interventions for {block.id}
                </span>
                <span className="font-mono text-[11px] text-[#2563EB]">
                  {activeInterventions.length}/4 Active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INTERVENTIONS.map((item) => {
                  const active = activeInterventions.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleIntervention(item.id)}
                      className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? "border-[#2563EB] bg-[#EFF6FF]"
                          : "border-[#E4E4E7] bg-white hover:border-[#A1A1AA]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-semibold leading-snug ${
                            active ? "text-[#1D4ED8]" : "text-[#09090B]"
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      <p className="mt-1 font-mono text-[10px] text-[#52525B] tabular-nums">
                        -{item.coolingC}°C · ${item.costUsdK}k · -{item.erReductionPct}% ER risk
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Instant Metrics Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#E4E4E7] bg-white p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                  <ThermometerSun className="h-3.5 w-3.5 text-[#EA580C]" />
                  <span>Surface Temp Drop</span>
                </div>
                <p className="font-mono text-lg font-bold text-[#09090B] tabular-nums">
                  {block.baseTempC}°C →{" "}
                  <span className="text-[#059669]">{sim.projectedTemp}°C</span>
                </p>
                <p className="font-mono text-[11px] text-[#059669] tabular-nums">
                  -{sim.effectiveDrop}°C peak cooling · {sim.riskTier}
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E4E7] bg-white p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                  <DollarSign className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>CapEx &amp; Energy ROI</span>
                </div>
                <p className="font-mono text-lg font-bold text-[#09090B] tabular-nums">
                  ${sim.totalCostK}k
                </p>
                <p className="font-mono text-[11px] text-[#52525B] tabular-nums">
                  {sim.paybackYears > 0
                    ? `${sim.paybackYears} yr payback ($${sim.annualSavingsK}k/yr)`
                    : "Select an intervention"}
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E4E7] bg-white p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                  <HeartPulse className="h-3.5 w-3.5 text-[#DC2626]" />
                  <span>Health Impact</span>
                </div>
                <p className="font-mono text-lg font-bold text-[#09090B] tabular-nums">
                  -{sim.erReductionPct}% ER Risk
                </p>
                <p className="font-mono text-[11px] text-[#52525B] tabular-nums">
                  ~{sim.avoidedErVisits} heat ER visits avoided/summer
                </p>
              </div>

              <div className="rounded-xl border border-[#E4E4E7] bg-white p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] text-[#71717A]">
                  <Trees className="h-3.5 w-3.5 text-[#059669]" />
                  <span>Residents Protected</span>
                </div>
                <p className="font-mono text-lg font-bold text-[#09090B] tabular-nums">
                  {block.vulnerablePop.toLocaleString()}
                </p>
                <p className="font-mono text-[11px] text-[#52525B]">
                  {block.zone} vulnerable pop.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface CoolScopeModalProps {
  open: boolean;
  repoUrl: string;
  demoUrl?: string;
  onClose: () => void;
}

export function CoolScopeModal({ open, repoUrl, demoUrl, onClose }: CoolScopeModalProps) {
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
      aria-labelledby="coolscope-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white border border-[#E4E4E7] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#E4E4E7] px-6 py-4">
          <div className="min-w-0">
            <p className="text-xs text-[#71717A] truncate">
              GH-02 · Geospatial Simulation &amp; Climate AI · GitHub Repository
            </p>
            <h2
              id="coolscope-modal-title"
              className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#09090B] truncate"
            >
              CoolScope — Urban Heat Intelligence
            </h2>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {demoUrl && (
              <a
                href={demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Lovable App</span>
                <ArrowUpRight className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#71717A]" />
              </a>
            )}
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
              aria-label="Close CoolScope workspace"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#52525B] hover:bg-[#F4F4F5] hover:text-[#09090B] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-6 sm:px-8 sm:py-8">
          <CoolScopeDemo />
        </div>
      </div>
    </div>
  );
}
