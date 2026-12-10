"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { formatBytes } from "@/lib/format";
import { ACCEPT_ATTRIBUTE, ALLOWED_DESCRIPTION, allowedMimeType, MAX_FILES_PER_UPLOAD, MAX_UPLOAD_BYTES } from "@/lib/files";
import { finishUpload, startUpload } from "@/lib/actions/files";

type ItemState = "waiting" | "uploading" | "saving" | "done" | "failed";
interface Item {
  key: string;
  file: File;
  state: ItemState;
  progress: number;
  error: string | null;
}

/** PUT the bytes to the signed URL the way supabase-js does, but with progress events. */
function sendToStorage(url: string, apiKey: string | null, file: File, mimeType: string, onProgress: (p: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("cacheControl", "3600");
    // Storage takes the stored type from this part, so give it the checked type.
    body.append("", new Blob([file], { type: mimeType }), file.name);
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("x-upsert", "false");
    if (apiKey) xhr.setRequestHeader("apikey", apiKey);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve();
      let detail = "";
      try {
        detail = JSON.parse(xhr.responseText)?.message ?? "";
      } catch {}
      if (xhr.status === 413 || /size/i.test(detail)) reject(new Error(`${file.name} is larger than 50 MB.`));
      else if (/mime|type/i.test(detail)) reject(new Error(`${file.name} isn't a supported file type.`));
      else reject(new Error("The upload was refused. Please try again."));
    };
    xhr.onerror = () => reject(new Error("The connection dropped during the upload. Please try again."));
    xhr.send(body);
  });
}

export function FileUploader({
  projects,
  defaultProjectId,
  compact = false,
}: {
  /** Projects the viewer can upload to. With one, no project picker is shown. */
  projects: { id: string; name: string }[];
  defaultProjectId?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [projectId, setProjectId] = React.useState(defaultProjectId ?? projects[0]?.id ?? "");
  const [items, setItems] = React.useState<Item[]>([]);
  const [dragging, setDragging] = React.useState(false);
  const busy = items.some((i) => i.state === "uploading" || i.state === "saving" || i.state === "waiting");

  const update = (key: string, patch: Partial<Item>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...patch } : i)));

  const uploadOne = async (item: Item, target: string) => {
    const { file } = item;
    update(item.key, { state: "uploading" });
    try {
      const start = await startUpload({ projectId: target, fileName: file.name, sizeBytes: file.size, mimeType: file.type });
      if (start.error !== null) throw new Error(start.error);
      if (start.uploadUrl) {
        await sendToStorage(start.uploadUrl, start.apiKey, file, start.mimeType, (p) => update(item.key, { progress: p }));
      }
      update(item.key, { state: "saving", progress: 1 });
      const done = await finishUpload({ projectId: target, storagePath: start.storagePath, name: file.name, sizeBytes: file.size, mimeType: start.mimeType });
      if (done.error !== null) throw new Error(done.error);
      update(item.key, { state: "done" });
    } catch (e) {
      update(item.key, { state: "failed", error: e instanceof Error ? e.message : "The upload failed." });
    }
  };

  const addFiles = async (list: FileList | File[]) => {
    const files = Array.from(list).slice(0, MAX_FILES_PER_UPLOAD);
    if (!files.length || !projectId) return;
    const target = projectId;
    const fresh: Item[] = files.map((file, n) => {
      const problem =
        file.size > MAX_UPLOAD_BYTES
          ? `${file.name} is larger than 50 MB.`
          : file.size === 0
            ? `${file.name} is empty.`
            : !allowedMimeType(file.name, file.type)
              ? `${file.name} isn't a supported file type.`
              : null;
      return { key: `${Date.now()}-${n}-${file.name}`, file, state: problem ? "failed" : "waiting", progress: 0, error: problem };
    });
    setItems((prev) => [...prev.filter((i) => i.state !== "done"), ...fresh]);
    // Two at a time keeps slow connections responsive.
    const queue = fresh.filter((i) => i.state === "waiting");
    const worker = async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await uploadOne(next, target);
    };
    await Promise.all([worker(), worker()]);
    router.refresh();
  };

  if (!projects.length) return null;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void addFiles(e.dataTransfer.files);
      }}
      className={cn(
        "rounded-xl border border-dashed transition-colors",
        compact ? "px-4 py-3" : "px-5 py-5",
        dragging ? "border-accent bg-accent/5" : "border-line-strong bg-surface-subtle",
      )}
    >
      <div className={cn("flex flex-col gap-3", !compact && "sm:flex-row sm:items-center sm:justify-between")}>
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-fg-secondary">
            <Upload className="size-4" />
          </span>
          <div className="min-w-0 text-[13px]">
            <p className="font-medium text-fg">Drop files here, or choose them</p>
            <p className="text-xs text-fg-muted">
              Up to 50 MB each · {ALLOWED_DESCRIPTION}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {projects.length > 1 && (
            <div className="w-52">
              <Select aria-label="Project" value={projectId} onChange={(e) => setProjectId(e.target.value)} disabled={busy} className="h-9">
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <Button type="button" variant="primary" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Upload />} Choose files
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT_ATTRIBUTE}
            className="sr-only"
            tabIndex={-1}
            aria-label="Choose files to upload"
            onChange={(e) => {
              if (e.target.files) void addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {items.length > 0 && (
        <ul className="mt-3 space-y-1.5" aria-live="polite">
          {items.map((i) => (
            <li key={i.key} className="rounded-lg border border-line bg-surface px-3 py-2 text-[13px]">
              <div className="flex items-center gap-2">
                {i.state === "done" ? (
                  <CheckCircle2 className="size-4 shrink-0 text-success" />
                ) : i.state === "failed" ? (
                  <AlertCircle className="size-4 shrink-0 text-danger" />
                ) : (
                  <Loader2 className="size-4 shrink-0 animate-spin text-fg-muted" />
                )}
                <span className="min-w-0 flex-1 truncate text-fg">{i.file.name}</span>
                <span className="tabular shrink-0 text-xs text-fg-muted">
                  {i.state === "uploading"
                    ? `${Math.round(i.progress * 100)}%`
                    : i.state === "saving"
                      ? "Saving…"
                      : i.state === "waiting"
                        ? "Waiting"
                        : i.state === "done"
                          ? "Uploaded"
                          : formatBytes(i.file.size)}
                </span>
                {(i.state === "done" || i.state === "failed") && (
                  <button
                    type="button"
                    aria-label={`Dismiss ${i.file.name}`}
                    onClick={() => setItems((l) => l.filter((x) => x.key !== i.key))}
                    className="text-fg-subtle hover:text-fg"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              {i.state === "uploading" && (
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-paper-2">
                  <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${Math.max(2, i.progress * 100)}%` }} />
                </div>
              )}
              {i.error && <p className="mt-1 text-xs text-danger">{i.error}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
