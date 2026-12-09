"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Check, Loader2, MessageSquareWarning } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { decideApproval, type DecisionState } from "@/app/workspace/approvals/actions";
import { NOTE_MAX_LENGTH } from "@/lib/data/repository";
import { cn } from "@/lib/utils";

type Mode = "idle" | "approved" | "changes_requested";

/**
 * Approve / request changes for one pending approval.
 * Both paths open an inline confirmation: approval is final, and
 * requesting changes needs a note explaining what to change.
 */
export function ApprovalDecision({ approvalId, title }: { approvalId: string; title: string }) {
  const [mode, setMode] = useState<Mode>("idle");
  const [note, setNote] = useState("");
  const [state, action, pending] = useActionState<DecisionState, FormData>(decideApproval, { error: null });
  const noteRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (mode !== "idle") noteRef.current?.focus();
  }, [mode]);

  if (mode === "idle") {
    return (
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={() => setMode("changes_requested")}>
          Request changes
        </Button>
        <Button size="sm" variant="primary" onClick={() => setMode("approved")}>
          <Check /> Approve
        </Button>
      </div>
    );
  }

  const changes = mode === "changes_requested";
  const noteId = `note-${approvalId}`;
  const tooLong = note.length > NOTE_MAX_LENGTH;
  const blocked = pending || tooLong || (changes && !note.trim());

  return (
    <form
      action={action}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !pending) setMode("idle");
      }}
      className="w-full rounded-2xl border border-line bg-surface-subtle p-3.5 lg:w-80"
      aria-label={changes ? `Request changes on ${title}` : `Approve ${title}`}
    >
      <input type="hidden" name="approvalId" value={approvalId} />
      <input type="hidden" name="decision" value={mode} />

      <div className="flex items-center gap-1.5 text-[13px] font-medium text-fg">
        {changes ? <MessageSquareWarning className="size-4 text-danger" /> : <Check className="size-4 text-success" />}
        {changes ? "Request changes" : "Approve this deliverable?"}
      </div>
      <p className="mt-0.5 text-xs text-fg-muted">
        {changes
          ? "Lean System will revise it and send it back for approval."
          : "This signs off the work so the team can proceed. It can't be undone."}
      </p>

      <label htmlFor={noteId} className="sr-only">
        {changes ? "What needs to change" : "Optional note"}
      </label>
      <Textarea
        ref={noteRef}
        id={noteId}
        name="note"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={changes ? "What needs to change?" : "Add a note (optional)"}
        required={changes}
        rows={changes ? 4 : 2}
        aria-invalid={!!state.error || tooLong}
        className="mt-2.5 bg-surface text-[13px]"
        disabled={pending}
      />
      {(tooLong || note.length > NOTE_MAX_LENGTH - 200) && (
        <p className={cn("mt-1 text-right text-2xs tabular", tooLong ? "text-danger" : "text-fg-muted")}>
          {note.length}/{NOTE_MAX_LENGTH}
        </p>
      )}

      {state.error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {state.error}
        </p>
      )}

      <div className="mt-3 flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={() => setMode("idle")} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" size="sm" variant={changes ? "secondary" : "primary"} disabled={blocked}>
          {pending && <Loader2 className="animate-spin" />}
          {changes ? "Send request" : "Confirm approval"}
        </Button>
      </div>
    </form>
  );
}
