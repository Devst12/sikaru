import fs from 'node:fs/promises';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  PageBreak,
  PageNumber,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

const root = new URL('./generated/', import.meta.url);
const out = new URL('Sikaru_Final_Report_Scaffold.docx', root);
const img = async (name) => fs.readFile(new URL(name, root));
const border = { style: BorderStyle.SINGLE, size: 4, color: 'B7C9D6' };
const margins = { top: 1440, right: 1440, bottom: 1440, left: 2160 };
const footer = new Footer({ children: [new Paragraph({
  alignment: AlignmentType.CENTER,
  children: [new TextRun('Sikaru Final Report  ·  '), new TextRun({ children: [PageNumber.CURRENT] })],
})] });

function p(text, options = {}) {
  return new Paragraph({
    children: [new TextRun({ text, font: 'Times New Roman', size: 24 })],
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 720 },
    spacing: { line: 360, after: 0 },
    ...options,
  });
}
function prompt(text) {
  return p(`[GROUP: write this section in your own words. ${text}]`, {
    indent: { firstLine: 0 },
    spacing: { line: 360, before: 120, after: 120 },
    shading: { type: ShadingType.CLEAR, fill: 'FFF2CC' },
  });
}
function h(text, level = 2) {
  const size = level === 1 ? 32 : level === 2 ? 28 : 24;
  return new Paragraph({
    children: [new TextRun({ text, font: 'Times New Roman', size, bold: level < 4, italics: level === 4 })],
    alignment: level === 1 ? AlignmentType.CENTER : AlignmentType.LEFT,
    heading: level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
    keepNext: true,
    spacing: { before: level === 1 ? 240 : 180, after: 100 },
    pageBreakBefore: level === 1 && text !== 'Chapter 1: Introduction',
  });
}
function caption(label, title, above = false) {
  return new Paragraph({
    children: [new TextRun({ text: `${label}: `, bold: true, font: 'Times New Roman', size: 24 }), new TextRun({ text: title, font: 'Times New Roman', size: 24 })],
    alignment: AlignmentType.CENTER,
    spacing: { before: above ? 100 : 0, after: above ? 40 : 120 },
  });
}
function table(headers, rows, widths) {
  const normalizedWidths = widths.map((value) => Math.round(value * 6866 / 9360));
  const makeCell = (value, isHeader = false, width) => new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: border, bottom: border, left: border, right: border },
    shading: isHeader ? { type: ShadingType.CLEAR, fill: 'E8EEF5' } : undefined,
    children: [new Paragraph({
      children: [new TextRun({ text: value, font: 'Times New Roman', size: 20, bold: isHeader })],
      alignment: AlignmentType.LEFT,
      spacing: { line: 260, after: 0 },
    })],
  });
  return new Table({
    width: { size: 6866, type: WidthType.DXA },
    columnWidths: normalizedWidths,
    rows: [
      new TableRow({ children: headers.map((v, i) => makeCell(v, true, normalizedWidths[i])) }),
      ...rows.map((row) => new TableRow({ children: row.map((v, i) => makeCell(v, false, normalizedWidths[i])) })),
    ],
  });
}
function svgData(title, boxes, links = []) {
  const width = 900;
  const height = Math.max(180, boxes.length * 86 + 40);
  const lines = links.map(([from, to, label = '']) => {
    const a = boxes[from]; const b = boxes[to];
    const x1 = a.x + a.w / 2; const y1 = a.y + a.h;
    const x2 = b.x + b.w / 2; const y2 = b.y;
    return `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#536579" stroke-width="3" marker-end="url(#arrow)"/><text x="${(x1 + x2) / 2 + 12}" y="${(y1 + y2) / 2}" font-size="15" fill="#374151">${label}</text>`;
  }).join('');
  const nodes = boxes.map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="12" fill="${b.fill ?? '#F4F7FB'}" stroke="#355C7D" stroke-width="2"/><text x="${b.x + b.w / 2}" y="${b.y + b.h / 2 + 6}" font-size="17" text-anchor="middle" font-family="Arial" fill="#1F2937">${b.label}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><marker id="arrow" markerWidth="12" markerHeight="12" refX="9" refY="4" orient="auto"><path d="M0,0 L0,8 L10,4 z" fill="#536579"/></marker></defs><text x="450" y="25" text-anchor="middle" font-family="Arial" font-size="19" font-weight="bold" fill="#17365D">${title}</text>${lines}${nodes}</svg>`;
  return Buffer.from(svg);
}
function diagram(title, boxes, links, number, captionText) {
  const fallback = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nWQAAAAASUVORK5CYII=', 'base64');
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data: svgData(title, boxes, links), type: 'svg', fallback: { data: fallback, type: 'png' }, transformation: { width: 540, height: Math.max(108, boxes.length * 52 + 24) } })] }),
    caption(`Figure 3.${number}`, captionText),
  ];
}
function imageBlock(data, width, height, cap, number) {
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, children: [new ImageRun({ data, type: 'png', transformation: { width, height } })] }),
    caption(`Figure A.${number}`, cap),
  ];
}
function chapter(title, sections) {
  return [h(title, 1), ...sections];
}

const children = [];
children.push(
  new Paragraph({ text: 'KATHMANDU UNIVERSITY', alignment: AlignmentType.CENTER, spacing: { before: 900, after: 360 }, children: [new TextRun({ text: 'KATHMANDU UNIVERSITY', bold: true, size: 32, font: 'Times New Roman' })] }),
  new Paragraph({ text: 'FINAL PROJECT REPORT', alignment: AlignmentType.CENTER, spacing: { after: 420 }, children: [new TextRun({ text: 'FINAL PROJECT REPORT', bold: true, size: 30, font: 'Times New Roman' })] }),
  new Paragraph({ text: 'SIKARU', alignment: AlignmentType.CENTER, spacing: { after: 180 }, children: [new TextRun({ text: 'SIKARU', bold: true, size: 48, font: 'Times New Roman' })] }),
  new Paragraph({ text: 'A Classroom-Oriented Early Learning Web Application', alignment: AlignmentType.CENTER, spacing: { after: 700 }, children: [new TextRun({ text: 'A Classroom-Oriented Early Learning Web Application', size: 26, font: 'Times New Roman' })] }),
  prompt('Replace this page with the exact Kathmandu University cover specimen. Add the official faculty, school, programme, project title, group name, student names and IDs, supervisor, submission date and location.'),
);
const coverEnd = children.length;

children.push(h('Student Declaration', 2), prompt('Insert the university-approved declaration in your own words; include each member’s name, ID, date and signature.'), new Paragraph({ children: [new PageBreak()] }));
children.push(h('Certificate from the Supervisor', 2), prompt('Supervisor to supply and sign the required certificate.'), new Paragraph({ children: [new PageBreak()] }));
children.push(h('Approval Sheet', 2), prompt('Insert the official approval wording, names, roles, signatures and dates.'), new Paragraph({ children: [new PageBreak()] }));
children.push(h('Acknowledgements', 2), prompt('Write acknowledgements for people and organizations who actually supported the project.'), new Paragraph({ children: [new PageBreak()] }));
children.push(h('Abstract', 2), prompt('Write 150–250 words in your own words: problem and users; aim; method; implemented scope; evaluation method and actual result; limitations. Do not claim learning improvement without study evidence.'), p('Keywords: [Add 4–7 keywords after writing the abstract.]', { indent: { firstLine: 0 } }), new Paragraph({ children: [new PageBreak()] }));
children.push(h('Table of Contents', 2), prompt('In Word, insert or update an automatic table of contents after completing the headings.'), new Paragraph({ children: [new PageBreak()] }));
children.push(h('List of Abbreviations', 2), table(['Abbreviation', 'Meaning'], [['API', 'Application Programming Interface'], ['PWA', 'Progressive Web Application'], ['UI', 'User Interface'], ['UAT', 'User Acceptance Testing'], ['[Add]', '[Define only abbreviations used in the report]'], ['[Add]', '[Define only abbreviations used in the report]']], [2500, 6860]), new Paragraph({ children: [new PageBreak()] }));
children.push(h('List of Figures', 2), prompt('Update figure numbers and page references after final layout.'), new Paragraph({ children: [new PageBreak()] }));
children.push(h('List of Tables', 2), prompt('Update table numbers and page references after final layout.'));

const mainStart = children.length;
children.push(...chapter('Chapter 1: Introduction', [
  h('1.1 Introduction', 2), prompt('Explain the early-learning and shared-classroom context. Cite the educational sources your group read.'),
  h('1.2 Problem Statement', 2), prompt('Describe the specific problem and who experiences it. Add evidence from actual users, with date, method and sample details; do not substitute assumptions for user evidence.'),
  h('1.3 Objectives', 2), table(['ID', 'Objective written by the group', 'Measure / evidence'], [['O1', '[Specific and measurable]', '[How checked]'], ['O2', '[Specific and measurable]', '[How checked]'], ['O3', '[Specific and measurable]', '[How checked]'], ['O4', '[Specific and measurable]', '[How checked]']], [800, 4800, 3760]),
  h('1.4 Scope and Limitations', 2), prompt('Separate features visibly implemented from planned features. Note browser-local progress, device/content limits and any features unavailable in the deployed build.'),
  h('1.5 Development Methodology', 2), prompt('Describe the method your team actually followed, using dated commits, work logs or meeting records as evidence. Repository planning notes suggest incremental work; verify before claiming.'),
  h('1.6 Report Organization', 2), prompt('Summarize the final contents of Chapters 1–5 and the appendices.'),
]));

children.push(...chapter('Chapter 2: Background and Literature Review', [
  h('2.1 Background Study', 2), prompt('Define the project’s learning, usability and technology concepts. Cite authoritative sources in APA 7.'),
  h('2.2 Review of Related Work', 2), prompt('Compare relevant research and existing learning platforms. For each source: purpose, users, method/features, evidence and limitation. Cite sources you personally reviewed.'),
  h('2.3 Existing-System Flow', 2), prompt('Insert a sourced flow diagram of one related system. Mark it as adapted and cite its source; do not present Sikaru as an existing third-party system.'),
  h('2.4 Critical Gap Identification', 2), prompt('Use the comparison evidence to state the gap and explain how the implemented Sikaru features address it. Avoid broad claims such as “no existing system” unless supported.'),
]));

children.push(...chapter('Chapter 3: System Analysis and Design', [
  h('3.1 System Analysis', 2), h('3.1.1 Requirement Analysis', 3),
  p('Verified functional areas visible in the deployed application include a home screen, math activities, puzzle activities, tracing practice, optional hints, learner progress summary, and backup/restore controls. Confirm each behavior against the deployed version and source before finalizing.'),
  table(['ID', 'Requirement / evidence to verify', 'Status / verification'], [['FR-01', 'Open a math activity and use its Look, Make, Answer stages', '[Test record needed]'], ['FR-02', 'Use shape matching and puzzle level selection', '[Test record needed]'], ['FR-03', 'Select a tracing group and guide stage', '[Test record needed]'], ['FR-04', 'Save or restore browser-local progress backup', '[Test record needed]'], ['NFR-01', 'Accessibility, target size and contrast checks', '[Measured results needed]'], ['NFR-02', 'Offline behavior and load performance', '[Device and timing evidence needed]']], [1100, 5100, 3160]),
  ...diagram('Context / use-case view', [
    { x: 305, y: 50, w: 290, h: 55, label: 'Child: completes visual activity' },
    { x: 305, y: 150, w: 290, h: 55, label: 'Teacher: selects and guides activity' },
    { x: 305, y: 250, w: 290, h: 55, label: 'Sikaru web application' },
    { x: 70, y: 360, w: 280, h: 55, label: 'Browser-local progress / backup' },
    { x: 550, y: 360, w: 280, h: 55, label: 'MongoDB content + JSON fallback' },
  ], [[0, 2, 'interacts'], [1, 2, 'selects / helps'], [2, 3, 'stores'], [2, 4, 'loads content']], 1, 'Sikaru actors and external stores (current deployed scope)'),
  h('3.1.2 Feasibility Study', 3), table(['Area', 'Evidence and analysis written by the group'], [['Technical', '[Existing skills, stack, hosting, dependencies and risks]'], ['Operational', '[Classroom hardware, teacher workflow and support]'], ['Economic', '[Actual project costs, hosting and maintenance assumptions]']], [2200, 7160]),
  h('3.1.3 System Modelling', 3), prompt('This scaffold uses a structured view of the current application. Verify the data flows and stores. If your supervisor requires a different formal modelling method, replace these draft figures and add the required models.'),
  ...diagram('Current application architecture', [
    { x: 300, y: 48, w: 300, h: 58, label: 'Learner / teacher browser' },
    { x: 300, y: 144, w: 300, h: 58, label: 'Next.js pages and activity UI' },
    { x: 300, y: 240, w: 300, h: 58, label: 'Content API + Zod validation' },
    { x: 65, y: 350, w: 300, h: 58, label: 'MongoDB learning_content' },
    { x: 535, y: 350, w: 300, h: 58, label: 'Bundled JSON fallback' },
    { x: 300, y: 450, w: 300, h: 58, label: 'Browser local progress storage' },
  ], [[0, 1, 'interaction'], [1, 2, 'content request'], [2, 3, 'optional read'], [2, 4, 'fallback'], [1, 5, 'progress']], 2, 'Current layered design based on the repository and deployed interface'),
  h('3.2 System Design', 2), h('3.2.1 Architecture Design', 3), prompt('Explain each layer and the actual request path. The diagram is a starting point; verify the current hosting and service-worker configuration.'),
  h('3.2.2 Data Schema Design', 3),
  table(['Data group', 'Current representation', 'Key attributes / limitation'], [['Learning content', 'MongoDB collection and bundled JSON', 'kind, stable content id, prompt/shape/trace fields; verify each schema'], ['Progress', 'Browser-local storage', 'Stars / best progress as implemented; document exact key and fields'], ['Accounts', 'Not evidenced in current source', 'Do not claim authentication, learner profiles or cloud sync']], [2200, 3100, 4060]),
  h('3.2.3 Interface Design', 3), prompt('Add annotated wireframes or screenshots. Explain the design choices and evaluate them against the project’s actual accessibility requirements.'),
  h('3.3 Algorithmic Details', 2),
  p('The repository contains a TypeScript tracing score engine that calculates coverage, precision, direction and stroke-order scores, combines active weighted measures, and maps the result to 0–3 stars. Verify the current scoring constants and tests before describing exact thresholds.'),
  ...diagram('Content request and fallback flow', [
    { x: 300, y: 45, w: 300, h: 54, label: 'Request content kind' },
    { x: 300, y: 130, w: 300, h: 54, label: 'Validate kind and schema' },
    { x: 300, y: 215, w: 300, h: 54, label: 'Try MongoDB read' },
    { x: 70, y: 315, w: 300, h: 54, label: 'Use validated DB records' },
    { x: 530, y: 315, w: 300, h: 54, label: 'Use bundled JSON fallback' },
    { x: 300, y: 415, w: 300, h: 54, label: 'Return activity content' },
  ], [[0, 1], [1, 2], [2, 3, 'available'], [2, 4, 'unavailable / error'], [3, 5], [4, 5]], 3, 'Content API validation and fallback process'),
  ...diagram('Tracing score calculation', [
    { x: 300, y: 40, w: 300, h: 54, label: 'Capture user strokes' },
    { x: 300, y: 125, w: 300, h: 54, label: 'Normalize and resample' },
    { x: 300, y: 210, w: 300, h: 54, label: 'Compute coverage + precision' },
    { x: 300, y: 295, w: 300, h: 54, label: 'Compute direction + order' },
    { x: 300, y: 380, w: 300, h: 54, label: 'Weighted score → 0–3 stars' },
    { x: 300, y: 465, w: 300, h: 54, label: 'Display feedback / retry' },
  ], [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]], 4, 'Tracing score pipeline in the current TypeScript engine'),
]));

children.push(...chapter('Chapter 4: Implementation and Testing', [
  h('4.1 Implementation', 2), h('4.1.1 Tools and Technologies Used', 3),
  table(['Component', 'Verified repository technology'], [['Web framework', 'Next.js 16 App Router; React 19'], ['Language / validation', 'TypeScript; Zod'], ['Styling', 'Tailwind CSS 4'], ['Content store', 'MongoDB Node driver; bundled JSON fallback'], ['Local tests', 'Vitest 4; ESLint 9; TypeScript compiler'], ['Progress', 'Browser-local storage and export/restore visible in live UI']], [3000, 6360]),
  h('4.1.2 Module-wise Implementation', 3),
  table(['Module', 'Current visible behavior', 'Source area / evidence'], [['Math', 'Counting Watch/Build/Answer; representations; math activities for add, take away, groups and sharing shown on site', 'app/math; deployed /math routes; capture after interaction'], ['Puzzles', 'Matching, photo puzzle and ten-level progression screen; inspect which levels are playable', 'app/puzzles; deployed /puzzles routes'], ['Tracing', 'Pre-writing strokes, shapes, digit and letter groups; five guidance controls shown', 'app/trace; content/*.json; deployed /trace/practice'], ['Progress', 'Local star summary plus save/restore controls', 'app/engine/progress.ts; deployed home screen']], [1400, 4700, 3260]),
  h('4.2 Testing', 2), h('4.2.1 Unit Testing', 3),
  prompt('Run the project’s relevant unit tests as your group and enter actual results. Historical MEMORY.md notes a dated run of 13 scoring/schema tests on 2026-10-06; confirm current test output before citing it.'),
  table(['Test ID', 'Input / condition', 'Expected output', 'Actual output', 'Result'], [['UT-01', '[Fixture / input]', '[Expected]', '[Observed]', '[Pass/Fail]'], ['UT-02', '[Fixture / input]', '[Expected]', '[Observed]', '[Pass/Fail]'], ['UT-03', '[Fixture / input]', '[Expected]', '[Observed]', '[Pass/Fail]'], ['UT-04', '[Fixture / input]', '[Expected]', '[Observed]', '[Pass/Fail]']], [900, 2200, 2200, 2200, 1860]),
  h('4.2.2 System Testing', 3), table(['Workflow', 'Device / browser', 'Steps performed', 'Actual result', 'Issue / fix'], [['Counting activity', '[Fill]', '[Fill]', '[Fill]', '[Fill]'], ['Puzzle matching', '[Fill]', '[Fill]', '[Fill]', '[Fill]'], ['Tracing practice', '[Fill]', '[Fill]', '[Fill]', '[Fill]'], ['Progress backup/restore', '[Fill]', '[Fill]', '[Fill]', '[Fill]'], ['Offline test', '[Fill]', '[Fill]', '[Fill]', '[Fill]']], [1800, 1600, 2400, 1900, 1660]),
  h('4.2.3 User Acceptance Testing', 3), prompt('Complete only if your group conducted UAT. Include participant count and roles, consent/ethics process, task script, data-collection date, raw results or anonymized evidence and limitations. If not conducted, say so plainly and do not invent a chart.'),
  table(['Task / question', 'Participants who completed', 'Positive / total', 'Observed comment'], [['[Task 1]', '[n]', '[n / n]', '[Anonymized evidence]'], ['[Task 2]', '[n]', '[n / n]', '[Anonymized evidence]'], ['[Task 3]', '[n]', '[n / n]', '[Anonymized evidence]']], [2600, 2100, 1900, 2760]),
]));

children.push(...chapter('Chapter 5: Conclusion and Recommendations', [
  h('5.1 Conclusion', 2), prompt('For each Chapter 1 objective, state achieved / partly achieved / not achieved and cite implementation or test evidence. Do not claim educational impact unless measured.'),
  table(['Objective', 'Outcome', 'Evidence', 'Remaining gap'], [['O1', '[Status]', '[Source / test]', '[Gap]'], ['O2', '[Status]', '[Source / test]', '[Gap]'], ['O3', '[Status]', '[Source / test]', '[Gap]'], ['O4', '[Status]', '[Source / test]', '[Gap]']], [1100, 1900, 3100, 3260]),
  h('5.2 Lessons Learned', 2), prompt('Describe technical and team lessons using concrete events from your development log.'),
  h('5.3 Future Enhancements', 2), prompt('Prioritize only enhancements that address observed gaps. Distinguish items already implemented from items still planned.'),
]));

children.push(...chapter('References', [
  prompt('Add APA 7 references only for sources cited in the report. Verify each author, date, title, publisher/journal, DOI/URL and access information. Apply a 0.5-inch hanging indent.'),
]));

children.push(...chapter('Appendix A: Live System Screenshots', [
  p('The following images were captured from the deployed Sikaru site on 10 December 2026. Re-capture if the deployed interface changes before submission.', { indent: { firstLine: 0 } }),
  ...imageBlock(await img('sikaru-home-live.png'), 540, 413, 'Deployed home screen showing the three learning modules and local progress controls', 1),
  new Paragraph({ children: [new PageBreak()] }),
  ...imageBlock(await img('sikaru-math-live.png'), 540, 413, 'Counting activity showing Look/Make/Answer stages and fruit objects', 2),
  new Paragraph({ children: [new PageBreak()] }),
  ...imageBlock(await img('sikaru-puzzle-live.png'), 540, 413, 'Puzzle levels page; some progression levels display as locked', 3),
  new Paragraph({ children: [new PageBreak()] }),
  ...imageBlock(await img('sikaru-trace-live.png'), 540, 413, 'Tracing practice with stroke groups, guide stages and drawing controls', 4),
]));
children.push(...chapter('Appendix B: Code and Repository', [
  prompt('Add short, self-authored explanations and only essential code excerpts. Add the actual repository URL and commit/tag used for submission. Do not paste large code blocks without explanation.'),
  table(['Code area', 'File to review', 'Purpose verified in source'], [['Tracing score', 'app/engine/scoring/score.ts', 'Coverage, precision, direction, order and stars'], ['Content endpoint', 'app/api/content/route.ts', 'Validates content kinds and falls back to bundled JSON'], ['Progress', 'app/engine/progress.ts', 'Inspect and describe actual browser-local persistence'], ['Tests', 'tests/engine/scoring/scoring.test.ts', 'Scoring fixtures and expected results']], [2200, 3900, 3260]),
]));
children.push(...chapter('Appendix C: Supervisor Log Sheet', [prompt('Attach the actual signed supervisor log sheet. Do not create or imitate signatures.')]));
children.push(...chapter('Appendix D: Gantt Chart', [prompt('Insert the schedule the group actually followed. Use dated records/commits; distinguish planned and completed work.')]));
children.push(...chapter('Appendix E: Survey or Interview Materials', [prompt('Attach the actual questions and, where appropriate, consent information. If no user study was conducted, state “Not conducted” and explain this as a limitation.')]));
children.push(...chapter('Appendix F: Work Division', [table(['Member name and ID', 'Contribution completed', 'Evidence / artifact', 'Member confirmation'], [['[Member 1]', '[Specific work]', '[Commit / artifact]', '[Initials]'], ['[Member 2]', '[Specific work]', '[Commit / artifact]', '[Initials]'], ['[Member 3]', '[Specific work]', '[Commit / artifact]', '[Initials]'], ['[Add rows]', '[Specific work]', '[Commit / artifact]', '[Initials]']], [2400, 2700, 2400, 1860])]));

const doc = new Document({
  creator: 'Sikaru Project Group',
  title: 'Sikaru Final Project Report — Group-Authored Scaffold',
  subject: 'Formatted report scaffold with verified project evidence and completion prompts',
  styles: {
    default: {
      document: { run: { font: 'Times New Roman', size: 24, color: '202124' } },
      paragraph: { spacing: { line: 360, after: 0 } },
    },
    paragraphStyles: [
      { id: 'Heading1', name: 'Chapter Title', basedOn: 'Normal', next: 'Normal', run: { font: 'Times New Roman', size: 32, bold: true, color: '000000' }, paragraph: { alignment: AlignmentType.CENTER, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Section Heading', basedOn: 'Normal', next: 'Normal', run: { font: 'Times New Roman', size: 28, bold: true, color: '000000' }, paragraph: { outlineLevel: 1 } },
      { id: 'Heading3', name: 'Subsection Heading', basedOn: 'Normal', next: 'Normal', run: { font: 'Times New Roman', size: 24, bold: true, color: '000000' }, paragraph: { outlineLevel: 2 } },
    ],
  },
  sections: [
    { properties: { page: { size: { width: 11906, height: 16838 }, margin: margins }, titlePage: true }, children: children.slice(0, coverEnd) },
    { properties: { type: 'nextPage', page: { size: { width: 11906, height: 16838 }, margin: margins, pageNumbers: { start: 2, formatType: 'lowerRoman' } } }, footers: { default: footer }, children: children.slice(coverEnd, mainStart) },
    { properties: { type: 'nextPage', page: { size: { width: 11906, height: 16838 }, margin: margins, pageNumbers: { start: 1, formatType: 'decimal' } } }, footers: { default: footer }, children: children.slice(mainStart) },
  ],
});

await fs.writeFile(out, await Packer.toBuffer(doc));
console.log(`Created ${out.pathname}`);
