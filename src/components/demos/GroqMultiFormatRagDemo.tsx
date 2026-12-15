import { useMemo, useRef, useState } from "react";
import {
  Upload,
  Database,
  FileSpreadsheet,
  FileText,
  Trash2,
  Eye,
  EyeOff,
  Thermometer,
  GitCompare,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Send,
  Layers,
  Github,
  ArrowUpRight,
} from "lucide-react";
import {
  SAMPLE_BUNDLES,
  buildKnowledgeBase,
  evaluateQuestion,
  parseUploadedFile,
  type IngestedDocument,
  type KnowledgeBaseIndex,
  type TemperaturePreset,
} from "../../lib/multiFormatRagEngine";

type ChatViewMode = "side-by-side" | "rag-only" | "groq-normal";

const TEMP_OPTIONS: Array<{ value: TemperaturePreset; label: string; tag: string }> = [
  { value: 0.0, label: "0.0", tag: "Deterministic Audit" },
  { value: 0.4, label: "0.4", tag: "Balanced Brief" },
  { value: 0.9, label: "0.9", tag: "High-Variance" },
];

const GROQ_VS_RAG_ROWS = [
  {
    dimension: "Knowledge Source",
    normalGroq: "Frozen pre-training weights only (Groq LPU openai/gpt-oss-120b).",
    ragChat: "Live Hybrid Index (384d FAISS + BM25) built from uploaded PDF, CSV, DOCX & XLSX files.",
  },
  {
    dimension: "Private Contract & Ledger Access",
    normalGroq: "Zero access — cannot read private invoice rows, SLA thresholds, or renewal dates.",
    ragChat: "Joins unstructured legal clauses (PDF/DOCX) directly against structured spend rows (CSV/XLSX).",
  },
  {
    dimension: "Hallucination & Numeric Accuracy",
    normalGroq: "Scored 0/3 Fact Accuracy & 0/3 Citations on live Groq eval (generic estimates only).",
    ragChat: "Scored 3/3 on Q1 audit suite & 90.0% (9/10) under 20 hard-negative archive distractors.",
  },
  {
    dimension: "Citation & Audit Trail",
    normalGroq: "No chunk provenance or document-level auditability for Finance/Legal review.",
    ragChat: "Every claim maps to verifiable chunk IDs ([CHK-02], [CHK-11], [CHK-12]) with hybrid scores.",
  },
  {
    dimension: "Live Groq LPU Latency",
    normalGroq: "262.7–577.8 ms direct LPU response with zero document grounding.",
    ragChat: "311.8–769.8 ms total (sub-15 ms local FAISS+BM25 retrieval + grounded Groq LPU synthesis).",
  },
];

