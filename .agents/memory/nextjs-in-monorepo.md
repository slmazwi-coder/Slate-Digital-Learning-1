---
name: Next.js artifact in pnpm monorepo
description: How to add a Next.js 15 app as a registered artifact when no Next.js template exists in createArtifact.
---

## The Rule

Next.js is not a supported `createArtifact` type. To add a Next.js app as a properly registered artifact:

1. Write all Next.js files into `artifacts/<slug>/` manually.
2. Call `createArtifact({ artifactType: "react-vite", slug: "<slug>", ... })` — this scaffolds a Vite app at that path **only if the directory does not already exist**. So write files first into a temp directory (`artifacts/<slug>-next/`), then call `createArtifact`, then copy your files over the scaffold.
3. The scaffold creates a valid `artifact.toml` with a real port assignment and `integratedSkills`. Use `verifyAndReplaceArtifactToml` to update the toml — but you **must preserve `integratedSkills`** or it will error with `ARTIFACT_EDITING_ERROR: cannot change integratedSkills`.
4. Remove Vite-specific scaffold files: `vite.config.ts`, `index.html`, `components.json`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/pages/`, `src/hooks/`.
5. The dev command `pnpm --filter @workspace/<slug> run dev` works for Next.js as long as the package.json script is `next dev -H 0.0.0.0 -p ${PORT:-3000}` — the workflow injects `PORT`.

**Why:** `createArtifact` handles port allocation, workflow registration, and proxy routing. Skipping it means the artifact is invisible to the platform.

## Tailwind v4 with Next.js

- Install `@tailwindcss/postcss` (not `@tailwindcss/vite`) as devDependency.
- `postcss.config.mjs`: `{ plugins: { '@tailwindcss/postcss': {} } }`.
- `globals.css`: `@import "tailwindcss";` then `@variant dark (&:where(.dark, .dark *));` for class-based dark mode.
- No `tailwind.config.ts` needed — configure via `@theme {}` in CSS.

## Supabase SSR with Next.js 15

- Use `@supabase/ssr` package.
- `createBrowserClient` for client components, `createServerClient` with `cookies()` for server components.
- Middleware must gracefully handle missing env vars (return `NextResponse.next()` if URL/key absent) — otherwise the app crashes before Supabase is configured.
- Auth callback route at `app/api/auth/callback/route.ts` exchanges code for session.
