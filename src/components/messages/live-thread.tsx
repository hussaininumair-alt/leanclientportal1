"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { markRead } from "@/lib/actions/messages";

/**
 * Keeps a messages page current.
 * - With `threadId`: marks the thread read when it was opened unread, and
 *   when someone else posts while it's open.
 * - `live`: listens for new messages over Supabase Realtime (RLS applies,
 *   so only messages the viewer may read arrive). Off in demo mode.
 */
export function LiveThread({
  threadId,
  viewerId,
  unread = false,
  live,
}: {
  threadId?: string;
  viewerId: string;
  unread?: boolean;
  live: boolean;
}) {
  const router = useRouter();

  React.useEffect(() => {
    if (threadId && unread) void markRead(threadId);
  }, [threadId, unread]);

  React.useEffect(() => {
    if (!live) return;
    const supabase = createSupabaseBrowserClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;
    void (async () => {
      // Join as the signed-in user so Realtime applies their RLS, not the anonymous role's.
      const { data } = await supabase.auth.getSession();
      if (cancelled || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      if (cancelled) return;
      channel = supabase
        .channel(threadId ? `thread:${threadId}` : "threads")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "messages", ...(threadId ? { filter: `thread_id=eq.${threadId}` } : {}) },
          (payload) => {
            if ((payload.new as { author_id?: string }).author_id === viewerId) return;
            clearTimeout(timer);
            timer = setTimeout(() => {
              if (threadId) void markRead(threadId).then(() => router.refresh());
              else router.refresh();
            }, 250);
          },
        )
        .subscribe();
    })();
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [live, threadId, viewerId, router]);

  return null;
}
