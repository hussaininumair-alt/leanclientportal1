# Lean Workspace

Private client portal and internal project management for **Lean System**.
This is a standalone application. It does not touch the public Lean System website. Deploy it to its own Vercel project and subdomain, for example `app.` or `workspace.`.

| Interface | Route | Who |
|---|---|---|
| Client workspace | `/workspace` | Client Admin, Client Member |
| Lean administration | `/admin` | Super Admin, Project Manager, Team Member |

Both interfaces share one backend: Supabase Postgres, Auth, Storage and Realtime.

## Status: Phase 1 (foundation)

Brand: Lean System brand kit v1 (paper, ink, Lean orange; Geist with an Instrument Serif accent word; the LEAN wordmark). Tokens live in `src/app/globals.css`; logos in `public/brand` and `src/components/layout/logo.tsx`.

Done:
- Architecture, folder structure, typed domain model and repository layer
- Design tokens, UI primitives and responsive app shell for both interfaces
- Every navigation destination in the brief, rendered against demo data
- Supabase schema with Row Level Security, storage policies, the approval RPC and the Realtime publication
- Auth flow (Supabase password sign-in) and route protection

Live:
- **Approvals.** Client Admins approve or request changes (a note is required) from Approvals and the client Overview. A Server Action runs `public.decide_approval()`, which checks role, organization and state, updates the deliverable, writes the activity log and notifies the requester and the project lead. Client Members see the approvals read-only.

Not done yet. These controls are visible but **disabled** on purpose:
- File upload and download (Supabase Storage signed URLs)
- Sending messages (Realtime)
- Creating projects and organizations, inviting users, saving settings

## Getting started

```bash
npm install
cp .env.example .env.local   # LEAN_DATA_SOURCE=demo by default
npm run dev
```

In demo mode the sign-in page lists sample personas (client admin, client member, super admin, PM, team member). A banner on every page shows that the data is for demonstration only.

### Supabase project

| | |
|---|---|
| Project | `lean-workspace` (ref `vlrmdlzxuwilaavviilo`), organization "lean Org", region `ap-south-1` (Mumbai) |
| URL | `https://vlrmdlzxuwilaavviilo.supabase.co` |
| Migrations applied | `20261209000000_initial_schema`, `20261209000100_private_auth_helpers`, `20261209000200_approval_decision_notifications` |

To use it, set `LEAN_DATA_SOURCE=supabase` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Copy the publishable key from Dashboard → Project Settings → API Keys. It is safe to expose.

**Create the first Super Admin.** New users start as `invited`, with no access, until a Super Admin activates them.
1. Dashboard → Authentication → Users → *Add user*. Tick "Auto confirm user".
2. In the SQL editor, run:
   ```sql
   update public.profiles
      set role = 'super_admin', status = 'active', full_name = 'Your Name'
    where email = 'you@your-domain';
   ```

**Recommended Auth settings (Dashboard):**
- Turn off *Allow new users to sign up*. People should only join by invitation. Self sign-ups can't see anything, but they still create rows.
- Set the Site URL to the app's deployed domain.

To regenerate types after a schema change, run `npx supabase gen types typescript --project-id vlrmdlzxuwilaavviilo`. The app's row types in `src/types/database.ts` currently match the live schema.

The app **refuses to start** with `LEAN_DATA_SOURCE=demo` on the Vercel production environment. If the variable is unset there, production defaults to `supabase`; the build then fails with a message naming any missing Supabase variable.

## Architecture

```
src/
  app/
    login/                 sign-in + server actions (password, demo persona, sign-out)
    workspace/             CLIENT WORKSPACE: layout gates on client roles
    admin/                 LEAN ADMINISTRATION: layout gates on internal roles
  components/
    ui/                    shadcn-style primitives (button, badge, table, sheet, dropdown…)
    layout/                app shell, sidebar, page header, demo banner, route states
    shared/                panel, status badges, empty/error states, metrics, due dates
    domain/                project/task/approval/deliverable/file/feed/timeline views
  config/navigation.ts     both navigation trees, each item gated by a capability
  lib/
    auth/permissions.ts    role → capability matrix (UI decisions)
    auth/session.ts        getSession / requireArea / requireCapability (server-only)
    data/repository.ts     WorkspaceRepository: the only data contract pages use
    data/supabase-repository.ts   live implementation; RLS does the filtering
    data/demo-repository.ts       demo implementation that mirrors the RLS rules
    data/mappers.ts        snake_case rows → camelCase domain types
    supabase/              server, browser and service-role clients
    env.ts                 validated server env + production guard
  demo/fixtures.ts         DEMONSTRATION DATA ONLY, loaded lazily in demo mode
  types/                   domain.ts (app model), database.ts (DB schema types)
  proxy.ts                 session refresh + unauthenticated redirect
supabase/migrations/       schema, RLS policies, functions, storage, realtime
```

### Security model

Permissions are enforced in three layers. The database is the one that counts.

1. **Postgres RLS**, the source of truth. Every table has RLS enabled.
   - Client users see only rows belonging to their own organization.
   - Internal tasks (`client_visible = false`), draft deliverables and deliverables in internal review are never returned to client roles.
   - Team members see only projects they are assigned to.
   - Clients cannot update approvals directly. `decide_approval()` checks role, organization and state.
   - The helpers the policies use (`is_manager`, `can_view_project`, …) live in a `private` schema that the API doesn't expose.
   - A trigger stops users from changing their own role, organization or status.
   - Storage objects live under `{org_id}/{project_id}/…`, and their policies use the same project checks.
2. **Server gates.** `requireArea()` and `requireCapability()` run in layouts and pages. A record the viewer can't see returns 404, never 403, so the app doesn't reveal that it exists.
3. **UI.** Navigation and actions are hidden by capability.

Secrets: only `NEXT_PUBLIC_SUPABASE_URL` and the publishable key reach the browser. `SUPABASE_SECRET_KEY` is only read in `server-only` modules.

### Design system

Tokens are defined in `src/app/globals.css`:
- Colours: navy scale, surfaces, text, lines, one accent and muted status colours.
- Radius: 6px.
- Shadows: four restrained levels.

Components use semantic utilities (`bg-surface`, `text-fg-muted`, `border-line`) and never raw hex. Typography is Geist at 13–14px for an information-dense, Linear-like feel.

## Scripts

`npm run dev` · `npm run build` · `npm run lint` · `npm run typecheck`
