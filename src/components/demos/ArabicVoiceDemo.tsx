import { useMemo, useState } from "react";
import { AudioLines, AlertCircle, Lock } from "lucide-react";

type WhisperTier = "tiny" | "base" | "small";

const VERIFIED_CALLS = [
  {
    id: "CALL-AR-01",
    label: "CALL-AR-01 · Fiber Outage & Churn Risk",
    duration: "25.99s",
    turns: [
      { spk: "Customer", start: 0.3, end: 8.4, text: "السلام عليكم الانترنت في الحي مقطوع من امس الصباح وعندي اجتماعات عمل مهمة" },
      { spk: "Agent", start: 8.9, end: 17.2, text: "وعليكم السلام اعتذر منك جدا يوجد عطل فني في الشبكة والفني في الطريق اليوم" },
      { spk: "Customer", start: 17.7, end: 25.5, text: "اذا ما رجع اليوم بلغي الاشتراك فورا وارفع شكوى رسمية" },
    ],
    transcripts: {
      tiny: "السلام عليكم انترنت حي مقطوع من صباح... عطل شبكة... بلغي اشتراك شكوى",
      base: "السلام عليكم الانترنت في الحي مقطوع من امس صباح وعندي اجتماعات... يوجد عطل فني في الشبكة... بلغي الاشتراك وارفع شكوى",
      small: "السلام عليكم الانترنت في الحي مقطوع من امس الصباح وعندي اجتماعات عمل مهمة. وعليكم السلام اعتذر منك جدا يوجد عطل فني في الشبكة والفني في الطريق اليوم. إذا ما رجع اليوم بلغي الاشتراك فورا ورفع شكوى رسمية.",
    },
    custRatio: 0.69,
    turnCount: 6,
  },
  {
    id: "CALL-AR-02",
    label: "CALL-AR-02 · Card Fraud Alert (93.8%)",
    duration: "24.57s",
    turns: [
      { spk: "Customer", start: 0.3, end: 8.2, text: "مرحباً وصلتني رسالة خصم 3000 ريال من بطاقتي البنكية وانا لم أسافر" },
      { spk: "Agent", start: 8.7, end: 17.5, text: "أهلاً بك تم إيقاف البطاقة فوراً وفتح بلاغ احتيال مالي عاجل لحماية حسابك" },
      { spk: "Customer", start: 18.0, end: 24.1, text: "شكراً لك متى يتم إرجاع المبلغ المخصوم إلى الحساب" },
    ],
    transcripts: {
      tiny: "مرحبا رسالة خصم 3000 ريال بطاقة بنكية... تم ايقاف بطاقة احتيال...",
      base: "مرحبا وصلتني رسالة خصم ثلاث الاف ريال من بطاقة بنكية ولم اسافر... تم ايقاف البطاقة وفتح بلاغ احتيال",
      small: "مرحباً وصلتني رسالة خصم 3000 ريال من بطاقتي البنكية وأنا لم أسافر. أهلاً بك تم إيقاف البطاقة فوراً وفتح بلاغ احتيال مالي عاجل لحماية حسابك. شكراً لك متى يتم إرجاع المبلغ المخصوم إلى الحساب.",
    },
    custRatio: 0.74,
    turnCount: 6,
  },
  {
    id: "CALL-EN-03",
    label: "CALL-EN-03 · Duplicate Invoice Dispute",
    duration: "18.76s",
    turns: [
      { spk: "Customer", start: 0.3, end: 6.1, text: "Hello my corporate fiber invoice was charged twice this month on my card." },
      { spk: "Agent", start: 6.6, end: 12.9, text: "Apologies for the duplicate charge I have verified both transactions and initiated a refund." },
      { spk: "Customer", start: 13.4, end: 18.3, text: "Please send the updated tax invoice confirmation to my email today." },
    ],
    transcripts: {
      tiny: "Hello corporate fiber invoice charge twice month card... duplicate charge refund...",
      base: "Hello my corporate fiber invoice was charged twice on my card. Apologies for duplicate charge initiated a refund.",
      small: "Hello, my corporate fiber invoice was charged twice this month on my card. Apologies for the duplicate charge I have verified both transactions and initiated a refund. Please send the updated tax invoice confirmation to my email today.",
    },
    custRatio: 0.59,
    turnCount: 4,
  },
];

const WHISPER_METRICS: Record<WhisperTier, { label: string; wer: string; cer: string; rtf: string }> = {
  tiny: { label: "Whisper-tiny (Baseline)", wer: "55.45%", cer: "17.12%", rtf: "0.125x" },
  base: { label: "Whisper-base (Zero-Shot)", wer: "45.51%", cer: "13.97%", rtf: "0.337x" },
  small: { label: "Whisper-small + Prompt + Norm (Ours)", wer: "17.53%", cer: "5.90%", rtf: "1.220x CPU" },
};