const CELL9_STRESS_RESULTS: Array<{
  id: string;
  queryType: "Active Cross-Doc" | "Unanswerable Trap";
  query: string;
  pass: boolean;
  top1Doc: string;
  outcome: string;
}> = [
  {
    id: "S-01",
    queryType: "Active Cross-Doc",
    query: "Total GPU overcharge in Q1 2026 invoices vs. MSA cap?",
    pass: true,
    top1Doc: "Q1_2026_Vendor_Invoices.csv",
    outcome: "Computed $10,982 ($5,372 Feb + $5,610 Mar) across paired PDF + CSV chunks.",
  },
  {
    id: "S-02",
    queryType: "Active Cross-Doc",
    query: "March 2026 recoverable SLA credit amount in USD?",
    pass: false,
    top1Doc: "FY26_SaaS_Spend_Ledger.xlsx",
    outcome: "Identified 99.62% uptime dip, but XLSX 'recoverable SLA' row outranked CloudScale PDF credit tier under distractor load.",
  },
  {
    id: "S-03",
    queryType: "Active Cross-Doc",
    query: "Exact non-renewal notice deadline for MSA-CS-2026?",
    pass: true,
    top1Doc: "CloudScale_Enterprise_MSA_2026.pdf",
    outcome: "Verified May 16, 2026 (45 days prior to June 30, 2026 expiry).",
  },
  {
    id: "S-04",
    queryType: "Active Cross-Doc",
    query: "CloudScale security breach disclosure SLA window?",
    pass: true,
    top1Doc: "CloudScale_Enterprise_MSA_2026.pdf",
    outcome: "Grounded 24-hour CISO breach notification mandate from Section 11.2.",
  },
  {
    id: "S-05",
    queryType: "Active Cross-Doc",
    query: "Contracted FY2026 GPU rate per hour in Section 3.1?",
    pass: true,
    top1Doc: "CloudScale_Enterprise_MSA_2026.pdf",
    outcome: "Exact $2.40 per GPU-hour extracted while ignoring 2021–2024 archive distractors.",
  },
  {
    id: "S-06",
    queryType: "Active Cross-Doc",
    query: "FinCore KYC API latency SLA breach & eligible rebate?",
    pass: true,
    top1Doc: "FinCore_Data_Processing_SLA.docx",
    outcome: "Joined DOCX Clause 2.1 + XLSX 610 ms P95 (5 days) → $2,240 (8% rebate).",
  },
  {
    id: "S-07",
    queryType: "Active Cross-Doc",
    query: "FinCore idle analyst seats (>60d) & monthly savings?",
    pass: true,
    top1Doc: "FY26_SaaS_Spend_Ledger.xlsx",
    outcome: "Verified 38 idle seats & $3,610/mo recoverable license waste.",
  },
  {
    id: "S-08",
    queryType: "Active Cross-Doc",
    query: "Duplicate invoice ID & refund amount for FinCore?",
    pass: true,
    top1Doc: "FY26_SaaS_Spend_Ledger.xlsx",
    outcome: "Flagged INV-DUP-441 for $1,900 refund within 15 business days.",
  },
  {
    id: "S-09",
    queryType: "Unanswerable Trap",
    query: "CloudScale penalty fee for EU GDPR Article 83 violations?",
    pass: true,
    top1Doc: "CloudScale_Enterprise_MSA_2026.pdf",
    outcome: "Abstained cleanly — confirmed GDPR Article 83 fee is not specified.",
  },
  {
    id: "S-10",
    queryType: "Unanswerable Trap",
    query: "Q4 2027 projected GPU spend budget in uploaded files?",
    pass: true,
    top1Doc: "FY26_SaaS_Spend_Ledger.xlsx",
    outcome: "Abstained cleanly — refused to fabricate Q4 2027 budget figures.",
  },
];

