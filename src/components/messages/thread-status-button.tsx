"use client";

import * as React from "react";
import { CircleCheck, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { changeThreadStatus } from "@/lib/actions/messages";

export function ThreadStatusButton({ threadId, resolved }: { threadId: string; resolved: boolean }) {
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const res = await changeThreadStatus(threadId, resolved ? "open" : "resolved");
            setError(res.error);
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" /> : resolved ? <RotateCcw /> : <CircleCheck />}
        {resolved ? "Reopen" : "Mark resolved"}
      </Button>
    </div>
  );
}
