export interface HiddenOwnerProject {
  id: string;
  number: string;
  title: string;
  domainSlug: string;
  category:
    | "Arabic NLP & LLMs"
    | "FinTech & Tabular ML"
    | "Enterprise Agents & RAG"
    | "Vision & Time-Series";
  isOwnerOnly: true;
  tagline: string;
  whyHiringTeamsCare: string;
  targetCompanies: string[];
  modelStack: string[];
  servingInfra: string;
  datasets: string[];
  benchmarks: Array<{ label: string; value: string; context: string }>;
  resumeBullets: string[];
  architectureSteps: string[];
  twoWeekPlan: { week1: string; week2: string };
  imagePath: string | null;
  imageAlt: string;
  diagramType:
    | "photo"
    | "rag-hybrid"
    | "asr-diarization"
    | "llm-eval"
    | "clinical-ner"
    | "rfp-agent"
    | "causal-pricing";
  demoPromptLabel: string;
  demoPresets: Array<{ label: string; text: string }>;
}

export const HIDDEN_OWNER_PROJECTS: HiddenOwnerProject[] = [
  {
    id: "aramco-predictive",
    number: "09",
    title: "Industrial Telemetry & RUL Predictive AI",
    domainSlug: "desert-rul.ml",
    category: "Vision & Time-Series",
    isOwnerOnly: true,
    tagline:
      "Multivariate time-series forecasting platform predicting turbine & compressor Remaining Useful Life under 50°C desert ambient loads.",
    whyHiringTeamsCare:
      "Energy and industrial leaders (Aramco Digital, SABIC, Ma'aden, SEC) invest heavily in industrial AI. Building a conformal-interval RUL forecaster with realistic physics-aware sensor drift proves you can engineer beyond wrapper chatbots.",
    targetCompanies: ["Aramco Digital", "SABIC Digital", "Ma'aden", "NEOM ENOWA"],
    modelStack: ["Temporal Fusion Transformer", "PatchTST", "Weibull Survival", "Conformal Intervals"],
    servingInfra: "Triton Inference Server + TimescaleDB + MLflow registry",
    datasets: ["NASA C-MAPSS Turbofan", "PHM Society Bearing Telemetry", "Synthetic Desert Thermal Shift"],
    benchmarks: [
      { label: "RUL RMSE", value: "11.4 cyc", context: "FD004 multi-fault operating regime" },
      { label: "90% Interval Coverage", value: "91.2%", context: "Calibrated via split conformal prediction" },
      { label: "Early Warning Lead", value: "72 hrs", context: "Median advance notice before trip" },
    ],
    resumeBullets: [
      "Developed a multivariate predictive maintenance web platform using Temporal Fusion Transformers and PatchTST, achieving 11.4-cycle RMSE on multi-regime C-MAPSS degradation benchmarks.",
      "Integrated split conformal prediction intervals (91.2% empirical coverage at 90% nominal level) to quantify sensor uncertainty under extreme desert ambient temperature drift.",
      "Built an interactive fleet health simulator exposing variable importance weights, Weibull survival curves, and automated maintenance work-order briefs.",
    ],
    architectureSteps: [
      "SCADA 1Hz Sensor Stream & Denoising",
      "Lag, FFT Vibration & Thermal Features",
      "TFT / PatchTST + Conformal RUL Head",
      "Maintenance Dispatch & Survival UI",
    ],
    twoWeekPlan: {
      week1: "Train TFT and LightGBM baselines on C-MAPSS FD001–FD004, calibrate conformal intervals, log experiments in MLflow.",
      week2: "Build interactive equipment telemetry simulator with live survival curve and diagnostic dispatch summaries.",
    },
    imagePath: "/src/assets/images/showcase_energy_telemetry_1797162427272.jpg",
    imageAlt: "Desert solar thermal array and industrial energy plant representing predictive maintenance telemetry",
    diagramType: "photo",
    demoPromptLabel: "Submit turbine or compressor sensor readings for RUL diagnostics",
    demoPresets: [
      {
        label: "Gas Compressor Bearing Thermal Drift",
        text: "Unit GT-09 (Yanbu Corridor): Ambient temp 48.5°C, bearing housing temp jumped +14.2°C over 6 hours to 112°C, high-frequency vibration RMS rose from 2.1 mm/s to 6.8 mm/s at 4.2 kHz harmonic, lube oil differential pressure +1.9 bar.",
      },
      {
        label: "Solar Inverter Harmonic Anomaly",
        text: "Inverter Bank B-14 (Sakaka Array): DC bus ripple voltage oscillating ±8.4%, IGBT junction temp 94°C during peak noon irradiance, cooling fan RPM oscillating 15% below setpoint for 4 consecutive cycles.",
      },
    ],
  },
  {
    id: "vision2030-satellite",
    number: "10",
    title: "Urban Satellite & Change-Detection AI",
    domainSlug: "earth-cv.ai",
    category: "Vision & Time-Series",
    isOwnerOnly: true,
    tagline:
      "Multi-temporal satellite segmentation and change-detection portal tracking megaproject construction and urban green corridors.",
    whyHiringTeamsCare:
      "Large-scale urban development teams (NEOM, ROSHN, Diriyah, Qiddiya, Red Sea Global) require geospatial computer vision engineers who understand multi-temporal Sentinel/aerial tiles, change masks, and TensorRT deployment.",
    targetCompanies: ["NEOM", "ROSHN", "Diriyah Company", "Qiddiya"],
    modelStack: ["SegFormer-B4", "Siamese U-Net", "SAM-2 Fine-Tune", "TensorRT FP16"],
    servingInfra: "GeoTIFF tile server + PostGIS spatial queries + Canvas overlay",
    datasets: ["Sentinel-2 Arid Urban Multi-Temporal", "LEVIR-CD Building Change", "SpaceNet Urban Footprints"],
    benchmarks: [
      { label: "Change Mask mIoU", value: "84.7%", context: "LEVIR-CD + arid-terrain augmentation" },
      { label: "Green Canopy F1", value: "91.1%", context: "NDVI + RGB fusion segmentation" },
      { label: "Tile Throughput", value: "62 fps", context: "512x512 TensorRT FP16 inference" },
    ],
    resumeBullets: [
      "Built a geospatial change-detection web portal pairing Siamese U-Net and SegFormer-B4 to quantify building footprints, earthworks, and urban vegetation expansion across Sentinel-2 tiles.",
      "Engineered arid-terrain spectral augmentation (NDVI + SWIR fusion) boosting change-detection mIoU to 84.7% and reducing desert dust false alarms by 41%.",
      "Accelerated 512x512 tile inference to 62 FPS via TensorRT FP16 quantization with PostGIS GeoJSON export for urban planning dashboards.",
    ],
    architectureSteps: [
      "Sentinel-2 T1/T2 Atmospheric Alignment",
      "RGB + NDVI Spectral Stacking",
      "Siamese U-Net Change Mask & SegFormer",
      "PostGIS Area Diff & Executive Report",
    ],
    twoWeekPlan: {
      week1: "Download open Sentinel-2 multi-year arid urban tiles, train Siamese U-Net on LEVIR-CD, compute NDVI canopy metrics.",
      week2: "Build interactive before/after site analyzer and automated construction milestone reporter.",
    },
    imagePath: "/src/assets/images/showcase_urban_vision_1797162426262.jpg",
    imageAlt: "Orthographic aerial photograph of geometric limestone architecture and green corridors for geospatial CV",
    diagramType: "photo",
    demoPromptLabel: "Describe a multi-temporal satellite observation or urban development sector",
    demoPresets: [
      {
        label: "Metropolitan North Corridor Q1 vs Q4",
        text: "Sector NR-12 (4.8 km² near King Salman Park): Impervious concrete footprint increased +22.4% YoY, graded earthworks dropped from 38% to 11%, mean NDVI along central boulevard corridor rose from 0.12 to 0.34.",
      },
      {
        label: "Coastal Solar & Desalination Zone",
        text: "Red Sea Utility Parcel W-04: Photovoltaic array rows expanded by 14.6 hectares in 90 days; coastal turbidity index stable within 2.1% baseline; 3 new substation pads detected with 0.94 confidence.",
      },
    ],
  },
  {
    id: "clinical-arabic-ner",
    number: "11",
    title: "Bilingual Clinical Triage & Arabic Medical NER",
    domainSlug: "shifa-clinical-nlp.ai",
    category: "Arabic NLP & LLMs",
    isOwnerOnly: true,
    tagline:
      "PDPL-compliant medical note de-identification, ICD-10 entity extraction, and patient-friendly Arabic/English discharge translation.",
    whyHiringTeamsCare:
      "Digital health AI platforms (Lean Business Services / Sehhaty, KFSH&RC, Nupco) operate in a strictly bilingual clinical environment where physicians dictate in English/Arabic shorthand and patients require clear Arabic discharge instructions.",
    targetCompanies: ["Lean Business Services", "KFSH&RC AI Lab", "Nupco", "Altibbi"],
    modelStack: ["BioClinicalBERT", "AraMed-BERT", "Presidio PII Redactor", "Constrained JSON Decoding"],
    servingInfra: "Zero-retention FastAPI microservice + audit-logged redaction gate",
    datasets: ["MIMIC-IV De-identified Notes", "Arabic Medical Q&A Corpus", "ICD-10-AM Mapping Tables"],
    benchmarks: [
      { label: "PHI Redaction Recall", value: "99.3%", context: "National ID, MRN & phone rules" },
      { label: "Medication/Dose NER F1", value: "93.1%", context: "Cross-lingual clinical shorthand" },
      { label: "ICD-10 Top-3 Accuracy", value: "88.6%", context: "Validated across 120 common codes" },
    ],
    resumeBullets: [
      "Engineered Shifa-NLP, a PDPL-compliant bilingual clinical triage web app combining custom National ID/PHI redaction (99.3% recall) with BioClinicalBERT medication and symptom extraction.",
      "Achieved 93.1% NER F1 on mixed English-Arabic physician notes and 88.6% Top-3 ICD-10 candidate mapping via constrained structured decoding.",
      "Generated clinician-reviewed Arabic patient discharge summaries with readability checks and confidence-gated human-in-the-loop escalation.",
    ],
    architectureSteps: [
      "PDPL National ID / MRN Redaction Gate",
      "BioClinical + AraMed Entity Extraction",
      "ICD-10 Code Mapping & Contradiction Check",
      "Plain-Language Arabic/English Summary",
    ],
    twoWeekPlan: {
      week1: "Build hybrid regex + NER PHI redactor (National ID/MRN/Phone), fine-tune medical entity & ICD-10 mapper.",
      week2: "Build split clinician-note vs. redacted-extraction & Arabic patient summary interface.",
    },
    imagePath: null,
    imageAlt: "Clinical PHI redaction and bilingual medical NER architecture schematic",
    diagramType: "clinical-ner",
    demoPromptLabel: "Paste a synthetic bilingual clinical note to test PHI redaction & NER",
    demoPresets: [
      {
        label: "ER Cardiology Discharge Note",
        text: "Patient Mohammed Al-Qahtani (ID: 1084920114, Mobile: 0554129801) presented to Central ER with exertional chest tightness and BP 168/98. Troponin negative x2. Started Amlodipine 5mg OD and Aspirin 81mg OD; follow up cardiology clinic in 7 days.",
      },
      {
        label: "Bilingual Endocrinology Follow-Up",
        text: "المريضة سارة العتيبي (MRN-44910) تعاني من ارتفاع سكر صائم 215 mg/dL و HbA1c 8.6%. Adjusted Metformin to 1000mg BID and initiated Empagliflozin 10mg daily. Advised Ramadan fasting dose schedule review.",
      },
    ],
  },
  {
    id: "dynamic-pricing-causal",
    number: "12",
    title: "Causal Dynamic Pricing & Demand Engine",
    domainSlug: "season-pricing.ml",
    category: "FinTech & Tabular ML",
    isOwnerOnly: true,
    tagline:
      "Two-Tower recommender and Double Machine Learning elasticity engine calibrated for Ramadan, festival seasons, and weekend peaks.",
    whyHiringTeamsCare:
      "Consumer platforms (Jahez, HungerStation, Noon, Almosafer, Salla) live on unit economics during extreme calendar shifts like Ramadan and peak festival seasons. Causal ML + Two-Tower retrieval sets you apart from standard Kaggle regressions.",
    targetCompanies: ["Jahez", "Noon", "HungerStation", "Almosafer"],
    modelStack: ["PyTorch Two-Tower", "Double ML (EconML)", "LightGBM + Prophet", "Redis Vector Search"],
    servingInfra: "FAISS/Redis ANN retrieval + FastAPI pricing simulator + A/B power calc",
    datasets: ["Regional Retail Calendar Shocks", "Instacart/M5 Demand Adapted", "Synthetic Price Elasticity Logs"],
    benchmarks: [
      { label: "Gross Margin Lift", value: "+6.8%", context: "Offline counterfactual policy eval" },
      { label: "Ramadan Peak WAPE", value: "8.9%", context: "Vs 16.4% naive seasonal ARIMA" },
      { label: "Retrieval Latency", value: "14 ms", context: "Top-50 candidates over 250K SKUs" },
    ],
    resumeBullets: [
      "Built a Causal Dynamic Pricing and Two-Tower Retrieval web platform using EconML Double Machine Learning to estimate SKU-level price elasticity across Ramadan and peak festival demand surges.",
      "Reduced peak-holiday forecast WAPE from 16.4% to 8.9% by encoding Hijri calendar transitions, evening delivery demand shifts, and promotional cannibalization features in LightGBM.",
      "Evaluated pricing policies via Doubly Robust off-policy estimation, projecting +6.8% gross margin lift while serving Top-50 candidate recommendations in 14 ms via FAISS.",
    ],
    architectureSteps: [
      "Hijri & Peak Season Feature Store",
      "Double ML Causal Elasticity Estimator",
      "Two-Tower User/SKU Vector Retrieval",
      "Counterfactual Margin & Pricing Simulator",
    ],
    twoWeekPlan: {
      week1: "Train Hijri-aware demand forecaster and EconML causal elasticity model on synthetic e-commerce logs.",
      week2: "Build interactive elasticity simulator showing live price-demand curves and counterfactual revenue impact.",
    },
    imagePath: null,
    imageAlt: "Causal Double ML pricing elasticity and two-tower retrieval schematic",
    diagramType: "causal-pricing",
    demoPromptLabel: "Describe a retail, quick-commerce, or hospitality pricing scenario",
    demoPresets: [
      {
        label: "Ramadan Pre-Iftar Quick-Commerce Surge",
        text: "North Metro zone, 17:15 AST during Ramadan week 2: Order inflow +240% vs baseline, courier utilization at 94%, average basket 118 SAR, competitor delivery fee increased by 6 SAR. Current promo discount is 15%.",
      },
      {
        label: "Peak Season Weekend Hospitality Pricing",
        text: "4-star boutique hotel 2.2 km from Boulevard World: Occupancy at 82% 5 days before major concert weekend, ADR currently 920 SAR, cancellation velocity low, direct search impressions up 3.1x WoW.",
      },
    ],
  },
];

