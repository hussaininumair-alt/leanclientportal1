"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { removeFile } from "@/lib/actions/files";

/** Two-step delete for one file row. */
export function FileDeleteButton({ fileId, name }: { fileId: string; name: string }) {
  const router = useRouter();
  const [armed, setArmed] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();

  React.useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);

  return (
    <span className="inline-flex flex-col items-end">
      {armed ? (
        <button
          key="confirm"
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await removeFile(fileId);
              if (res.error) {
                setError(res.error);
                setArmed(false);
              } else router.refresh();
            })
          }
          className="inline-flex h-7 items-center gap-1 rounded-full bg-danger px-2.5 text-2xs font-medium text-white hover:bg-danger/90 disabled:opacity-70"
        >
          {pending ? <Loader2 className="size-3 animate-spin" /> : <Trash2 className="size-3" />} Delete
        </button>
      ) : (
        <button
          key="ask"
          type="button"
          aria-label={`Delete ${name}`}
          title="Delete"
          onClick={() => setArmed(true)}
          className="flex size-7 items-center justify-center rounded-full text-fg-subtle transition-colors hover:bg-danger-soft hover:text-danger"
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
      {error && <span role="alert" className="mt-0.5 max-w-40 text-right text-2xs text-danger">{error}</span>}
    </span>
  );
}
