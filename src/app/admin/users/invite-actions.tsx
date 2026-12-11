"use client";

import * as React from "react";
import { Check, ChevronDown, Copy, Link2, Loader2, Mail, RotateCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cancelInvite, resendInvite } from "./actions";

type Notice = { tone: "success" | "error"; text: string } | null;

/** Resend or cancel a pending invitation, from its row in the Users table. */
export function InviteActions({ userId, name, email, demo }: { userId: string; name: string; email: string; demo: boolean }) {
  const [pending, start] = React.useTransition();
  const [busy, setBusy] = React.useState<"email" | "link" | "cancel" | null>(null);
  const [armed, setArmed] = React.useState(false);
  const [notice, setNotice] = React.useState<Notice>(null);
  const [link, setLink] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 5000);
    return () => clearTimeout(t);
  }, [armed]);

  const resend = (delivery: "email" | "link") => {
    setBusy(delivery);
    setNotice(null);
    start(async () => {
      const res = await resendInvite(userId, delivery);
      setBusy(null);
      if (res.error) return setNotice({ tone: "error", text: res.error });
      if (res.link) {
        setLink(res.link);
        setCopied(false);
      } else {
        setNotice({
          tone: "success",
          text: demo ? "Demo mode sends nothing, but the invitation date was updated." : `Invitation emailed to ${email}.`,
        });
      }
    });
  };

  const cancel = () => {
    setBusy("cancel");
    setNotice(null);
    start(async () => {
      const res = await cancelInvite(userId);
      setBusy(null);
      setArmed(false);
      if (res.error) setNotice({ tone: "error", text: res.error });
      // On success the row disappears when the page refreshes.
    });
  };

  const copy = async () => {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex items-center justify-end gap-1.5">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" disabled={pending} aria-label={`Resend invitation to ${name}`}>
              {busy === "email" || busy === "link" ? <Loader2 className="animate-spin" /> : <RotateCw />}
              Resend
              <ChevronDown className="opacity-60" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuItem onSelect={() => resend("email")}>
              <Mail /> Send the email again
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => resend("link")}>
              <Link2 /> Create a new link
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        {armed ? (
          <Button key="confirm" size="sm" variant="danger" disabled={pending} onClick={cancel}>
            {busy === "cancel" ? <Loader2 className="animate-spin" /> : <X />} Cancel invite?
          </Button>
        ) : (
          <Button
            key="ask"
            size="sm"
            variant="ghost"
            className="text-danger hover:text-danger"
            disabled={pending}
            onClick={() => setArmed(true)}
            aria-label={`Cancel invitation for ${name}`}
          >
            <X /> Cancel
          </Button>
        )}
      </div>
      {notice && (
        <p role={notice.tone === "error" ? "alert" : "status"} className={notice.tone === "error" ? "max-w-72 text-right text-xs text-danger" : "max-w-72 text-right text-xs text-success"}>
          {notice.text}
        </p>
      )}

      {link && (
        <div
          role="dialog"
          aria-label={`New invitation link for ${name}`}
          className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-xl rounded-2xl border border-line bg-surface p-5 text-left shadow-lg"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-medium text-fg">New link for {name}</h2>
              <p className="mt-1 text-[13px] text-fg-muted">Send it to {email}. Earlier links no longer work.</p>
            </div>
            <Button size="icon-sm" variant="ghost" onClick={() => setLink(null)} aria-label="Close">
              <X />
            </Button>
          </div>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Input readOnly value={link} onFocus={(e) => e.currentTarget.select()} className="tabular text-xs" aria-label="Invitation link" />
            <Button type="button" variant="primary" onClick={copy} className="h-10 shrink-0">
              {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
          <p className="mt-2 text-xs text-fg-muted">Keep it private: anyone with the link can claim this account until it&apos;s used.</p>
        </div>
      )}
    </div>
  );
}
