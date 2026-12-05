# Letterwise

Practice recognizing Eastern Armenian, Russian Cyrillic, and starter Chinese characters. Guests can practice and save progress in their browser. Google sign-in adds progress sync through the API.

The Nx workspace contains an Angular 21 app in `apps/web`, a NestJS API in `apps/api`, and shared curriculum and progress code in `libs`.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npx nx serve web
```

Open http://localhost:4200 and choose Armenian for the full lesson path. Guest practice works without the API. To run the API locally, use `npx nx serve api`. See [AGENTS.md](AGENTS.md) for Supabase configuration.

## Check or explore the code

- Tests · `CI=true npx nx run-many -t test` (Vitest and Jest)
- Builds · `npx nx run-many -t build`
- [Code walkthrough and five live-coding ideas](docs/WALKTHROUGH.md)
