import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, FlaskConical } from "lucide-react";
import { isDemoMode } from "@/lib/env";
import { getSession } from "@/lib/auth/session";
import { homePathFor, isInternalRole, ROLE_LABELS } from "@/lib/auth/permissions";
import { Avatar } from "@/components/ui/avatar";
import { Wordmark } from "@/components/layout/logo";
import { LoginForm } from "./login-form";
import { FragmentForwarder } from "./fragment-forwarder";
import { signInAsDemoPersona } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const session = await getSession();
  // In demo mode, the login page doubles as the persona switcher.
  if (session && !isDemoMode) redirect(homePathFor(session.user.role));

  const personas = isDemoMode ? (await import("@/lib/data/demo-repository")).listDemoPersonas() : [];

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      {/* Brand panel: ink, the only dark surface */}
      <aside className="hidden flex-col justify-between bg-ink p-12 text-paper lg:flex">
        <Wordmark className="self-start" />
        <div className="max-w-xl">
          <p className="text-[40px] font-medium leading-[1.04] tracking-[-0.035em]">
            Every project and approval,
            <br />
            <span className="text-faint">in one </span>
            <span className="serif-accent text-[44px]">place.</span>
          </p>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-faint">
            The private workspace for Lean System clients and the team running their ads, pages and follow-up.
          </p>
        </div>
        <p className="text-xs text-faint">© {new Date().getFullYear()} Lean System</p>
      </aside>

      <FragmentForwarder />
      {/* Form */}
      <main className="flex items-center justify-center bg-paper px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden">
            <Wordmark className="text-ink" />
          </div>
          <h1 className="text-[32px] font-medium leading-tight tracking-[-0.025em]">Sign in</h1>
          <p className="mt-2 text-[15px] text-fg-secondary">Use the email address your Lean System invitation was sent to.</p>

          <div className="mt-7">
            <LoginForm next={next ?? ""} disabled={isDemoMode} />
          </div>

          {isDemoMode && (
            <div className="mt-8">
              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-warning">
                <FlaskConical className="size-3.5" />
                Demonstration mode — continue as a sample user
              </div>
              <ul className="overflow-hidden rounded-2xl border border-line bg-surface">
                {personas.map((p) => (
                  <li key={p.id} className="border-b border-line-subtle last:border-0">
                    <form action={signInAsDemoPersona}>
                      <input type="hidden" name="userId" value={p.id} />
                      <button type="submit" className="group flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-surface-subtle">
                        <Avatar name={p.fullName} size="md" className="size-7" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-fg">{p.fullName}</span>
                          <span className="block truncate text-xs text-fg-muted">
                            {ROLE_LABELS[p.role]} · {isInternalRole(p.role) ? "Lean administration" : "Client workspace"}
                          </span>
                        </span>
                        <ArrowRight className="size-3.5 text-fg-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-fg" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
