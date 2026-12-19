import { combineCostProvenance, type CostProvenance } from "@/lib/ai/providers";
export function calculateCompletedJobCost(
  context: { estimatedMicrosPerProviderCall: number },
  answer: { attempts: number; costMicros: number; costProvenance: CostProvenance },
  analysis: { analysisAttempts: number; costMicros: number; costProvenance: CostProvenance },
  analysisCalledModel: boolean,
): { costMicros: number; costProvenance: CostProvenance } {
  const answerUsedEstimate = answer.costProvenance === "unavailable";
  const analysisUsedEstimate =
    analysisCalledModel && analysis.costProvenance === "unavailable";
  const answerCost = answerUsedEstimate
    ? context.estimatedMicrosPerProviderCall
    : answer.costMicros;
  const analysisCost = !analysisCalledModel
    ? 0
    : analysisUsedEstimate
      ? context.estimatedMicrosPerProviderCall
      : analysis.costMicros;
  const retryEstimate =
    (Math.max(0, answer.attempts - 1) +
      (analysisCalledModel
        ? Math.max(0, analysis.analysisAttempts - 1)
        : 0)) *
    context.estimatedMicrosPerProviderCall;
  const usedEstimate =
    answerUsedEstimate || analysisUsedEstimate || retryEstimate > 0;
  const reportedCost =
    (answerUsedEstimate ? 0 : answer.costMicros) +
    (analysisCalledModel && !analysisUsedEstimate ? analysis.costMicros : 0);
  const reportedProvenance = analysisCalledModel
    ? combineCostProvenance(
        answer.costProvenance,
        analysis.costProvenance,
      )
    : answer.costProvenance;

  return {
    costMicros: answerCost + analysisCost + retryEstimate,
    costProvenance: usedEstimate
      ? reportedCost > 0
        ? "mixed"
        : "estimated"
      : reportedProvenance,
  };
}

export function calculateAnalysisFailureAttempts(
  combinedAttempts: number,
  checkpointedQueryAttempts: number,
): number {
  return Math.max(1, combinedAttempts - checkpointedQueryAttempts);
}

export function estimatedUnpersistedFailureCost(
  attempts: number,
  errorCode: string | null,
  hasAnswerCheckpoint: boolean,
  hasAccountedAnalysisFailure: boolean,
  estimatedCallMicros: number,
): number {
  if (
    attempts <= 0 ||
    errorCode === "RUN_BUDGET_REACHED" ||
    estimatedCallMicros <= 0
  ) {
    return 0;
  }

  if (hasAccountedAnalysisFailure) return 0;

  // A persisted answer already includes its successful query and every query
  // retry. If the analysis failure checkpoint itself did not persist, charge
  // one conservative analysis attempt instead of charging the queries again.
  return hasAnswerCheckpoint
    ? estimatedCallMicros
    : attempts * estimatedCallMicros;
}