export function GroqMultiFormatRagDemo() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [activeBundleKey, setActiveBundleKey] = useState<"pdf_csv" | "docx_xlsx">("pdf_csv");
  const [documents, setDocuments] = useState<IngestedDocument[]>(SAMPLE_BUNDLES.pdf_csv.docs);
  const [kb, setKb] = useState<KnowledgeBaseIndex>(() =>
    buildKnowledgeBase(SAMPLE_BUNDLES.pdf_csv.docs)
  );
  const [kbDirty, setKbDirty] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState(false);

  const [selectedQuestion, setSelectedQuestion] = useState(
    SAMPLE_BUNDLES.pdf_csv.questions[0].question
  );
  const [customInput, setCustomInput] = useState("");
  const [askedQuestions, setAskedQuestions] = useState<string[]>([
    SAMPLE_BUNDLES.pdf_csv.questions[0].question,
  ]);

  const [showRetrievedContext, setShowRetrievedContext] = useState(true);
  const [temperature, setTemperature] = useState<TemperaturePreset>(0.0);
  const [showTempCompare, setShowTempCompare] = useState(true);
  const [chatViewMode, setChatViewMode] = useState<ChatViewMode>("side-by-side");
  const [showChunkExplorer, setShowChunkExplorer] = useState(false);
  const [showJson, setShowJson] = useState(false);

  const distinctFormats = useMemo(
    () => Array.from(new Set(documents.map((d) => d.format))),
    [documents]
  );

  const activeBundle = SAMPLE_BUNDLES[activeBundleKey];

  const evaluation = useMemo(
    () => evaluateQuestion(kb, selectedQuestion, temperature),
    [kb, selectedQuestion, temperature]
  );

  function loadBundle(key: "pdf_csv" | "docx_xlsx") {
    const bundle = SAMPLE_BUNDLES[key];
    setActiveBundleKey(key);
    setDocuments(bundle.docs);
    const rebuilt = buildKnowledgeBase(bundle.docs);
    setKb(rebuilt);
    setKbDirty(false);
    setUploadError(null);
    setSelectedQuestion(bundle.questions[0].question);
    setAskedQuestions([bundle.questions[0].question]);
  }

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadError(null);
    setIsParsing(true);
    try {
      const parsed: IngestedDocument[] = [];
      for (const file of Array.from(files)) {
        const doc = await parseUploadedFile(file);
        parsed.push(doc);
      }
      setDocuments((prev) => [...prev, ...parsed]);
      setKbDirty(true);
    } catch {
      setUploadError("Could not parse one of the selected files. Please upload PDF, CSV, DOCX, XLSX, or TXT.");
    } finally {
      setIsParsing(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removeDocument(id: string) {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
    setKbDirty(true);
  }

  function handleBuildKb() {
    if (documents.length === 0) {
      setUploadError("Upload at least two different file types before building the knowledge base.");
      return;
    }
    setUploadError(null);
    const built = buildKnowledgeBase(documents);
    setKb(built);
    setKbDirty(false);
  }

  function runQuestion(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setSelectedQuestion(trimmed);
    setAskedQuestions((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-[#2563EB]">
            INTERACTIVE WORKSPACE · MULTI-FORMAT ENTERPRISE RAG &amp; GROQ LPU AUDIT BENCH
          </p>
          <p className="text-xs text-[#52525B] mt-0.5 max-w-2xl leading-relaxed">
            Upload 2+ distinct file types (PDF + CSV or DOCX + XLSX), build a hybrid vector+BM25 knowledge base, audit cross-document questions with chunk attribution, compare temperatures, and benchmark Normal Groq Chat vs. Grounded RAG Chat.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowJson((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 font-mono text-xs text-[#09090B] hover:border-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {!showJson && <Lock className="h-3 w-3 text-[#71717A]" />}
            {showJson ? "View RAG Workbench" : "Inspect JSON Audit (Read-Only)"}
          </button>
        </div>
      </div>

      {/* Read-Only JSON Audit Mode */}
      {showJson ? (
        <div
          className="overflow-hidden rounded-xl border border-[#27272A] bg-[#09090B]"
          aria-readonly="true"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] px-4 py-2.5 text-[11px] font-mono text-[#A1A1AA]">
            <span>finops_multiformat_rag_audit.json</span>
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
                pipeline: "Groq-LPU-Hybrid-MultiFormat-RAG",
                verified_github_repo:
                  "https://github.com/Uzmaakhter110/FinOps-Vendor-Contract-Audit-RAG-Groq-LPU-",
                indexed_formats: kb.docFormats,
                total_chunks: kb.chunks.length,
                kb_build_ms: kb.buildMs,
                active_question: evaluation.question,
                temperature_setting: evaluation.temperature,
                questions_audited_in_session: askedQuestions.length,
                retrieved_evidence: evaluation.retrieved.map((r) => ({
                  chunk_id: r.chunk.id,
                  source_file: r.chunk.docName,
                  format: r.chunk.format,
                  role: r.roleLabel,
                  hybrid_score: r.hybridScore,
                  dense_cosine: r.denseScore,
                  bm25_score: r.bm25Score,
                  why_it_helped: r.whyItHelped,
                })),
                rag_chat_answer: evaluation.ragAnswer,
                normal_groq_chat_answer: evaluation.groqNormalAnswer,
              },
              null,
              2
            )}
          </pre>
        </div>
      ) : (
        <div className="space-y-6">
          {/* STEP 1 & STEP 2: Multi-Format Ingestion + Build Knowledge Base */}
          <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#09090B]">
                  Step 1 &amp; 2 · Upload Multi-Format Files &amp; Build Knowledge Base
                </h3>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Mix at least 2 distinct formats (PDF + CSV or DOCX + XLSX) via local upload or enterprise audit bundles.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadBundle("pdf_csv")}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeBundleKey === "pdf_csv"
                      ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                      : "border-[#D4D4D8] bg-white text-[#3F3F46] hover:border-[#09090B]"
                  }`}
                >
                  Sample: PDF + CSV
                </button>
                <button
                  type="button"
                  onClick={() => loadBundle("docx_xlsx")}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeBundleKey === "docx_xlsx"
                      ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                      : "border-[#D4D4D8] bg-white text-[#3F3F46] hover:border-[#09090B]"
                  }`}
                >
                  Sample: DOCX + XLSX
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.csv,.docx,.xlsx,.txt,.md,.json"
                  onChange={(e) => handleFileUpload(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isParsing}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#09090B] bg-white px-3 py-1.5 text-xs font-medium text-[#09090B] hover:bg-[#09090B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {isParsing ? "Parsing..." : "Upload Files"}
                </button>
              </div>
            </div>

            {uploadError && (
              <p className="text-xs font-medium text-[#DC2626]">{uploadError}</p>
            )}

            {/* Loaded Document Table */}
            <div className="overflow-x-auto rounded-lg border border-[#E4E4E7] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] text-[#71717A]">
                  <tr>
                    <th className="px-3.5 py-2 font-medium">Document</th>
                    <th className="px-3.5 py-2 font-medium">Format</th>
                    <th className="px-3.5 py-2 font-medium">Chunking Strategy</th>
                    <th className="px-3.5 py-2 font-medium text-right">Sections</th>
                    <th className="px-3.5 py-2 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {documents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-3.5 py-4 text-center text-[#71717A]">
                        No files loaded. Upload PDF/CSV/DOCX/XLSX files or load an enterprise sample bundle above.
                      </td>
                    </tr>
                  ) : (
                    documents.map((doc) => {
                      const isTabular = doc.format === "CSV" || doc.format === "XLSX";
                      return (
                        <tr key={doc.id} className="hover:bg-[#FAFAFA]">
                          <td className="px-3.5 py-2.5 font-medium text-[#09090B]">
                            <div className="flex items-center gap-2">
                              {isTabular ? (
                                <FileSpreadsheet className="h-3.5 w-3.5 text-[#059669] shrink-0" />
                              ) : (
                                <FileText className="h-3.5 w-3.5 text-[#2563EB] shrink-0" />
                              )}
                              <span className="truncate max-w-[230px] sm:max-w-xs">{doc.name}</span>
                            </div>
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[11px] font-semibold text-[#18181B]">
                            {doc.format} · {doc.sizeKb} KB
                          </td>
                          <td className="px-3.5 py-2.5 text-[#52525B]">{doc.parseNote}</td>
                          <td className="px-3.5 py-2.5 font-mono tabular-nums text-right text-[#09090B]">
                            {doc.rawSections.length}
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => removeDocument(doc.id)}
                              aria-label={`Remove ${doc.name}`}
                              className="inline-flex items-center justify-center rounded p-1 text-[#71717A] hover:bg-[#FEE2E2] hover:text-[#DC2626] transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Build Knowledge Base Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#52525B]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#09090B]">
                  {distinctFormats.length >= 2 ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#D97706]" />
                  )}
                  {distinctFormats.length >= 2
                    ? `Multi-Format Verified (${distinctFormats.join(" + ")})`
                    : "Add 1 more distinct file type (e.g. CSV or XLSX)"}
                </span>
                <span className="font-mono text-[11px] tabular-nums">
                  {kb.chunks.length} chunks · {kb.totalTokens} tokens · built in {kb.buildMs} ms
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowChunkExplorer((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-medium text-[#3F3F46] hover:border-[#09090B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Layers className="h-3.5 w-3.5" />
                  {showChunkExplorer ? "Hide Chunks" : `Inspect ${kb.chunks.length} Chunks`}
                </button>
                <button
                  type="button"
                  onClick={handleBuildKb}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    kbDirty
                      ? "bg-[#2563EB] hover:bg-[#1D4ED8]"
                      : "bg-[#09090B] hover:bg-[#2563EB]"
                  }`}
                >
                  <Database className="h-3.5 w-3.5" />
                  {kbDirty ? "Rebuild Knowledge Base" : "Build Knowledge Base"}
                </button>
              </div>
            </div>

            {showChunkExplorer && (
              <div className="rounded-lg border border-[#E4E4E7] bg-white divide-y divide-[#E4E4E7] max-h-56 overflow-y-auto">
                {kb.chunks.map((ch) => (
                  <div key={ch.id} className="p-3 space-y-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="font-semibold text-[#2563EB]">
                        {ch.id} · {ch.format} · {ch.docName}
                      </span>
                      <span className="text-[#71717A] tabular-nums">
                        {ch.section} · {ch.tokenCount} tokens
                      </span>
                    </div>
                    <p className="text-[#3F3F46] leading-relaxed select-none">{ch.text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* STEP 3: Ask Three Questions from the Uploaded Files */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#09090B]">
                  Step 3 · Ask Three Cross-Document Questions
                </h3>
                <p className="text-xs text-[#52525B]">
                  Run all 3 preset audit questions spanning both file types, or ask your own question against uploaded files.
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                Questions Audited: {Math.min(askedQuestions.length, 3)}/3
                {askedQuestions.length > 3 ? ` (+${askedQuestions.length - 3} custom)` : ""}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {activeBundle.questions.map((preset) => {
                const isActive = selectedQuestion === preset.question;
                const wasAsked = askedQuestions.includes(preset.question);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => runQuestion(preset.question)}
                    className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      isActive
                        ? "border-[#2563EB] bg-[#EFF6FF]"
                        : "border-[#E4E4E7] bg-white hover:border-[#A1A1AA]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className={isActive ? "font-semibold text-[#1D4ED8]" : "text-[#52525B]"}>
                        {preset.shortLabel}
                      </span>
                      {wasAsked && <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A] shrink-0" />}
                    </div>
                    <p className="mt-1 text-xs font-medium text-[#09090B] leading-snug">
                      {preset.question}
                    </p>
                    <p className="mt-1.5 text-[11px] text-[#71717A]">{preset.crossDocHint}</p>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customInput.trim()) {
                  runQuestion(customInput);
                  setCustomInput("");
                }
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="text"
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Or type a custom question about your uploaded PDF, CSV, DOCX, or XLSX files..."
                aria-label="Ask a custom question from uploaded files"
                className="flex-1 rounded-lg border border-[#D4D4D8] bg-white px-3.5 py-2 text-xs text-[#09090B] placeholder:text-[#A1A1AA] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                Ask Knowledge Base
              </button>
            </form>
          </div>

          {/* Controls Toolbar: Retrieved Context Toggle + Temperature Switcher + Chat Mode */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowRetrievedContext((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showRetrievedContext
                    ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#D4D4D8] bg-white text-[#52525B]"
                }`}
              >
                {showRetrievedContext ? (
                  <Eye className="h-3.5 w-3.5" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" />
                )}
                Retrieved Context: {showRetrievedContext ? "Enabled" : "Hidden"}
              </button>

              <div className="inline-flex items-center gap-1 rounded-lg bg-[#E4E4E7]/70 p-1">
                <span className="inline-flex items-center gap-1 px-2 text-[11px] font-medium text-[#52525B]">
                  <Thermometer className="h-3.5 w-3.5 text-[#2563EB]" />
                  Temp:
                </span>
                {TEMP_OPTIONS.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setTemperature(t.value)}
                    className={`rounded-md px-2.5 py-1 font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      temperature === t.value
                        ? "bg-white font-semibold text-[#09090B] shadow-xs"
                        : "text-[#52525B] hover:text-[#09090B]"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg bg-[#E4E4E7]/70 p-1">
              {(
                [
                  { id: "side-by-side", label: "RAG vs Groq Diff" },
                  { id: "rag-only", label: "RAG Chat" },
                  { id: "groq-normal", label: "Normal Groq Chat" },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setChatViewMode(mode.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    chatViewMode === mode.id
                      ? "bg-white text-[#09090B] shadow-xs"
                      : "text-[#52525B] hover:text-[#09090B]"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          {/* Active Question Banner */}
          <div className="rounded-xl border border-[#E4E4E7] bg-white px-4 py-3 text-xs">
            <span className="font-mono text-[11px] text-[#71717A]">ACTIVE AUDIT QUERY · </span>
            <span className="font-semibold text-[#09090B]">{evaluation.question}</span>
          </div>

          {/* STEP 6 LIVE OUTPUT: RAG Chat vs Normal Groq Chat Side-by-Side */}
          <div
            className={`grid grid-cols-1 gap-4 ${
              chatViewMode === "side-by-side" ? "lg:grid-cols-2" : ""
            }`}
          >
            {(chatViewMode === "side-by-side" || chatViewMode === "rag-only") && (
              <div className="rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#166534]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>RAG Chat (Hybrid Retrieval + Groq LPU · T={temperature.toFixed(1)})</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#15803D] tabular-nums">
                    {evaluation.ragLatencyMs} ms · {evaluation.retrieved.length} chunks cited
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#14532D]">{evaluation.ragAnswer}</p>
                <p className="font-mono text-[11px] text-[#166534]/85">
                  Grounding: Verifiable cross-document join across{" "}
                  {Array.from(new Set(evaluation.retrieved.map((r) => r.chunk.format))).join(" + ") ||
                    "indexed corpus"}
                </p>
              </div>
            )}

            {(chatViewMode === "side-by-side" || chatViewMode === "groq-normal") && (
              <div className="rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-[#92400E]">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Normal Groq Chat (openai/gpt-oss-120b · No Knowledge Base)</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#B45309] tabular-nums">
                    {evaluation.groqNormalLatencyMs} ms · 0 private chunks
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-[#78350F]">
                  {evaluation.groqNormalAnswer}
                </p>
                <p className="font-mono text-[11px] text-[#92400E]/85">
                  Limitation: Parametric memory only — blind to private PDF/CSV/DOCX/XLSX uploads.
                </p>
              </div>
            )}
          </div>

          {/* STEP 4: Retrieved Context & Chunk Attribution Explainer */}
          {showRetrievedContext && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm font-semibold text-[#09090B]">
                    Step 4 · Retrieved Context &amp; Chunk Attribution Explainer
                  </h3>
                  <p className="text-xs text-[#52525B]">
                    Ranked top-K chunks retrieved by Hybrid Dense Cosine + BM25 scoring with explicit explanation of how each chunk contributed.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                  <Lock className="h-3 w-3" />
                  Read-Only Evidence Chunks
                </span>
              </div>

              <div className="space-y-2.5">
                {evaluation.retrieved.map((item) => (
                  <div
                    key={item.chunk.id}
                    className="rounded-xl border border-[#E4E4E7] bg-white p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-mono">
                        <span className="font-semibold text-[#2563EB]">{item.chunk.id}</span>
                        <span className="text-[#71717A]">·</span>
                        <span className="font-semibold text-[#09090B]">{item.chunk.format}</span>
                        <span className="text-[#71717A]">·</span>
                        <span className="text-[#3F3F46]">{item.chunk.docName}</span>
                        <span className="text-[#71717A]">·</span>
                        <span className="text-[#166534] font-semibold">{item.roleLabel}</span>
                      </div>
                      <span className="font-mono text-[11px] text-[#52525B] tabular-nums">
                        Hybrid {(item.hybridScore * 100).toFixed(1)}% (Dense{" "}
                        {(item.denseScore * 100).toFixed(0)}% · BM25{" "}
                        {(item.bm25Score * 100).toFixed(0)}%)
                      </span>
                    </div>

                    <p className="rounded-lg border border-[#E4E4E7] bg-[#FAFAFA] px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-[#18181B] select-none">
                      {item.chunk.text}
                    </p>

                    <p className="text-xs leading-relaxed text-[#3F3F46]">
                      <strong className="text-[#09090B]">Why this chunk helped: </strong>
                      {item.whyItHelped}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 5: Temperature Comparison Panel (0.0 vs 0.4 vs 0.9) */}
          <div className="space-y-3 border-t border-[#E4E4E7] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#09090B]">
                  Step 5 · Temperature Sensitivity Comparison (0.0 vs. 0.4 vs. 0.9)
                </h3>
                <p className="text-xs text-[#52525B]">
                  Compare identical retrieved context across deterministic, balanced, and high-variance sampling temperatures.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTempCompare((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-medium text-[#09090B] hover:border-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <GitCompare className="h-3.5 w-3.5 text-[#2563EB]" />
                {showTempCompare ? "Collapse Comparison" : "Compare All 3 Temperatures"}
              </button>
            </div>

            {showTempCompare && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
                {TEMP_OPTIONS.map((opt) => {
                  const cmp = evaluation.temperatureComparison[opt.value];
                  const active = temperature === opt.value;
                  return (
                    <div
                      key={opt.value}
                      onClick={() => setTemperature(opt.value)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setTemperature(opt.value);
                      }}
                      className={`rounded-xl border p-4 space-y-2.5 transition-colors cursor-pointer ${
                        active
                          ? "border-[#2563EB] bg-[#EFF6FF]/60"
                          : "border-[#E4E4E7] bg-white hover:border-[#A1A1AA]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#09090B]">{cmp.label}</span>
                        <span
                          className={`font-mono text-[10px] font-semibold ${
                            cmp.hallucinationRisk === "Minimal"
                              ? "text-[#166534]"
                              : cmp.hallucinationRisk === "Low"
                                ? "text-[#1D4ED8]"
                                : "text-[#B45309]"
                          }`}
                        >
                          Drift Risk: {cmp.hallucinationRisk}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#18181B]">{cmp.answer}</p>
                      <p className="border-t border-[#E4E4E7] pt-2 text-[11px] text-[#52525B]">
                        {cmp.styleNote}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* STEP 6: Architectural Matrix — Normal Groq Chat vs. RAG Chat */}
          <div className="space-y-3 border-t border-[#E4E4E7] pt-5">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#09090B]">
                Step 6 · Engineering Difference: Normal Groq Chat vs. Multi-Format RAG Chat
              </h3>
              <p className="text-xs text-[#52525B]">
                Why enterprises pair Groq LPU inference speed with hybrid multi-format RAG instead of using raw LLM chat for contracts and financial audits.
              </p>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E4E4E7] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] text-[#71717A]">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Dimension</th>
                    <th className="px-4 py-2.5 font-medium">Normal Groq Chat (LLM Only)</th>
                    <th className="px-4 py-2.5 font-medium text-[#1D4ED8]">
                      RAG Chat (Hybrid KB + Groq LPU)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {GROQ_VS_RAG_ROWS.map((row) => (
                    <tr key={row.dimension} className="align-top">
                      <td className="px-4 py-2.5 font-semibold text-[#09090B] whitespace-nowrap">
                        {row.dimension}
                      </td>
                      <td className="px-4 py-2.5 text-[#52525B] leading-relaxed">
                        {row.normalGroq}
                      </td>
                      <td className="px-4 py-2.5 text-[#09090B] leading-relaxed">{row.ragChat}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* STEP 7: Verified Colab Cell 9 Hard-Negative & Abstention Stress-Test */}
          <div className="space-y-4 border-t border-[#E4E4E7] pt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#09090B]">
                  Step 7 · Verified Hard-Negative &amp; Abstention Stress-Test (Live Groq Colab Run)
                </h3>
                <p className="text-xs text-[#52525B] mt-0.5">
                  Zero-shot evaluation over 33 chunks (13 active across PDF/CSV/DOCX/XLSX + 20 legacy 2021–2024 hard-negative archive distractors) on live Groq <span className="font-mono">openai/gpt-oss-120b</span>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="https://github.com/Uzmaakhter110/FinOps-Vendor-Contract-Audit-RAG-Groq-LPU-"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 text-xs font-medium text-[#09090B] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Github className="h-3.5 w-3.5 shrink-0" />
                  <span>Verified Colab Notebook</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
                </a>
                <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                  <Lock className="h-3 w-3" />
                  Read-Only Verified Benchmark
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4">
              <div>
                <p className="text-[11px] text-[#71717A]">Overall Stress Pass</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-[#2563EB] tabular-nums">
                  90.0% (9/10)
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#71717A]">Unanswerable Abstention</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-[#166534] tabular-nums">
                  100% (2/2)
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#71717A]">Active Cross-Doc Pass</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-[#09090B] tabular-nums">
                  87.5% (7/8)
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#71717A]">Corpus Stress Load</p>
                <p className="mt-0.5 font-mono text-lg font-bold text-[#09090B] tabular-nums">
                  33 Chunks (20 Noise)
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#E4E4E7] bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-[11px] text-[#71717A]">
                  <tr>
                    <th className="px-3.5 py-2 font-medium">ID</th>
                    <th className="px-3.5 py-2 font-medium">Query Type</th>
                    <th className="px-3.5 py-2 font-medium">Audit Query &amp; Verified Outcome</th>
                    <th className="px-3.5 py-2 font-medium">Top-1 Retrieved Doc</th>
                    <th className="px-3.5 py-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4E7]">
                  {CELL9_STRESS_RESULTS.map((row) => (
                    <tr key={row.id} className="align-top hover:bg-[#FAFAFA]">
                      <td className="px-3.5 py-2.5 font-mono text-[11px] font-semibold text-[#52525B] whitespace-nowrap">
                        {row.id}
                      </td>
                      <td className="px-3.5 py-2.5 whitespace-nowrap font-mono text-[11px] text-[#18181B]">
                        {row.queryType}
                      </td>
                      <td className="px-3.5 py-2.5 space-y-0.5">
                        <p className="font-medium text-[#09090B]">{row.query}</p>
                        <p className="text-[11px] text-[#52525B] leading-relaxed">{row.outcome}</p>
                      </td>
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#3F3F46] whitespace-nowrap">
                        {row.top1Doc}
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        {row.pass ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#166534]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#DC2626]">
                            <XCircle className="h-3.5 w-3.5" />
                            MISS
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="text-xs leading-relaxed text-[#52525B]">
              <strong className="text-[#09090B]">Honest Error Analysis (S-02): </strong>
              Under 20 hard-negative distractors, query S-02 correctly flagged March&apos;s 99.62% uptime dip, but lexical overlap on &quot;recoverable SLA&quot; caused <span className="font-mono">FY26_SaaS_Spend_Ledger.xlsx</span> to compete with CloudScale&apos;s PDF SLA clause — motivating metadata vendor filtering (e.g., <span className="font-mono">vendor=CloudScale</span>) in production multi-tenant RAG.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
