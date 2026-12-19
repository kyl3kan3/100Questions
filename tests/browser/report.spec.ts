import { build } from "esbuild";
import { test, expect } from "@playwright/test";

let bundle: string;
test.beforeAll(async () => {
  const result = await build({ entryPoints: ["tests/browser/report.fixture.tsx"], bundle: true, write: false, format: "esm", jsx: "automatic", define: { "process.env.NODE_ENV": '"test"' }, logLevel: "silent", plugins: [{ name: "next-fixture", setup(builder) {
    builder.onResolve({ filter: /^next\/(navigation|link)$/ }, args => ({ path: args.path, namespace: "fixture" }));
    builder.onLoad({ filter: /.*/, namespace: "fixture" }, args => ({ contents: args.path.endsWith("navigation") ? 'const router = {refresh(){},push(url){location.assign(url)}}; export const useRouter = () => router;' : 'import React from "react"; export default function Link({children,href,...props}){return React.createElement("a",{href,...props},children)}', resolveDir: process.cwd(), loader: "js" }));
  } }] });
  bundle = result.outputFiles[0].text;
});

test("mocked run reaches results, saves implementation notes and exports", async ({ page }) => {
  const id = "7e8a5984-63b7-43d6-ad14-735504f910ec";
  const actionId = "42b68b47-e9dd-4735-ae81-02c8b32ef1ba";
  const run = { id, subjectName: "Fixture brand", canonicalDomain: "fixture.example", status: "complete", questionCountPlanned: 25, providerCallsPlanned: 100, questionsGenerated: 25, eligibleProviderCalls: 1, succeededProviderCalls: 1, failedProviderCalls: 99, createdAt: "2026-09-23T00:00:00Z", competitors: [], frozenModels: { openai: "openai/test" }, failureMessage: null, workflowRunId: "test-workflow", baselineRunId: null };
  const ratio = { numerator: 1, denominator: 1, value: 1 };
  const metrics = { coverage: ratio, discoveryVisibility: ratio, conservativeVisibilityFloor: ratio, claimedDomainCitationRate: ratio, shareOfVoice: ratio, prominence: { value: 1, denominator: 1 }, sentiment: { denominator: 1, positive: ratio, neutral: ratio, negative: ratio, unknown: ratio }, provisional: true };
  const actions = [{ id: actionId, rank: 1, category: "content_gap", title: "Improve implementation guidance", rationale: "Fixture evidence", action: "Publish a clear setup guide.", evidenceResultIds: ["result-1"], sourceUrls: [], confidence: "medium", analysisVersion: "test" }];
  let saved: Record<string, unknown> | undefined;
  await page.route("**/fixture-report", route => route.fulfill({ contentType: "text/html", body: '<!doctype html><html><body><div id="root"></div><script type="module" src="/fixture-report.js"></script></body></html>' }));
  await page.route("**/fixture-report.js", route => route.fulfill({ contentType: "application/javascript", body: bundle }));
  await page.route(`**/api/runs/${id}**`, async route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/workspace")) {
      if (route.request().method() === "POST") { saved = route.request().postDataJSON(); return route.fulfill({ json: { saved: true } }); }
      return route.fulfill({ json: { workspace: { actions: {}, brandName: "", reportNote: "" }, questions: [], actions, waiting: false, active: false } });
    }
    if (url.pathname.endsWith("/results")) return route.fulfill({ json: { run, metrics, providerMetrics: { openai: metrics }, providers: ["openai"], categories: ["setup"], actionPlan: actions, rows: [{ question: { id: "q1", text: "Which tool suits a small team?", category: "setup", cohort: "discovery", sortOrder: 0 }, job: { id: "job1", provider: "openai", status: "succeeded", errorMessage: null }, result: { id: "result-1", answerText: "Fixture brand offers a clear setup path.", sources: [{ url: "https://fixture.example/guide", title: "Guide", publisher: null }], requiredAttribution: [], groundingStatus: "grounded", scoreEligible: true, exclusionReason: null, targetMentioned: true, prominence: "lead", sentiment: "positive", ownedDomainCited: true, competitorMentions: [] } }] } });
    if (url.pathname.endsWith("/comparison")) return route.fulfill({ status: 404, json: { error: "No baseline" } });
    if (url.pathname.endsWith("/export")) return route.fulfill({ contentType: "text/csv", headers: { "Content-Disposition": 'attachment; filename="audit.csv"' }, body: "question,answer\nWhich tool?,Fixture brand" });
    return route.fulfill({ json: { run } });
  });
  await page.goto("/fixture-report");
  await expect(page.getByRole("heading", { name: "Question evidence" })).toBeVisible();
  await expect(page.getByText("Which tool suits a small team?", { exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Category" }).locator("option:checked")).toHaveText("All categories");
  await page.getByLabel("Owner", { exact: true }).fill("Test owner");
  await page.getByLabel("Private implementation notes").fill("Updated setup documentation");
  await page.getByRole("button", { name: "Save plan and report details" }).click();
  await expect(page.getByText("Changes saved.", { exact: true })).toBeVisible();
  expect(saved?.actions).toMatchObject({ [actionId]: { owner: "Test owner", notes: "Updated setup documentation" } });
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "CSV", exact: true }).click();
  expect((await download).suggestedFilename()).toBe("audit.csv");
});
