import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArrowRight, FlaskConical } from "lucide-react";
import { isDemoMode } from "@/lib/env";
import { getSession } from "@/lib/auth/session";
import { homePathFor, isInternalRole, ROLE_LABELS } from "@/lib/auth/permissions";
import { Avatar } from "@/components/ui/avatar";
import { LogoMark } from "@/components/layout/logo";
import { LoginForm } from "./login-form";
import { signInAsDemoPersona } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const session = await getSession();
  // In demo mode, the login page doubles as the persona switcher.
  if (session && !isDemoMode) redirect(homePathFor(session.user.role));

  const personas = isDemoMode ? (await import("@/lib/data/demo-repository")).listDemoPersonas() : [];

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-10 text-sidebar-fg lg:flex">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-sm font-semibold text-white">Lean Workspace</span>
        </div>
        <div className="max-w-md">
          <p className="text-[26px] font-semibold leading-tight tracking-tight text-white">
            Every project, approval and conversation — in one place.
          </p>
          <p className="mt-3 text-sm text-sidebar-fg-muted">
            The private workspace for Lean System clients and the team delivering their growth systems.
          </p>
        </div>
        <p className="text-xs text-sidebar-fg-muted">© {new Date().getFullYear()} Lean System</p>
        {/* subtle grid texture */}
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(to_right,#fff_1px,transparent_1px),linear-gradient(to_bottom,#fff_1px,transparent_1px)] [background-size:48px_48px] [mask-image:radial-gradient(ellipse_at_70%_40%,black,transparent_70%)]" />
      </aside>

      {/* Form */}
      <main className="flex items-center justify-center bg-surface px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <LogoMark onDark={false} />
            <span className="text-sm font-semibold">Lean Workspace</span>
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
          <p className="mt-1 text-[13px] text-fg-muted">Use the email address your Lean System invitation was sent to.</p>

          <div className="mt-7">
            <LoginForm next={next ?? ""} disabled={isDemoMode} />
          </div>

          {isDemoMode && (
            <div className="mt-8">
              <div className="mb-3 flex items-center gap-2 text-xs font-medium text-[#7a4a0b]">
                <FlaskConical className="size-3.5" />
                Demonstration mode — continue as a sample user
              </div>
              <ul className="overflow-hidden rounded-lg border border-line">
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
