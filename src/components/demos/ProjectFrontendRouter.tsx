import { NajdiNlpDemo } from "./NajdiNlpDemo";
import { SamaRagDemo } from "./SamaRagDemo";
import { FraudGraphDemo } from "./FraudGraphDemo";
import { RfpAgentDemo } from "./RfpAgentDemo";
import { LlmRedTeamDemo } from "./LlmRedTeamDemo";
import { ArabicVoiceDemo } from "./ArabicVoiceDemo";
import { GroqMultiFormatRagDemo } from "./GroqMultiFormatRagDemo";
import { SafeSqlFinLedgerDemo } from "./SafeSqlFinLedgerDemo";

export const INTERACTIVE_FRONTEND_IDS = new Set([
  "najdi-nlp",
  "sama-zatca-rag",
  "fintech-fraud-graph",
  "etimad-rfp-agent",
  "sovereign-llm-eval",
  "arabic-call-center",
  "groq-multiformat-rag",
  "safesql-finledger",
]);

export function ProjectFrontendRouter({ projectId }: { projectId: string }) {
  switch (projectId) {
    case "najdi-nlp":
      return <NajdiNlpDemo />;
    case "sama-zatca-rag":
      return <SamaRagDemo />;
    case "fintech-fraud-graph":
      return <FraudGraphDemo />;
    case "etimad-rfp-agent":
      return <RfpAgentDemo />;
    case "sovereign-llm-eval":
      return <LlmRedTeamDemo />;
    case "arabic-call-center":
      return <ArabicVoiceDemo />;
    case "groq-multiformat-rag":
      return <GroqMultiFormatRagDemo />;
    case "safesql-finledger":
      return <SafeSqlFinLedgerDemo />;
    default:
      return null;
  }
}
