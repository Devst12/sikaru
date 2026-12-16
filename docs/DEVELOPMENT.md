# Development guide

## Requirements

- Node.js and npm
- No database or environment file is needed

## Setup

```powershell
npm install
npm run dev
```

The app runs at `http://localhost:3000`.

## Useful commands

```powershell
npm run lint
npm run typecheck
npm run test
npm run build
npm run start
npm run docs:readme
```

## Source map

- `app/page.tsx`: home page and activity links
- `app/math/`: math and counting screens
- `app/puzzles/`: puzzle activities
- `app/trace/`: tracing practice
- `app/engine/`: shared tracing and local progress logic
- `content/`: bundled activity content
- `public/`: static images, icons, and offline assets

## Content and storage

The app serves its content from files bundled in `content/` and `app/`. Learner progress uses browser local storage. There is no database connection, content API, account service, or cloud sync in the current implementation.

## Math input limits

The arithmetic activity accepts positive whole-number operands from 1 through 20. Results must be whole numbers no greater than 100. Division inputs must divide evenly. Counting targets range from 1 through 20. Visual representations update from the active values.
