import fs from "node:fs/promises";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

const heading = (text, level = HeadingLevel.HEADING_1) => new Paragraph({ text, heading: level, spacing: { before: 240, after: 100 } });
const body = (text) => new Paragraph({ text, spacing: { after: 100 }, style: "BodyText" });
const bullet = (text) => new Paragraph({
  children: [new TextRun({ text: `•  ${text}` })],
  spacing: { after: 70 },
});

const document = new Document({
  creator: "Sikaru",
  title: "Sikaru README",
  description: "Project overview and setup guide",
  styles: {
    default: {
      document: {
        run: { font: "Aptos", size: 22, color: "26334D" },
        paragraph: { spacing: { line: 300 } },
      },
      heading1: { run: { font: "Aptos Display", size: 30, bold: true, color: "315DCE" } },
      heading2: { run: { font: "Aptos Display", size: 24, bold: true, color: "315DCE" } },
      title: { run: { font: "Aptos Display", size: 40, bold: true, color: "26334D" } },
    },
  },
  sections: [{
    properties: { page: { margin: { top: 900, right: 1000, bottom: 900, left: 1000 } } },
    children: [
      new Paragraph({ text: "Sikaru", heading: HeadingLevel.TITLE, spacing: { after: 100 } }),
      new Paragraph({ text: "A classroom-friendly learning app for young children.", spacing: { after: 240 } }),
      heading("Activities"),
      bullet("Math: counting, addition, subtraction, multiplication, and division with objects, number lines, ten frames, part-whole bars, arrays, and stories."),
      bullet("Puzzles: matching, shape levels, and a picture puzzle."),
      bullet("Tracing: guided practice for shapes, numbers, and letters."),
      body("Math has Look and Answer steps. Teachers and students can enter operands from 1 to 20. Answers are whole numbers up to 100; division must divide evenly. Counting targets range from 1 to 20."),
      heading("Run locally"),
      body("Install Node.js and npm, then run these commands from the project folder:"),
      new Paragraph({ children: [new TextRun({ text: "npm install", font: "Consolas", size: 20 })], spacing: { after: 55 } }),
      new Paragraph({ children: [new TextRun({ text: "npm run dev", font: "Consolas", size: 20 })], spacing: { after: 55 } }),
      new Paragraph({ children: [new TextRun({ text: "Open http://localhost:3000", font: "Consolas", size: 20 })], spacing: { after: 140 } }),
      heading("Commands"),
      bullet("npm run dev — start the development server"),
      bullet("npm run build — build the production app"),
      bullet("npm run start — start the production app"),
      bullet("npm run lint — run ESLint"),
      bullet("npm run typecheck — check TypeScript types"),
      bullet("npm run test — run unit tests"),
      bullet("npm run docs:readme — regenerate this Word document"),
      heading("Content and progress"),
      body("Activity content is bundled with the app. Progress stars and attempts stay in browser storage on the current device. The current app requires no database, account setup, or environment variables."),
      heading("Project guides"),
      bullet("docs/USER_GUIDE.md — learner and teacher instructions"),
      bullet("docs/DEVELOPMENT.md — setup, source map, and current data model"),
    ],
  }],
});

const output = new URL("../README.docx", import.meta.url);
await fs.writeFile(output, await Packer.toBuffer(document));
console.log(`Wrote ${output.pathname}`);
