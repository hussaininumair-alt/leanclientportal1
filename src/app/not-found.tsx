import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-xs text-fg-muted">404</p>
      <h1 className="mt-2 text-lg font-semibold">This page isn&apos;t available</h1>
      <p className="mt-1 max-w-sm text-[13px] text-fg-muted">
        It may have moved, or your account doesn&apos;t have access to it.
      </p>
      <Button asChild variant="secondary" className="mt-5">
        <Link href="/">Back to Lean Workspace</Link>
      </Button>
    </div>
  );
}
