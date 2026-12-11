"use client";

import * as React from "react";
import { useActionState } from "react";
import { Loader2, SendHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FormError, valueOf } from "@/components/shared/form";
import { sendReply, type ReplyState } from "@/lib/actions/messages";

export function ReplyForm({ threadId, placeholder, note }: { threadId: string; placeholder: string; note?: React.ReactNode }) {
  const [state, action, pending] = useActionState<ReplyState, FormData>(sendReply, { error: null });
  const formRef = React.useRef<HTMLFormElement>(null);
  const error = state.fieldErrors?.body;

  // Clear the box after each successful send.
  React.useEffect(() => {
    if (state.sentAt) {
      formRef.current?.reset();
      document.getElementById("latest")?.scrollIntoView({ block: "end", behavior: "smooth" });
    }
  }, [state.sentAt]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      <input type="hidden" name="threadId" value={threadId} />
      <label htmlFor="body" className="sr-only">
        Reply
      </label>
      <Textarea
        id="body"
        name="body"
        rows={4}
        required
        maxLength={10000}
        placeholder={placeholder}
        defaultValue={state.sentAt ? "" : valueOf(state, "body")}
        key={state.sentAt ?? "draft"}
        aria-invalid={!!error}
        aria-describedby={error ? "body-error" : undefined}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            formRef.current?.requestSubmit();
          }
        }}
      />
      {error && (
        <p id="body-error" className="text-xs text-danger">
          {error}
        </p>
      )}
      <FormError message={state.error} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-fg-muted">{note ?? "Ctrl + Enter to send"}</p>
        <Button type="submit" variant="primary" disabled={pending} className="self-end">
          {pending ? <Loader2 className="animate-spin" /> : <SendHorizontal />}
          Send
        </Button>
      </div>
    </form>
  );
}
