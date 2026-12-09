import Link from "next/link";
import { SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/states";

/** In-shell 404. Also used when a record exists but the viewer may not see it — never reveal which. */
export default function NotFound() {
  return (
    <EmptyState
      icon={SearchX}
      title="This page isn't available"
      description="It may have moved, or your account doesn't have access to it."
      action={
        <Button asChild variant="secondary" size="sm">
          <Link href="/workspace">Back to overview</Link>
        </Button>
      }
    />
  );
}
