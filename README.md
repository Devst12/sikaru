# Sikaru

Sikaru is a classroom-friendly learning app for young children. It includes visual math activities, puzzles, and tracing practice.

## Run locally

```powershell
npm install
npm run dev
```

Open `http://localhost:3000`.

## Activities

- **Math:** counting, addition, subtraction, multiplication, and division, shown with objects, number lines, ten frames, part-whole bars, arrays, and stories. Teachers or students can enter operands from 1 to 20. Answers are limited to whole numbers up to 100; division must divide evenly.
- **Puzzles:** matching, shape levels, and a picture puzzle.
- **Tracing:** guided stroke practice for shapes, numbers, and letters.

Math uses Look and Answer steps. Counting accepts a custom target from 1 to 20. Progress stars stay in the browser on the current device. Activity content is bundled with the app; it does not need a database or environment variables.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Build the production app |
| `npm run start` | Start the production app |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript types |
| `npm run test` | Run unit tests |
| `npm run docs:readme` | Regenerate `README.docx` |

## Project guides

- [Learner and teacher guide](docs/USER_GUIDE.md)
- [Development guide](docs/DEVELOPMENT.md)

The Word version of this overview is [README.docx](README.docx).