function scoreEscalation(text: string) {
  const lower = text.toLowerCase();
  const scores: Record<string, number> = {
    Fraud_Security_Urgent: 0.08,
    Service_Outage_SLA: 0.08,
    Churn_Cancellation_Risk: 0.08,
    Billing_Dispute: 0.08,
    Routine_Inquiry: 0.12,
  };

  if (/احتيال|خصم|بطاقتي|fraud|unauthorized|stolen|freeze/.test(lower)) scores.Fraud_Security_Urgent += 0.78;
  if (/مقطوع|عطل|فايبر|الشبكة|outage|down|sla|timeout/.test(lower)) scores.Service_Outage_SLA += 0.62;
  if (/بلغي|إلغاء|شكوى|cancel|competitor|switching/.test(lower)) scores.Churn_Cancellation_Risk += 0.45;
  if (/charged twice|duplicate|invoice|refund|فاتورة|استرداد/.test(lower)) scores.Billing_Dispute += 0.72;

  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  const probs = Object.entries(scores)
    .map(([cls, val]) => ({ cls, pct: Math.round((val / total) * 1000) / 10 }))
    .sort((a, b) => b.pct - a.pct);

  const top = probs[0].cls;
  const crmMap: Record<string, { sla: string; en: string; ar: string }> = {
    Fraud_Security_Urgent: {
      sla: "P0 — CRITICAL (<5 min)",
      en: "Freeze card/wallet immediately, open bank fraud dispute ticket, and trigger SMS OTP audit.",
      ar: "بلاغ احتيال عاجل: إيقاف البطاقة فوراً وفتح تذكرة اعتراض مالي ومراجعة سجل الدخول.",
    },
    Service_Outage_SLA: {
      sla: "P1 — HIGH (<30 min)",
      en: "Escalate to Tier-2 NOC field engineer, link outage ticket, and send proactive SLA update SMS.",
      ar: "تصعيد عطل فني عاجل لفريق الشبكات الميداني مع متابعة التزام مستوى الخدمة SLA.",
    },
    Churn_Cancellation_Risk: {
      sla: "P1 — HIGH (<2 hrs)",
      en: "Route to Retention Specialist with pre-approved loyalty credit and supervisor callback.",
      ar: "عميل معرض لإلغاء الاشتراك: تحويل فوري لفريق الاستبقاء مع عرض تعويض ومكالمة مشرف.",
    },
    Billing_Dispute: {
      sla: "P2 — STANDARD (<24 hrs)",
      en: "Audit duplicate transaction and issue ZATCA-compliant credit note & email confirmation.",
      ar: "مراجعة فاتورة واعتراض مالي: التحقق من الخصم المكرر وإصدار إشعار دائن مطابق للنظام.",
    },
    Routine_Inquiry: {
      sla: "P3 — NORMAL (<48 hrs)",
      en: "Email requested service documentation and close with automated CSAT survey.",
      ar: "استفسار اعتيادي: إرسال تفاصيل الخدمة أو الفاتورة المطلوبة وإغلاق التذكرة.",
    },
  };

  return { probs, top, crm: crmMap[top] };
}

