import { createRoot } from "react-dom/client";
import { RunProgress } from "../../components/run-progress";
import { RunWorkspace } from "../../components/run-workspace";
import { ReportActions } from "../../components/report-actions";
export const fixtureRun = {
  id: "7e8a5984-63b7-43d6-ad14-735504f910ec", subjectName: "Fixture brand", canonicalDomain: "fixture.example", status: "querying",
  questionCountPlanned: 25, providerCallsPlanned: 100, questionsGenerated: 25, eligibleProviderCalls: 0, succeededProviderCalls: 0, failedProviderCalls: 0,
  createdAt: "2026-09-23T00:00:00Z", competitors: [], frozenModels: { openai: "openai/test" }, failureMessage: null, workflowRunId: "test-workflow", baselineRunId: null,
};
createRoot(document.getElementById("root")!).render(<><RunProgress initialRun={fixtureRun} /><RunWorkspace runId={fixtureRun.id} /><ReportActions runId={fixtureRun.id} /></>);
