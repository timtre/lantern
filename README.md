# Lantern

Chat with an LLM over a document collection. The model can search document chunks, read the context around a chunk, and read a document's table of contents.

## Requirements

- Node 24 (`nvm use`)
- pnpm via Corepack (`corepack enable`)

## Getting started

```sh
pnpm install
pnpm dev
```

The web app runs on http://localhost:3001.

## Layout

| Path                         | What                                     |
| ---------------------------- | ---------------------------------------- |
| `apps/web`                   | Next.js app (App Router, Tailwind)       |
| `packages/ui`                | Shared React components                  |
| `packages/eslint-config`     | Shared ESLint flat configs               |
| `packages/typescript-config` | Shared `tsconfig` bases                  |
| `packages/tailwind-config`   | Shared Tailwind theme and PostCSS config |

## Scripts

| Command             | What                           |
| ------------------- | ------------------------------ |
| `pnpm dev`          | Start all apps in dev mode     |
| `pnpm build`        | Build everything               |
| `pnpm lint`         | Run ESLint                     |
| `pnpm check-types`  | Run TypeScript checks          |
| `pnpm format`       | Format all files with Prettier |
| `pnpm format:check` | Check formatting (CI)          |