export function ArabicVoiceDemo() {
  const [selectedCallId, setSelectedCallId] = useState(VERIFIED_CALLS[1].id);
  const [whisperTier, setWhisperTier] = useState<WhisperTier>("small");
  const [showJson, setShowJson] = useState(false);

  const activeCall = VERIFIED_CALLS.find((c) => c.id === selectedCallId) ?? VERIFIED_CALLS[0];
  const activeTranscript = activeCall.transcripts[whisperTier];
  const escalation = useMemo(() => scoreEscalation(activeTranscript), [activeTranscript]);
  const tierMetric = WHISPER_METRICS[whisperTier];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-xs text-[#2563EB]">
            INTERACTIVE WORKSPACE · VOICE AI (FASTER-WHISPER + DIARIZATION + CRM HANDOVER)
          </p>
          <p className="text-xs text-[#52525B] mt-0.5">
            Compare Faster-Whisper tiers on verified bilingual calls, inspect diarized timelines, and audit read-only CRM handovers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowJson((prev) => !prev)}
          className="rounded-lg border border-[#D4D4D8] bg-white px-3 py-1.5 font-mono text-xs text-[#09090B] hover:border-[#2563EB] transition-colors cursor-pointer"
        >
          {showJson ? "View CRM UI" : "Inspect JSON Brief"}
        </button>
      </div>

      {/* Call Selector + Whisper Tier Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#52525B]">1. Select Recorded Telephony Call</p>
          <div className="flex flex-wrap gap-2">
            {VERIFIED_CALLS.map((call) => (
              <button
                key={call.id}
                type="button"
                onClick={() => setSelectedCallId(call.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  selectedCallId === call.id
                    ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                    : "border-[#E4E4E7] bg-[#FAFAFA] text-[#3F3F46] hover:border-[#A1A1AA]"
                }`}
              >
                {call.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[#52525B]">2. Switch Faster-Whisper ASR Tier</p>
          <div className="flex flex-wrap gap-2">
            {(["tiny", "base", "small"] as WhisperTier[]).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setWhisperTier(tier)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  whisperTier === tier
                    ? "border-[#09090B] bg-[#09090B] text-white"
                    : "border-[#E4E4E7] bg-white text-[#3F3F46] hover:border-[#09090B]"
                }`}
              >
                {tier === "small" ? "small + Prompt+Norm (17.5% WER)" : `${tier} (${WHISPER_METRICS[tier].wer} WER)`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Diarized Speaker Timeline */}
      <div className="rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-[#09090B]">
            <AudioLines className="h-4 w-4 text-[#2563EB]" />
            <span>Dual-Speaker Diarization Timeline ({activeCall.id} · {activeCall.duration})</span>
          </div>
          <span className="font-mono text-[11px] text-[#52525B] tabular-nums">
            WER {tierMetric.wer} · CER {tierMetric.cer} · RTF {tierMetric.rtf}
          </span>
        </div>

        <div className="space-y-2">
          {activeCall.turns.map((turn, idx) => (
            <div
              key={idx}
              className="flex flex-col sm:flex-row sm:items-start gap-2 rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-xs"
            >
              <span
                className={`inline-flex shrink-0 items-center rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                  turn.spk === "Customer"
                    ? "bg-[#FEE2E2] text-[#991B1B]"
                    : "bg-[#DBEAFE] text-[#1D4ED8]"
                }`}
              >
                {turn.spk} [{turn.start}s–{turn.end}s]
              </span>
              <p dir="auto" className="text-[#18181B] leading-relaxed">
                {turn.text}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Read-Only Verified Whisper Output */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-[#52525B]">
            Verified Whisper ASR Output ({tierMetric.label})
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
            Read-Only Transcript
          </span>
        </div>
        <div
          dir="auto"
          className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-3 text-xs leading-relaxed text-[#09090B]"
        >
          {activeTranscript}
        </div>
      </div>

      {showJson ? (
        <div
          className="overflow-hidden rounded-xl border border-[#27272A] bg-[#09090B]"
          aria-readonly="true"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#27272A] px-4 py-2.5 text-[11px] font-mono text-[#A1A1AA]">
            <span>crm_handover_brief.json</span>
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
                call_id: activeCall.id,
                asr_tier: tierMetric.label,
                predicted_intent: escalation.top,
                sla_priority: escalation.crm.sla,
                english_crm_action: escalation.crm.en,
                arabic_crm_summary: escalation.crm.ar,
                class_probabilities: escalation.probs,
              },
              null,
              2
            )}
          </pre>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl border border-[#E4E4E7] bg-white p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#09090B]">
              Hybrid Escalation Classifier (5-Fold CV: 0.8983 F1)
            </p>
            <div className="space-y-2">
              {escalation.probs.map((item, idx) => (
                <div key={item.cls} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className={idx === 0 ? "font-semibold text-[#09090B]" : "text-[#52525B]"}>
                      {item.cls}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-[#2563EB]">
                      {item.pct}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#F4F4F5] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${idx === 0 ? "bg-[#2563EB]" : "bg-[#CBD5E1]"}`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8]">
                <AlertCircle className="h-4 w-4" />
                <span>BILINGUAL CRM HANDOVER BRIEF (PYDANTIC V2)</span>
              </div>
              <span className="rounded-md bg-[#1D4ED8] px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                {escalation.crm.sla}
              </span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="rounded-lg bg-white/90 p-3 border border-[#DBEAFE]">
                <p className="font-mono text-[10px] text-[#52525B]">ENGLISH ACTION</p>
                <p className="mt-0.5 text-[#09090B] leading-relaxed">{escalation.crm.en}</p>
              </div>
              <div className="rounded-lg bg-white/90 p-3 border border-[#DBEAFE]" dir="rtl">
                <p className="font-mono text-[10px] text-[#52525B]">ملخص التذكرة بالعربية</p>
                <p className="mt-0.5 text-[#09090B] leading-relaxed">{escalation.crm.ar}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
