import "dotenv/config";
import crypto from "crypto";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { HIDDEN_OWNER_PROJECTS, TARGET_EMPLOYERS } from "./server/hiddenProjects.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));

const PUBLIC_PROJECT_IDS = new Set([
  "najdi-nlp",
  "sama-zatca-rag",
  "fintech-fraud-graph",
  "etimad-rfp-agent",
  "sovereign-llm-eval",
  "arabic-call-center",
]);

const activeOwnerTokens = new Map<string, number>();
const OWNER_TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function verifyOwnerPasscode(candidate: string): boolean {
  const configured = process.env.OWNER_ACCESS_CODE?.trim();
  if (!configured) return false;
  return crypto.timingSafeEqual(sha256Buffer(candidate), sha256Buffer(configured));
}

function isValidOwnerToken(token: string | undefined): boolean {
  if (!token) return false;
  const expiresAt = activeOwnerTokens.get(token);
  if (!expiresAt) return false;
  if (Date.now() > expiresAt) {
    activeOwnerTokens.delete(token);
    return false;
  }
  return true;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("MISSING_API_KEY");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const PROJECT_SYSTEM_PROMPTS: Record<string, string> = {
  "najdi-nlp":
    "You are an Arabic-English Dialectal NLP evaluation engine built for enterprise AI teams (SDAIA ALLaM / HUMAIN). Analyze the user's Arabic, Najdi, Khaleeji, Arabizi, or English code-switched text. Identify the exact dialect/code-switch mix, normalize it into crisp Modern Standard Arabic (MSA) and English, extract named entities (locations, organizations, products, temporal expressions), and give 3 concrete NLP engineering observations (tokenization fertility, diacritization ambiguity, LoRA fine-tuning signals).",
  "sama-zatca-rag":
    "You are a SAMA, ZATCA Phase 2 e-invoicing, and Saudi PDPL regulatory RAG engine. Evaluate the user's compliance query, cite the relevant regulatory framework clauses (e.g., SAMA Open Banking Framework, ZATCA Fatoora Phase 2 XML/UUID rules, NCA ECC, or SDAIA PDPL articles), extract key compliance obligations as entities, provide a grounded English + Arabic summary, and list 3 hybrid retrieval/reranking engineering notes.",
  "fintech-fraud-graph":
    "You are a FinTech AML & Mada/SARIE fraud graph inference engine (GraphSAGE + LightGBM + SHAP). Evaluate the submitted transaction or entity scenario, assign a risk tier (Low / Elevated / High / Critical), extract key risk drivers as structured entities (velocity spike, shared device fingerprint, mule hop count, merchant category anomaly), provide an investigator action brief, and give 3 ML serving / SHAP explainability notes.",
  "arabic-call-center":
    "You are a telecom & banking Arabic speech-to-insight NLP pipeline (Whisper-large-v3 + speaker diarization + escalation classifier). Analyze the submitted bilingual customer call transcript, classify primary intent & escalation risk, extract customer entities (account issue, SLA breach, product, sentiment cue), write a crisp CRM handover summary in English and Arabic, and list 3 ASR/NLP engineering notes.",
  "aramco-predictive":
    "You are an industrial predictive maintenance & Remaining Useful Life (RUL) engine (Temporal Fusion Transformer + Weibull survival model) operating in high-heat desert plant conditions. Evaluate the submitted sensor telemetry or equipment log, classify health state, extract anomalous telemetry signals as entities, provide a maintenance dispatch recommendation, and list 3 time-series modeling notes.",
  "sovereign-llm-eval":
    "You are an automated Sovereign LLM Red-Teaming & Alignment Evaluator for enterprise AI deployments. Evaluate the submitted user prompt or model response across cultural nuance, hallucination resistance, prompt-injection safety, and groundedness. Assign a verdict, extract specific vulnerability or quality signals as entities, provide a hardened mitigation response, and give 3 LLMOps evaluation harness notes.",
  "vision2030-satellite":
    "You are a geospatial computer vision & multi-temporal change-detection analyzer (SegFormer + Siamese U-Net). Given an urban development or megaproject site description, classify dominant land-use transition, extract spatial indicators (grading area, structural steel density, solar footprint, green corridor ratio) as entities, write an executive milestone brief, and give 3 geospatial CV engineering notes.",
  "clinical-arabic-ner":
    "You are a PDPL-compliant Bilingual Clinical Triage & Medical NER engine (BioClinicalBERT + AraMed-BERT). Analyze the submitted clinical note, redact any PII/PHI identifiers in the normalized output, extract medical entities (Symptoms, Medications, Dosages, Candidate ICD-10 Codes), produce a clear patient-friendly English + Arabic discharge summary, and give 3 healthcare NLP engineering notes.",
  "etimad-rfp-agent":
    "You are a Multi-Agent Enterprise & Etimad RFP Compliance Copilot (LangGraph + structured tool verification). Deconstruct the submitted RFP clause or scope excerpt, classify bid readiness/complexity, extract mandatory requirements & compliance gates as entities, draft a concise technical compliance response, and list 3 agentic orchestration & guardrail notes.",
  "dynamic-pricing-causal":
    "You are an E-Commerce & Hospitality Causal Dynamic Pricing Engine (Double Machine Learning + Two-Tower Recommender) calibrated for Ramadan, peak festival seasons, and weekend demand spikes. Evaluate the submitted pricing/demand scenario, classify optimal pricing posture, extract causal drivers (price elasticity, stock velocity, seasonal multiplier, competitor spread) as entities, output an executive pricing recommendation, and list 3 causal ML engineering notes.",
};

function formatApiError(error: unknown): { status: number; message: string } {
  if (error instanceof Error && error.message === "MISSING_API_KEY") {
    return {
      status: 503,
      message:
        "Gemini API key is not configured. Open Settings > Secrets to attach a GEMINI_API_KEY for live model inference.",
    };
  }
  const errObj = error as { status?: number; message?: string };
  const status = typeof errObj?.status === "number" ? errObj.status : 500;
  const rawMessage = errObj?.message || "Unexpected inference error";

  if (rawMessage.toLowerCase().includes("reported as leaked")) {
    return {
      status: 403,
      message:
        "Your attached Gemini API key was flagged as leaked by Google and disabled. Please generate a new API key and update GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (
    status === 403 ||
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED")
  ) {
    return {
      status: 403,
      message:
        "The configured Gemini API key was rejected. Please select a valid key in Settings > Secrets.",
    };
  }
  if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message:
        "Rate limit reached on the Gemini API. Wait a moment and retry, or check your quota in Settings > Secrets.",
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

app.post("/api/owner/unlock", (req, res) => {
  const { passcode } = req.body as { passcode?: string };

  if (!process.env.OWNER_ACCESS_CODE?.trim()) {
    res.status(503).json({
      error:
        "Owner access code is not configured yet. Add OWNER_ACCESS_CODE in Settings > Secrets to unlock your 6 private draft projects.",
    });
    return;
  }

  if (!passcode || typeof passcode !== "string" || !verifyOwnerPasscode(passcode.trim())) {
    res.status(401).json({ error: "Incorrect owner passcode." });
    return;
  }

  const token = crypto.randomBytes(24).toString("hex");
  activeOwnerTokens.set(token, Date.now() + OWNER_TOKEN_TTL_MS);

  res.json({
    ownerToken: token,
    hiddenProjects: HIDDEN_OWNER_PROJECTS,
    targetEmployers: TARGET_EMPLOYERS,
  });
});

app.post("/api/owner/lock", (req, res) => {
  const token = req.header("x-owner-token");
  if (token) {
    activeOwnerTokens.delete(token);
  }
  res.json({ ok: true });
});

app.post("/api/demo/analyze", async (req, res) => {
  const { projectId, input } = req.body as { projectId?: string; input?: string };

  if (!projectId || typeof projectId !== "string" || !PROJECT_SYSTEM_PROMPTS[projectId]) {
    res.status(400).json({ error: "Invalid or unsupported projectId." });
    return;
  }

  // Gate hidden owner-only projects strictly behind verified owner session token
  if (!PUBLIC_PROJECT_IDS.has(projectId)) {
    const ownerToken = req.header("x-owner-token");
    if (!isValidOwnerToken(ownerToken)) {
      res.status(403).json({ error: "This project is private (owner only)." });
      return;
    }
  }

  if (!input || typeof input !== "string" || input.trim().length < 5 || input.length > 4000) {
    res.status(400).json({ error: "Please provide between 5 and 4,000 characters of input text." });
    return;
  }

  const startedAt = Date.now();
  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Analyze the following domain input and return structured JSON strictly matching the schema:\n\n${input.trim()}`,
      config: {
        systemInstruction: PROJECT_SYSTEM_PROMPTS[projectId],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            primaryLabel: {
              type: Type.STRING,
              description: "Concise classification verdict, dialect label, risk tier, or posture (2-5 words).",
            },
            confidence: {
              type: Type.NUMBER,
              description: "Calibrated confidence percentage between 55 and 99.",
            },
            summary: {
              type: Type.STRING,
              description: "2-3 sentence crisp technical summary of the model output.",
            },
            normalizedOrTranslated: {
              type: Type.STRING,
              description: "MSA normalization, bilingual Arabic/English synthesis, redacted text, or executive recommendation.",
            },
            detectedEntities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  type: { type: Type.STRING },
                  note: { type: Type.STRING },
                },
                required: ["text", "type", "note"],
              },
              description: "3 to 5 extracted entities, clauses, signals, or drivers.",
            },
            engineeringNotes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 concise ML/NLP engineering takeaways referencing model architecture or evaluation.",
            },
          },
          required: [
            "primaryLabel",
            "confidence",
            "summary",
            "normalizedOrTranslated",
            "detectedEntities",
            "engineeringNotes",
          ],
        },
      },
    });

    const latencyMs = Date.now() - startedAt;
    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json({
      ...parsed,
      latencyMs,
      modelUsed: "gemini-4-hydrogen",
    });
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post("/api/resume/tailor", async (req, res) => {
  const { selectedTitles, targetCompany, seniority } = req.body as {
    selectedTitles?: string[];
    targetCompany?: string;
    seniority?: string;
  };

  if (!Array.isArray(selectedTitles) || selectedTitles.length === 0 || selectedTitles.length > 10) {
    res.status(400).json({ error: "Select between 1 and 10 portfolio projects first." });
    return;
  }

  const safeCompany = typeof targetCompany === "string" && targetCompany.trim() ? targetCompany.trim().slice(0, 80) : "Top Enterprise AI Companies (HUMAIN / SDAIA / Aramco Digital)";
  const safeSeniority = typeof seniority === "string" && seniority.trim() ? seniority.trim().slice(0, 40) : "Mid-to-Senior AI/ML Engineer";

  try {
    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Candidate: Uzma Akthar (Full Stack RAG & Agentic AI/ML Engineer — Remote & Onsite Roles)
Verified Background:
- Core Stack: LangGraph & CrewAI multi-agent systems, Bilingual RAG (FAISS, BM25, RRF), Faster-Whisper Voice AI & Diarization, LLM Evaluation & Red-Teaming, LightGBM + NetworkX Fraud Graphs, FastAPI, Docker, REST APIs, Python, TypeScript, React
- Education: PGD (Post Graduate Diploma), Data Science & Artificial Intelligence — NED University of Engineering and Technology (Apr 2026 – Jun 2027); Bachelor's Degree, Computer Science — Karachi University (Jan 2005 – Jan 2008)
- Hackathons & Competitions: 8 LabLab.ai AI Hackathons (Internet of Agents @ Solana Skyline, Llama 3, IBM watsonx, DeepSeek, Custom GPT, MindsDB, AI Genesis, Falcon), CrewAI Multiagent Course, MIT Coding Contest 2025, Advent of Code 2025, Advent of Code 2024, UC Berkeley CALIGO, CS50x Puzzle Day 2025, LeetCode 250+
Candidate Target Level: ${safeSeniority}
Target Employer: ${safeCompany}
Selected Flagship Portfolio Websites:
${selectedTitles.map((t, i) => `${i + 1}. ${t}`).join("\n")}

Generate a tailored ATS resume headline, 3-sentence executive summary for Uzma Akthar, 4 high-impact quantified resume bullets combining her real Agentic AI/FastAPI/Docker experience with these selected portfolio websites, and 3 technical interview talking points.`,
      config: {
        systemInstruction:
          "You are a Staff AI/ML Engineering Hiring Manager. Write crisp, concrete, non-fluffy, ATS-optimized resume content tailored specifically to enterprise AI engineering roles (Arabic/English NLP, SAMA/PDPL compliance, production LLM serving, agentic workflows, latency/F1 benchmarks).",
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: {
              type: Type.STRING,
              description: "One-line resume headline for the candidate.",
            },
            executiveSummary: {
              type: Type.STRING,
              description: "3-sentence ATS-friendly professional summary tailored to the target employer.",
            },
            quantifiedBullets: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "4 quantified STAR-format resume bullets referencing concrete ML/NLP architectures.",
            },
            interviewTalkingPoints: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 high-signal technical talking points for onsite/system design rounds.",
            },
          },
          required: ["headline", "executiveSummary", "quantifiedBullets", "interviewTalkingPoints"],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    res.json(parsed);
  } catch (err) {
    const { status, message } = formatApiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