export interface TargetEmployer {
  name: string;
  sector: string;
  district: string;
  coreFocus: string;
  recommendedProjectIds: string[];
  hiringSignal: string;
}

export const TARGET_EMPLOYERS: TargetEmployer[] = [
  {
    name: "HUMAIN",
    sector: "Sovereign AI & Foundation Models",
    district: "Financial District Hub",
    coreFocus: "Arabic-first LLMs, inference optimization, alignment & evaluation",
    recommendedProjectIds: ["sovereign-llm-eval", "najdi-nlp", "sama-zatca-rag"],
    hiringSignal: "LLM red-teaming & calibration, QLoRA Arabic benchmarks, hybrid RAG grounding",
  },
  {
    name: "SDAIA / ALLaM",
    sector: "National Data & AI Authority",
    district: "Digital City",
    coreFocus: "Sovereign Arabic LLMs, PDPL governance, enterprise GovTech NLP",
    recommendedProjectIds: ["sovereign-llm-eval", "najdi-nlp", "sama-zatca-rag"],
    hiringSignal: "Bilingual safety guardrails, dialectal Arabic mastery, PDPL compliance",
  },
  {
    name: "Mozn (FOCAL)",
    sector: "Enterprise AI & FinTech Risk",
    district: "Enterprise Tech Corridor",
    coreFocus: "AML/fraud detection, Arabic NLP, SAMA regulatory AI",
    recommendedProjectIds: ["fintech-fraud-graph", "najdi-nlp", "sama-zatca-rag"],
    hiringSignal: "GraphSAGE + SHAP explainability, sub-50ms inference, Arabic NLP",
  },
  {
    name: "Tamara & Lean Technologies",
    sector: "High-Growth FinTech",
    district: "FinTech Hub",
    coreFocus: "Credit underwriting, BNPL fraud, Open Banking compliance",
    recommendedProjectIds: ["fintech-fraud-graph", "sama-zatca-rag", "najdi-nlp"],
    hiringSignal: "Calibrated PR-AUC on imbalanced risk data, SAMA Open Banking fluency",
  },
  {
    name: "Elm & Takamol Holding",
    sector: "Digital GovTech & Platforms",
    district: "GovTech Campus",
    coreFocus: "National platforms, Etimad procurement AI, Arabic document NLP",
    recommendedProjectIds: ["etimad-rfp-agent", "sama-zatca-rag", "najdi-nlp"],
    hiringSignal: "LangGraph stateful workflows, deterministic guardrails, Arabic document parsing",
  },
  {
    name: "stc AI & solutions by stc",
    sector: "Telecom & Enterprise Cloud AI",
    district: "Telecom HQ Campus",
    coreFocus: "Voice AI contact-center analytics, enterprise agents, bilingual NLP services",
    recommendedProjectIds: ["arabic-call-center", "etimad-rfp-agent", "sovereign-llm-eval"],
    hiringSignal: "Faster-Whisper ASR + diarization, containerized FastAPI/Docker serving, multi-agent orchestration",
  },
];

