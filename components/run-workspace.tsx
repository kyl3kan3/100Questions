"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionProgress } from "@/lib/db/schema";

type Workspace = {
  actions: Record<string, ActionProgress>;
  brandName: string;
  reportNote: string;
};

type Payload = {
  workspace: Workspace;
  questions: Array<{ id: string; text: string; cohort: string }>;
  actions: Array<{ id: string; title: string; action: string }>;
  waiting: boolean;
  active: boolean;
};

const emptyAction: ActionProgress = {
  owner: "",
  status: "todo",
  notes: "",
  implementedAt: "",
};

export function RunWorkspace({
  runId,
  archived = false,
  reviewOnly = false,
}: {
  runId: string;
  archived?: boolean;
  reviewOnly?: boolean;
}) {
  const [data, setData] = useState<Payload | null>(null);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [share, setShare] = useState("");
  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function load() {
      try {
        const response = await fetch(`/api/runs/${runId}/workspace`);
        if (!response.ok) throw new Error("Workspace could not be loaded.");
        const next: Payload = await response.json();
        if (disposed) return;
        setMessage("");
        setData(next);
        setWorkspace(next.workspace);
      } catch {
        if (!disposed) {
          setMessage("Could not load your workspace. Retrying shortly.");
          timer = setTimeout(load, 10000);
        }
      }
    }
    void load();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [runId]);
  async function save(approveQuestions = false) {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/runs/${runId}/workspace`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(approveQuestions ? { approveQuestions: true } : workspace),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMessage(
        approveQuestions
          ? "Questions approved. Provider execution will begin shortly."
          : "Changes saved.",
      );
      if (approveQuestions) {
        setData((current) => (current ? { ...current, waiting: false } : current));
      } else if (workspace) {
        setData((current) => (current ? { ...current, workspace } : current));
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save.");
    } finally {
      setPending(false);
    }
  }
  async function sharing(revoke = false) {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/runs/${runId}/share`, {
        method: revoke ? "DELETE" : "POST",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setShare(result.path ? new URL(result.path, window.location.origin).href : "");
      setMessage(
        revoke
          ? "All report links revoked."
          : `Link created. Previous links were revoked. This link expires ${new Date(result.expiresAt).toLocaleString()}.`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sharing unavailable.");
    } finally {
      setPending(false);
    }
  }
  function updateAction(id: string, patch: Partial<ActionProgress>) {
    setWorkspace((current) =>
      current
        ? {
            ...current,
            actions: {
              ...current.actions,
              [id]: { ...emptyAction, ...current.actions[id], ...patch },
            },
          }
        : current,
    );
  }
  const unsaved = data && workspace !== data.workspace;
  return (
    <section className="my-6 space-y-5" aria-label="Benchmark workspace">
      {data?.waiting && (
        <div className="rounded-2xl border border-accent/20 bg-tint p-6">
          <h2 className="text-xl font-semibold">Review your frozen questions</h2>
          <p className="my-3 text-sm text-slate-700">
            Review these {data.questions.length} questions before we send them to providers.
            Reruns will use the same set. You have 30 minutes to approve. Cancel before provider
            work begins to release your credit.
          </p>
          {data.questions.length ? (
            <>
              <ol className="max-h-96 list-decimal space-y-3 overflow-auto pl-6">
                {data.questions.map((q) => (
                  <li key={q.id}>
                    {q.text}
                    <span className="ml-2 text-xs text-muted">{q.cohort}</span>
                  </li>
                ))}
              </ol>
              <Button className="mt-5" disabled={pending} onClick={() => void save(true)}>
                Approve questions and continue
              </Button>
            </>
          ) : (
            <p>Generating questions…</p>
          )}
        </div>
      )}
      {archived && data && data.questions.length > 0 && (
        <details className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6">
          <summary className="cursor-pointer text-lg font-semibold">
            Frozen questions ({data.questions.length})
          </summary>
          <ol className="mt-4 list-decimal space-y-3 pl-6 text-sm leading-6 text-slate-700">
            {data.questions.map((question) => (
              <li key={question.id}>
                {question.text} <span className="text-xs text-muted">{question.cohort}</span>
              </li>
            ))}
          </ol>
        </details>
      )}
      {!reviewOnly && data && !data.active && workspace && (
        <details className="rounded-3xl border border-line bg-white p-5 shadow-sm sm:p-6" open>
          <summary className="cursor-pointer text-xl font-semibold">
            Implementation plan and client report
          </summary>
          <p className="my-4 text-sm text-muted">
            Track changes here, then rerun the exact questions to compare directional movement.
            Internal owners and notes are private.
          </p>
          {data.actions.map((action) => {
            const progress = {
              ...emptyAction,
              ...workspace.actions[action.id],
            };
            return (
              <fieldset
                className="my-5 min-w-0 rounded-2xl border border-line bg-background p-4"
                key={action.id}
              >
                <legend className="max-w-full px-2 font-medium wrap-anywhere">
                  {action.title}
                </legend>
                {archived && (
                  <p className="mb-4 text-sm leading-6 text-slate-700">{action.action}</p>
                )}
                <div className="grid gap-4 [&_label]:mb-2 sm:grid-cols-3">
                  <div>
                    <Label htmlFor={`owner-${action.id}`}>Owner</Label>
                    <Input
                      id={`owner-${action.id}`}
                      value={progress.owner}
                      maxLength={120}
                      onChange={(e) => updateAction(action.id, { owner: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor={`status-${action.id}`}>Status</Label>
                    <select
                      id={`status-${action.id}`}
                      className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-ink shadow-xs focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 sm:text-sm"
                      value={progress.status}
                      onChange={(e) =>
                        updateAction(action.id, {
                          status: e.target.value as ActionProgress["status"],
                        })
                      }
                    >
                      <option value="todo">To do</option>
                      <option value="doing">In progress</option>
                      <option value="done">Implemented</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor={`date-${action.id}`}>Implementation date</Label>
                    <Input
                      id={`date-${action.id}`}
                      type="date"
                      value={progress.implementedAt}
                      onChange={(e) =>
                        updateAction(action.id, {
                          implementedAt: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>
                <Label htmlFor={`notes-${action.id}`} className="mt-4 mb-2 block">
                  Private implementation notes
                </Label>
                <Textarea
                  id={`notes-${action.id}`}
                  maxLength={2000}
                  value={progress.notes}
                  onChange={(e) => updateAction(action.id, { notes: e.target.value })}
                />
              </fieldset>
            );
          })}
          <div className="space-y-3">
            <Label htmlFor="report-brand">
              Prepared by ({archived ? "shared report" : "PDF and shared report"})
            </Label>
            <Input
              id="report-brand"
              placeholder="Your agency or team"
              maxLength={120}
              value={workspace.brandName}
              onChange={(e) => setWorkspace({ ...workspace, brandName: e.target.value })}
            />
            <Label htmlFor="report-note">Client-facing report note</Label>
            <Textarea
              id="report-note"
              maxLength={2000}
              value={workspace.reportNote}
              onChange={(e) => setWorkspace({ ...workspace, reportNote: e.target.value })}
            />
            <Button disabled={pending} onClick={() => void save()}>
              Save plan and report details
            </Button>
          </div>
          <div className="mt-6 border-t border-line pt-5">
            <p className="mb-3 text-sm text-muted">
              Anyone with a private link can read the summary scores and recommended actions for
              up to seven days. Save report details before creating a link. Raw answers and
              internal notes stay private.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                disabled={pending || Boolean(unsaved)}
                variant="outline"
                onClick={() => void sharing()}
              >
                Create private summary link
              </Button>
              <Button disabled={pending} variant="outline" onClick={() => void sharing(true)}>
                Revoke all links
              </Button>
            </div>
            {share && (
              <>
                <Label htmlFor="share-url" className="mt-3 block">
                  Copy this private link
                </Label>
                <Input
                  id="share-url"
                  value={share}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
              </>
            )}
          </div>
        </details>
      )}
      {message && (
        <p role="status" className="text-sm text-slate-700">
          {message}
        </p>
      )}
    </section>
  );
}
