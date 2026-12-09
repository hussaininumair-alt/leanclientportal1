"use client";

import { useEffect } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/states";

export function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorState
      action={
        <Button variant="secondary" size="sm" onClick={reset}>
          <RotateCcw /> Try again
        </Button>
      }
      description={
        error.digest
          ? `We couldn't load this view. If it keeps happening, share reference ${error.digest} with Lean System.`
          : undefined
      }
    />
  );
}

export function RouteLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <Skeleton className="h-6 w-48" />
      <Skeleton className="mt-2 h-4 w-80" />
      <Skeleton className="mt-8 h-[74px] w-full" />
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Skeleton className="h-72 lg:col-span-2" />
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}
