import fs from 'node:fs/promises';
import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeadingLevel, ImageRun,
  PageBreak, PageNumber, Packer, Paragraph, ShadingType, Table, TableCell,
  TableRow, TextRun, WidthType,
} from 'docx';

// This is an educational sample. Project facts are based on the repository and
// public deployment; synthetic study data and blank institutional details are
// explicitly marked and must never be presented as real evidence.
const gen = new URL('./generated/', import.meta.url);
const output = new URL('Sikaru_Final_Report_Illustrative_Sample.docx', gen);
const asset = async (name) => fs.readFile(new URL(name, gen));
const pageWidth = 11906;
const textWidth = 6866; // A4 - 1.5 inch left margin - 1 inch right margin.
const pageMargins = { top: 1440, right: 1440, bottom: 1440, left: 2160 };
const edge = { style: BorderStyle.SINGLE, size: 4, color: 'A9B7C5' };
const synthetic = 'SAMPLE-ONLY EXAMPLE — replace with the group’s actual evidence.';

const body = (text, opts = {}) => new Paragraph({
  children: [new TextRun({ text, font: 'Times New Roman', size: 24 })],
  alignment: AlignmentType.JUSTIFIED,
  indent: { firstLine: 720 },
  spacing: { line: 360, after: 0 },
  ...opts,
});
const paraNoIndent = (text, opts = {}) => body(text, { indent: { firstLine: 0 }, ...opts });
const note = (text) => paraNoIndent(text, {
  shading: { type: ShadingType.CLEAR, fill: 'FFF2CC' },
  spacing: { line: 300, before: 80, after: 80 },
});
const bullet = (text) => new Paragraph({
  children: [new TextRun({ text, font: 'Times New Roman', size: 23 })],
  bullet: { indent: 360 },
  indent: { hanging: 180 },
  spacing: { line: 330, after: 30 },
});
const heading = (text, level = 2, opts = {}) => new Paragraph({
  children: [new TextRun({ text, font: 'Times New Roman', size: level === 1 ? 32 : level === 2 ? 28 : 24, bold: level < 4, italics: level === 4 })],
  alignment: level === 1 ? AlignmentType.CENTER : AlignmentType.LEFT,
  heading: level === 1 ? HeadingLevel.HEADING_1 : level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3,
  keepNext: true,
  pageBreakBefore: level === 1,
  spacing: { before: level === 1 ? 220 : 160, after: 80 },
  ...opts,
});
const caption = (label, text) => new Paragraph({
  children: [new TextRun({ text: `${label}: `, bold: true, font: 'Times New Roman', size: 24 }), new TextRun({ text, font: 'Times New Roman', size: 24 })],
  alignment: AlignmentType.CENTER,
  spacing: { before: 50, after: 120 },
});

function table(headers, rows, widths) {
  const scaled = widths.map((x) => Math.round(x * textWidth / widths.reduce((a, b) => a + b, 0)));
  const cell = (text, width, isHeader) => new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: { top: edge, bottom: edge, left: edge, right: edge },
    shading: isHeader ? { type: ShadingType.CLEAR, fill: 'E8EEF5' } : undefined,
    children: [new Paragraph({
      children: [new TextRun({ text, font: 'Times New Roman', size: 19, bold: isHeader })],
      alignment: AlignmentType.LEFT,
      spacing: { line: 240, after: 0 },
    })],
  });
  return new Table({
    width: { size: textWidth, type: WidthType.DXA },
    columnWidths: scaled,
    rows: [
      new TableRow({ children: headers.map((x, i) => cell(x, scaled[i], true)) }),
      ...rows.map((r) => new TableRow({ children: r.map((x, i) => cell(x, scaled[i], false)) })),
    ],
  });
}

function diagramSvg(title, nodes, links = []) {
  const w = 900;
  const h = Math.max(200, Math.max(...nodes.map((n) => n.y + n.h)) + 45);
  const edges = links.map(([a, b, label = '']) => {
    const n1 = nodes[a]; const n2 = nodes[b];
    const x1 = n1.x + n1.w / 2; const y1 = n1.y + n1.h;
    const x2 = n2.x + n2.w / 2; const y2 = n2.y;
    const bend = Math.max(22, (y2 - y1) / 2);
    return `<path d="M${x1} ${y1} C${x1} ${y1 + bend},${x2} ${y2 - bend},${x2} ${y2}" fill="none" stroke="#54687A" stroke-width="3" marker-end="url(#a)"/><text x="${(x1+x2)/2+8}" y="${(y1+y2)/2}" font-size="14" font-family="Arial" fill="#374151">${label}</text>`;
  }).join('');
  const boxes = nodes.map((n) => {
    const fill = n.fill ?? (n.shape === 'store' ? '#EAF4EC' : n.shape === 'external' ? '#FFF3D6' : '#EDF3FA');
    const rect = n.shape === 'external'
      ? `<path d="M${n.x+14} ${n.y} H${n.x+n.w-14} L${n.x+n.w} ${n.y+n.h/2} L${n.x+n.w-14} ${n.y+n.h} H${n.x+14} L${n.x} ${n.y+n.h/2} Z" fill="${fill}" stroke="#355C7D" stroke-width="2"/>`
      : n.shape === 'store'
        ? `<path d="M${n.x} ${n.y+10} Q${n.x} ${n.y} ${n.x+18} ${n.y} H${n.x+n.w-18} Q${n.x+n.w} ${n.y} ${n.x+n.w} ${n.y+10} V${n.y+n.h-10} Q${n.x+n.w} ${n.y+n.h} ${n.x+n.w-18} ${n.y+n.h} H${n.x+18} Q${n.x} ${n.y+n.h} ${n.x} ${n.y+n.h-10} Z" fill="${fill}" stroke="#355C7D" stroke-width="2"/>`
        : `<rect x="${n.x}" y="${n.y}" width="${n.w}" height="${n.h}" rx="14" fill="${fill}" stroke="#355C7D" stroke-width="2"/>`;
    const lines = n.label.split('|').map((line, i, arr) => `<text x="${n.x+n.w/2}" y="${n.y+n.h/2+(i-(arr.length-1)/2)*21+6}" text-anchor="middle" font-size="16" font-family="Arial" fill="#1F2937">${line}</text>`).join('');
    return `${rect}${lines}`;
  }).join('');
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><marker id="a" markerWidth="12" markerHeight="12" refX="10" refY="4" orient="auto"><path d="M0,0 L0,8 L10,4 z" fill="#54687A"/></marker></defs><text x="450" y="25" text-anchor="middle" font-family="Arial" font-size="19" font-weight="bold" fill="#17365D">${title}</text>${edges}${boxes}</svg>`);
}
const pngFallback = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/nWQAAAAASUVORK5CYII=', 'base64');
function figure(number, title, nodes, links, opts = {}) {
  const h = Math.max(130, Math.round((Math.max(...nodes.map((n) => n.y + n.h)) + 45) * 0.59));
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 30, after: 20 }, children: [new ImageRun({
      data: diagramSvg(title, nodes, links), type: 'svg', fallback: { data: pngFallback, type: 'png' },
      transformation: { width: opts.width ?? 535, height: Math.min(opts.maxHeight ?? 380, h) },
    })] }),
    caption(`Figure ${number}`, title),
  ];
}
function screenshot(buffer, number, title) {
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 40, after: 30 }, children: [new ImageRun({
      data: buffer, type: 'png', transformation: { width: 540, height: 413 },
    })] }),
    caption(`Figure A.${number}`, title),
  ];
}

const preliminary = [];
const main = [];
const appendices = [];
let figureList = [];
let tableList = [];
function page(target, title, nodes = [], opts = {}) {
  const level = opts.level ?? (/^(Chapter [1-5]:|References|Appendix)/.test(title) ? 1 : 2);
  target.push(heading(title, level, { pageBreakBefore: false }));
  target.push(...nodes);
  if (opts.endBreak !== false) target.push(new Paragraph({ children: [new PageBreak()] }));
}
function addFigure(target, number, title, nodes, links, opts) {
  target.push(...figure(number, title, nodes, links, opts));
  figureList.push(`${number}  ${title}`);
}
function addTable(target, number, title, headers, rows, widths) {
  tableList.push(`${number}  ${title}`);
  return [caption(`Table ${number}`, title), table(headers, rows, widths)];
}

// COVER (page i is intentionally omitted from displayed numbering).
const cover = [
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 820, after: 250 }, children: [new TextRun({ text: 'KATHMANDU UNIVERSITY', bold: true, size: 32, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 }, children: [new TextRun({ text: 'FINAL PROJECT REPORT — ILLUSTRATIVE SAMPLE', bold: true, size: 25, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 150 }, children: [new TextRun({ text: 'SIKARU', bold: true, size: 50, font: 'Times New Roman', color: '17365D' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 250 }, children: [new TextRun({ text: 'A Classroom-Oriented Early Learning Web Application', size: 26, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 180 }, children: [new TextRun({ text: 'Mathematics · Puzzles · Guided Tracing', size: 23, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 450, after: 120 }, children: [new TextRun({ text: 'Submitted to Kathmandu University', size: 23, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [new TextRun({ text: 'In partial fulfilment of the requirements for the semester project', size: 22, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 350, after: 80 }, children: [new TextRun({ text: 'Prepared by: [Group member names and student IDs]', size: 22, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text: 'Programme / Department: [Insert official programme]', size: 22, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text: 'Supervisor: [Insert supervisor name]', size: 22, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 350, after: 80 }, children: [new TextRun({ text: 'Kathmandu, Nepal', size: 22, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '10 December 2026', size: 22, font: 'Times New Roman' })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 500 }, shading: { type: ShadingType.CLEAR, fill: 'FCE4D6' }, children: [new TextRun({ text: 'ILLUSTRATIVE LEARNING SAMPLE — NOT A SUBMISSION DOCUMENT', bold: true, size: 20, font: 'Times New Roman', color: '9C0006' })] }),
];

// PRELIMINARY PAGES: deliberately use model wording and visible placeholders.
page(preliminary, 'Student Declaration', [
  body('This page demonstrates the position and format of a declaration page. The text below is illustrative only. A real group must use the exact declaration required by its university and must sign only after checking that the statement is true.'),
  body('Illustrative model: “We declare that the project described in this report was completed by our group for the stated academic requirement. Sources, tools, and assistance used in preparing the work are acknowledged in accordance with the university’s policy. We understand that each group member is responsible for explaining the report during the defense.”'),
  body('Member 1: [Full name]   Student ID: [ID]   Signature: __________________   Date: __________'),
  body('Member 2: [Full name]   Student ID: [ID]   Signature: __________________   Date: __________'),
  body('Member 3: [Full name]   Student ID: [ID]   Signature: __________________   Date: __________'),
  note('Replace the model statement with the official KU declaration. Never sign this sample as if it were the group’s own declaration.'),
]);
page(preliminary, 'Certificate from the Supervisor', [
  body('This page is reserved for a supervisor’s certificate. The supervisor, not the student group, should approve the final wording and sign the official form.'),
  body('Illustrative layout: “This is to certify that the project entitled ‘Sikaru: A Classroom-Oriented Early Learning Web Application’ was carried out by [student names and IDs] under my supervision. The report is submitted for consideration in partial fulfilment of the requirements for [programme / course].”'),
  body('Supervisor: [Name and designation]   Signature: __________________   Date: __________'),
  body('Department / School: [Official unit]   Contact / seal: [As required by KU]'),
  note('Do not reproduce a supervisor’s signature or imply approval that has not been granted.'),
]);
page(preliminary, 'Approval Sheet', [
  body('The approval sheet records the final examination decision. It is normally completed after the defense, using the official Kathmandu University form.'),
  body('Project title: Sikaru: A Classroom-Oriented Early Learning Web Application'),
  body('Group: [Group name]   Programme: [Programme]   Academic year: [Year]'),
  table(['Role', 'Name', 'Signature', 'Date'], [
    ['Supervisor', '[Official name]', '________________', '__________'],
    ['Internal examiner', '[Official name]', '________________', '__________'],
    ['External examiner', '[Official name]', '________________', '__________'],
    ['Programme coordinator', '[Official name]', '________________', '__________'],
  ], [1700, 2300, 1800, 1200]),
  note('Keep this page blank until the official defense process supplies the actual approval information.'),
]);
page(preliminary, 'Acknowledgements', [
  body('The acknowledgements page briefly recognizes people and organizations whose real assistance contributed to the work. A sample should not invent a school partner, child participant, supervisor contribution, or sponsor.'),
  body('Illustrative wording: “The group thanks its supervisor for guidance during project planning and review. We are also grateful to the instructors and peers who provided technical feedback. Any teachers or learners who took part in a study should be acknowledged only with permission and in a manner that protects their privacy.”'),
  body('Before finalization, the group should replace this paragraph with its own acknowledgements, name only those who agreed to be named, and describe contributions accurately.'),
]);
page(preliminary, 'Abstract', [
  body('This illustrative abstract describes the application as observed in the repository and public deployment; it does not report a completed learning-outcome study. Sikaru is a classroom-oriented web application for short early-learning activities in mathematics, puzzles, and tracing. The deployed interface presents a counting activity with Look, Make, and Answer stages; a puzzle area with matching and level selection; and a tracing screen with pre-writing strokes, shapes, number and letter groups, and five guidance controls. The implementation uses Next.js, React, TypeScript, Zod validation, MongoDB content retrieval with bundled JSON fallback, and browser-local progress records with JSON backup and restore. A TypeScript scoring engine computes tracing coverage, precision, direction, and order scores and maps results to stars. A structured analysis is used to describe the application’s actors, data flows, content handling, and scoring path. Repository test cases include geometric normalization, scoring fixtures, and template-schema validation; the project log records a historical 13-test run dated 6 October 2026. No verified user-acceptance or classroom outcome data were available in the materials reviewed for this sample. Therefore, claims about usability and educational effectiveness are treated as evaluation questions rather than established results. The report closes with limitations and a proposed evaluation plan.'),
  paraNoIndent('Keywords: early mathematics, educational technology, tracing, classroom display, progressive web application, formative feedback'),
  note('Abstract length: approximately 190 words. Replace with a summary of your group’s actual work and actual findings.'),
]);
page(preliminary, 'Table of Contents', [
  body('Preliminary pages', { indent: { firstLine: 0 } }),
  ...['Student Declaration ................................................ ii', 'Certificate from the Supervisor ................................. iii', 'Approval Sheet ........................................................ iv', 'Acknowledgements .................................................... v', 'Abstract ................................................................... vi', 'Table of Contents ..................................................... vii', 'List of Abbreviations ................................................. ix', 'List of Figures .......................................................... x', 'List of Tables ............................................................ xi'].map((x) => paraNoIndent(x)),
  body('Chapter 1: Introduction ........................................... 1', { indent: { firstLine: 0 } }),
  ...['Chapter 2: Background and Literature Review .............. 5', 'Chapter 3: System Analysis and Design ....................... 10', 'Chapter 4: Implementation and Testing ....................... 19', 'Chapter 5: Conclusion and Recommendations ............. 27', 'References ................................................................ 29', 'Appendices ................................................................ 31'].map((x) => paraNoIndent(x)),
  note('The page references above are illustrative. The completed Word document should use an automatic table of contents and be updated after layout is final.'),
]);
page(preliminary, 'Table of Contents (continued)', [
  ...['Chapter 1: Introduction', '1.1 Introduction', '1.2 Problem Statement', '1.3 Objectives', '1.4 Scope and Limitations', '1.5 Development Methodology', '1.6 Report Organization', 'Chapter 2: Background and Literature Review', '2.1 Background Study', '2.2 Review of Related Work', '2.3 Critical Gap Identification', 'Chapter 3: System Analysis and Design', '3.1 System Analysis', '3.2 System Design', '3.3 Algorithmic Details', 'Chapter 4: Implementation and Testing', '4.1 Implementation', '4.2 Testing', 'Chapter 5: Conclusion and Recommendations', '5.1 Conclusion', '5.2 Lessons Learned', '5.3 Future Enhancements', 'References', 'Appendix A–F'].map((x) => paraNoIndent(x)),
  note('A real document should generate the detailed page references automatically from Word heading styles rather than maintain this list by hand.'),
]);
page(preliminary, 'List of Abbreviations', [
  table(['Abbreviation', 'Meaning'], [
    ['API', 'Application Programming Interface'], ['DFD', 'Data Flow Diagram'], ['ERD', 'Entity-Relationship Diagram'],
    ['FR', 'Functional Requirement'], ['JSON', 'JavaScript Object Notation'], ['NFR', 'Non-Functional Requirement'],
    ['PWA', 'Progressive Web Application'], ['UAT', 'User Acceptance Testing'], ['UI', 'User Interface'],
    ['WCAG', 'Web Content Accessibility Guidelines'], ['Zod', 'TypeScript-first schema validation library'],
  ], [1500, 5500]),
  body('Only abbreviations used in the final report should remain in this list.', { indent: { firstLine: 0 } }),
]);
const figuresPageStart = preliminary.length;
page(preliminary, 'List of Figures', [
  ...[
    'Figure 2.1  General educational-app learning loop (conceptual)',
    'Figure 3.1  Context-level data flow for Sikaru',
    'Figure 3.2  Level 1 data-flow diagram',
    'Figure 3.3  Level 2 content loading and fallback flow',
    'Figure 3.4  Current application architecture',
    'Figure 3.5  Current data model and stores',
    'Figure 3.6  Tracing-score algorithm flow',
    'Figure 3.7  Sample interface wireframe',
    'Figure A.1–A.4  Screens captured from the deployed system',
  ].map((x) => paraNoIndent(x)),
  note('Update captions and page numbers after the final pagination.'),
]);
const figuresPageEnd = preliminary.length;
const tablesPageStart = preliminary.length;
page(preliminary, 'List of Tables', [
  ...[
    'Table 1.1  Project objectives and verification measures', 'Table 1.2  Scope boundaries',
    'Table 2.1  Concepts and definitions', 'Table 2.2  Related work comparison',
    'Table 3.1  Functional requirements', 'Table 3.2  Non-functional requirements', 'Table 3.3  Feasibility review', 'Table 3.4  Current data stores',
    'Table 4.1  Tools and technologies', 'Table 4.2  Unit-test examples', 'Table 4.3  System-test plan', 'Table 4.4  Synthetic UAT reporting example',
    'Table 5.1  Objective-by-objective conclusion', 'Table F.1  Work division template',
  ].map((x) => paraNoIndent(x)),
]);
const tablesPageEnd = preliminary.length;

// CHAPTER 1 — four sample pages.
page(main, 'Chapter 1: Introduction', [
  heading('1.1 Introduction', 2),
  body('Early childhood is a period in which children build language, number sense, spatial reasoning, visual discrimination, and fine-motor control through play, conversation, and repeated activity. Digital tools can support such experiences when a child’s actions remain connected to an explicit learning goal and when an adult can guide interpretation. The Sikaru project is framed around a shared classroom display: one learner interacts with a television browser or board while classmates observe and discuss.'),
  body('The deployed home screen organizes the product into three gardens: Math, Puzzles, and Trace. Counting presents fruit objects and a sequence of Look, Make, and Answer stages. The puzzle section offers matching, a photo puzzle, and a level-selection screen. The tracing section presents pre-writing strokes, shapes, number groups, a Nepali alphabet group, English letters, and five named guidance stages. The site’s visual style uses short labels, large activity areas, and a Nepali-English mix.'),
  body('The report treats those features as software behavior, not proof that a child has learned more. An interface can be available and still be confusing, inaccessible, pedagogically inaccurate, or unreliable on a classroom device. Consequently, a defensible final report distinguishes implementation evidence (source files and observable pages), verification evidence (repeatable tests), and learning evidence (a study designed to measure change).'),
  body('The live deployment used for this illustrative inspection is https://sikaru.devstha.com.np/ (Sikaru, 2026). Screens in Appendix A were captured on 10 December 2026. The project’s own README and planning documents describe intended motivations, but they are not a substitute for field observations from teachers or learners.'),
]);
page(main, '1.2 Problem Statement and User Context', [
  heading('1.2 Problem Statement', 2),
  body('The design problem addressed by Sikaru is how to make short early-learning activities visible and actionable in a classroom where the display may be shared rather than assigned to every learner. A worksheet gives a teacher a familiar paper surface but no digital animation or immediate response. Many individual-device apps can provide interaction but may assume that one child owns or controls a tablet. A board activity must instead make the current task understandable to a child at the front and observable to classmates at a distance.'),
  body('The project notes identify a further writing-specific concern: a tracing activity should communicate a path and direction, not only display a final glyph. The code implements geometric comparisons for coverage, precision, direction, and order. This is a technical feedback rule, not a validated handwriting assessment. Content accuracy, age appropriateness, fairness across stroke styles, and the effect of adult mediation all require review.'),
  body('The project materials supplied for this sample do not contain interview transcripts, survey responses, classroom observations, or a documented participant sample. Therefore, the report cannot state that teachers or children confirmed the problem. A group’s final version should describe the actual setting, evidence method, consent process, dates, and limitations. If no field study was conducted, the problem should be presented as a design motivation derived from literature and project requirements rather than as a user-research finding.'),
  heading('Illustrative problem-evidence plan', 3),
  bullet('Interview teachers about display hardware, lesson length, connectivity, and adult guidance.'),
  bullet('Observe whether a learner can start one representative activity with age-appropriate help.'),
  bullet('Record task completion and observed breakdowns; do not attribute a quote unless it was recorded and permission allows it.'),
]);
page(main, '1.3 Objectives, Scope, and Limitations', [
  heading('1.3 Objectives', 2),
  body('Objectives should describe outcomes that can be checked. The following model objectives are based on the implemented project; a real group should revise them so they match its approved proposal and completed scope.'),
  caption('Table 1.1', 'Illustrative objectives and their verification measures'),
  table(['ID', 'Illustrative objective', 'Evidence that could verify it'], [
    ['O1', 'Provide a counting activity with visual representations and a child-controlled answer flow.', 'Counting workflow test; screenshots; code inspection.'],
    ['O2', 'Provide shape-matching and level-selection puzzle activities.', 'Puzzle workflow tests; level availability record.'],
    ['O3', 'Provide guided tracing practice and a transparent geometric score.', 'Tracing interaction tests; scoring fixtures.'],
    ['O4', 'Persist and restore local progress while allowing gameplay to continue if storage fails.', 'Storage tests for valid, invalid and unavailable states.'],
    ['O5', 'Load learning content from the configured database or bundled fallback.', 'API integration and fallback tests.'],
  ], [700, 3400, 3400]),
  heading('1.4 Scope and Limitations', 2),
  body('Observed scope includes web routes for math, puzzles, and tracing; a content endpoint with Zod validation; bundled content files; a MongoDB learning-content read path; a browser-local progress module; progress backup/restore controls; and an installable web-app shell in the repository. The deployed site shows these activity entry points, but not every listed control has been exhaustively tested in this sample.'),
  body('The repository does not implement the planned Supabase account and cloud-sync layer. Progress is tied to browser local storage, so clearing site data can remove it unless a backup has been exported. No evidence supplied here proves that the system meets a load-time target, runs reliably offline on school hardware, or has been reviewed by a Nepali-language educator. Voice, teacher dashboards, parent reports, and adaptive analytics are outside current scope.'),
]);
page(main, '1.5 Development Methodology and Report Organization', [
  heading('1.5 Development Methodology', 2),
  body('A suitable description of this project is incremental development: a small foundation was established, then content loading, tracing geometry and scoring, activity screens, and progress support were added in slices. The repository’s PHASES.md and MEMORY.md provide dated records from 6 October 2026. Those records describe the scoring engine and content endpoint as implemented, while numerous planned account, sync, curriculum, and device-evaluation tasks remain unchecked. A final report should reconcile those records with commit history and the version actually demonstrated.'),
  body('An incremental approach is appropriate for interactive learning software because each slice can be inspected before dependent features are built. For example, the tracing score engine can be exercised with geometric fixtures without a full account system. The approach also has a risk: planning documents can describe future intentions more broadly than the shipped product. A requirements-to-evidence table helps prevent the report from presenting a roadmap as a delivered feature.'),
  heading('1.6 Report Organization', 2),
  body('Chapter 1 defines the setting, problem, objectives, boundaries, and process. Chapter 2 reviews early-mathematics guidance, multimedia learning, accessible interaction, and related products. Chapter 3 documents requirements, feasibility, data flows, application architecture, data representation, interface design, and algorithms. Chapter 4 describes the tools and three modules, then presents unit, system, acceptance, and quality evidence. Chapter 5 evaluates each objective, records lessons, and prioritizes future work. The references list only cited sources. Appendices contain system screenshots, selected source excerpts, supervisor records, schedule evidence, research instruments, and a member contribution table.'),
  note('Model report convention: “implemented,” “tested,” “observed,” and “planned” are used as separate evidence categories.'),
]);

// CHAPTER 2 — literature and related work.
page(main, 'Chapter 2: Background and Literature Review', [
  heading('2.1 Background Study: Early Mathematics', 2),
  body('Early mathematical understanding includes quantity, number, operations, geometry, patterns, measurement, and the language used to describe relationships. The National Research Council (2009) identifies early mathematics as an important foundation and emphasizes that young children can develop mathematical competence when they have meaningful opportunities to learn. Frye et al. (2013) recommend teaching number and operations through developmental progressions, monitoring what children know, and connecting informal mathematical experiences to more formal ideas.'),
  body('These recommendations support a design in which counting is connected to a visible set of objects and a child action. Sikaru’s counting screen uses fruit icons and offers multiple representations: fruit objects, touch-and-count, boxes, a dot picture, and a number walk. The use of multiple representations can create opportunities to compare ways of seeing quantity. It does not prove that a learner makes that connection; success must be checked with appropriately designed tasks and adult observation.'),
  body('A shared display also changes the social arrangement. A child acts, the group watches, and a teacher may prompt a description. The software is therefore one resource in an adult-mediated activity. It should not be described as an autonomous curriculum or substitute for manipulatives, conversation, or teacher judgment.'),
  heading('2.1.1 Terms used in this report', 3),
  table(['Term', 'Working definition for this report'], [
    ['Concrete representation', 'An object or manipulable image used to make a quantity or action visible.'],
    ['Pictorial representation', 'A drawing, layout, or diagram that represents mathematical relationships.'],
    ['Formative feedback', 'Information returned during activity that can guide the next attempt.'],
    ['Shared-screen activity', 'A digital task controlled by one learner while others can observe the display.'],
  ], [2100, 4700]),
]);
page(main, '2.1.2 Educational Principles and Research', [
  body('The joint position statement by the National Association for the Education of Young Children and the National Council of Teachers of Mathematics (2010) describes accessible mathematics for ages three to six as a foundation for later learning. The National Research Council (2009) reviews the importance of meaningful early mathematics, while Frye et al. (2013) provide practice recommendations on developmental progressions, monitoring, and connections between informal and formal ideas. Together, these sources support purposeful, age-aware activity design; they do not evaluate Sikaru.'),
  body('Mayer (2021) reviews evidence-based principles for coordinating words and graphics and reducing irrelevant processing. Hirsh-Pasek et al. (2015) caution against treating taps or visual activity as learning by themselves. Sikaru’s Look, Make, Answer pattern can be analyzed through these ideas: the child sees a representation, manipulates it, then answers. A useful comparison asks whether a task makes a concept visible, whether the learner action represents it, whether feedback supports reflection, and whether an adult can guide interaction. Whether children understand and transfer the concept must be measured separately.'),
  body('A tracing score is a geometric signal about similarity to a template, not a definitive handwriting assessment. A learner-facing page should present it as gentle practice feedback and be reviewed by educators. Claims about persistence or learning need observation or a study rather than design intention.'),
  heading('2.1.3 Accessibility and young learners', 3),
  body('WCAG 2.2 includes criteria for text alternatives, focus, and pointer interaction (World Wide Web Consortium, 2023). Sikaru’s design notes set large controls and contrast as goals, but no complete accessibility audit was supplied. Evaluation should include pointer and keyboard checks, display-size review, and users representative of the intended setting.'),
]);
page(main, '2.2 Review of Related Work: Existing Products', [
  body('Khan Academy Kids publicly describes a broad early-learning program for ages two to eight, including mathematics from counting and shapes through addition and problem solving, with activities intended to adapt to a learner’s level (Khan Academy, n.d.). It is a relevant comparator because it covers an overlapping age range and early-math topics. Its public description presents an individual app experience; this report does not claim that the platform lacks classroom use, nor does it infer internal algorithms from the marketing page.'),
  body('PBS KIDS presents web and app games that connect play to early mathematical ideas (PBS KIDS for Parents, n.d.). These examples show how familiar scenarios and game actions can be used to discuss quantity, matching, and reasoning. Like other public product descriptions, they establish the visible offering, not independent evidence of outcomes or a complete technical workflow.'),
  body('Sikaru’s differentiating design target is a browser-based shared-screen flow that combines math, puzzles, and tracing in one site and uses Nepali labels alongside English labels. A distinctive context does not automatically establish novelty. The related-work section should compare the dimensions listed in Table 2.2, note the source and date for each product, and recognize that competing products change over time.'),
  ...figure('Figure 2.1', 'Conceptual learner journey for an early-learning app (inferred from public descriptions; not internal platform design)', [
    { x: 310, y: 55, w: 280, h: 55, label: 'Adult selects a learning goal', shape: 'external' },
    { x: 310, y: 145, w: 280, h: 55, label: 'App presents meaningful task' },
    { x: 310, y: 235, w: 280, h: 55, label: 'Learner acts and explains' },
    { x: 310, y: 325, w: 280, h: 55, label: 'Feedback guides next attempt' },
    { x: 310, y: 415, w: 280, h: 55, label: 'Adult and learner reflect' },
  ], [[0,1],[1,2],[2,3],[3,4],[4,1]], { maxHeight: 340 }),
  body('Note. This is a conceptual synthesis, not a reverse-engineered flowchart of Khan Academy Kids or PBS KIDS.', { indent: { firstLine: 0 } }),
]);
page(main, '2.2.1 Comparative Review', [
  ...addTable(main, '2.1', 'Comparison of sources and visible product characteristics',
    ['Source / system', 'Main contribution or visible scope', 'Relevance to Sikaru', 'Caution'], [
      ['Frye et al. (2013)', 'Practice guide for early mathematics progressions and instruction.', 'Supports progression and purposeful math activity.', 'Guidance is not a Sikaru evaluation.'],
      ['Hirsh-Pasek et al. (2015)', 'Framework connecting active engagement to meaningful learning and social interaction.', 'Supports evaluating the action-to-learning link.', 'Framework does not certify any app.'],
      ['Khan Academy Kids', 'Early math activities for ages 2–8; public product page describes adaptive levels.', 'Overlapping age group and math scope.', 'Product page is not independent outcome evidence.'],
      ['PBS KIDS games', 'Playful early math activities and matching / quantity scenarios.', 'Shows familiar game-based representations.', 'Public examples do not establish classroom fit.'],
      ['Sikaru', 'Shared-screen web app with math, puzzle and tracing areas.', 'Combines modules and a Nepali-English context.', 'Classroom performance and learning benefit need study.'],
    ], [1500, 2400, 1800, 1600]),
  body('A critical comparison should avoid counting feature lists as learning evidence. For instance, offering five representations does not show that learners understand the relationship between them. A stronger comparison links each feature to a learning objective, an interaction, a feedback rule, and an evaluation measure.'),
]);
page(main, '2.3 Critical Gap Identification', [
  body('The review suggests several design questions rather than a simple “no existing app does this” claim. First, a shared screen calls for large, visible interactions and a clear turn-taking flow. Second, beginning learners may benefit from acting on a representation before selecting a symbolic answer. Third, early writing support should make guidance visible and should not treat geometric similarity as a substitute for educator judgment. Fourth, language and glyph accuracy must be locally reviewed.'),
  body('Sikaru’s project contribution is a locally configurable combination of activities: an object-based counting flow, puzzle pages, and a tracing screen with guide stages; content can be supplied by MongoDB or bundled data; and progress is stored in the browser with an export/restore route. The tracing engine separately scores coverage, precision, direction, and order. These are implementation contributions. Whether they meet classroom needs remains an empirical question.'),
  body('Table 2.2 converts each proposed gap into a testable question. This is more defensible than claiming the system fills every gap completely. If participants reveal that a teacher cannot quickly select a lesson, that is a remaining usability gap even if the route exists. If a child misunderstands a Nepali glyph guide, technical template validity is not enough; local content review is needed.'),
  ...addTable(main, '2.2', 'Gap, Sikaru response, and evidence still required',
    ['Potential gap', 'Current design response', 'Evidence still required'], [
      ['Shared screen may be hard to use at distance.', 'Large cards and a large central activity surface.', 'Readability checks on target display and at back-row distance.'],
      ['Digital activity may ask for an answer without showing a concept.', 'Counting offers visual forms and staged interaction.', 'Task observation and transfer question on a new quantity.'],
      ['Tracing feedback may focus only on final shape.', 'Score engine includes direction and order dimensions.', 'Educator review and testing with varied child-like strokes.'],
      ['Connectivity may interrupt content.', 'Bundled JSON fallback is implemented for supported content.', 'Network-off tests for each route and first-load state.'],
      ['Progress may be lost between sessions.', 'Local persistence and backup/restore controls are visible.', 'Browser restart, invalid backup, and restore workflow tests.'],
    ], [1800, 2300, 3200]),
]);

// CHAPTER 3 — structured analysis and system design.
page(main, 'Chapter 3: System Analysis and Design', [
  heading('3.1 System Analysis', 2),
  body('The analysis uses a structured view of the present system because the application’s documented flow centers on requests, data stores, and transformations. Diagrams show the current web application, not every future-state feature in the planning documents. In particular, accounts, cloud progress, class rosters, and automatic synchronization are not included as implemented services.'),
  heading('3.1.1 Actors and system boundary', 3),
  body('The child is the primary activity user. The teacher or caregiver selects the module, helps interpret prompts, and may provide verbal guidance. The class is an audience for the shared display rather than a separately authenticated role. The external systems currently relevant to the software boundary are the MongoDB learning-content collection, bundled JSON files used as fallback, and browser local storage for progress. No learner account service is evidenced in the current source.'),
  heading('3.1.2 Functional requirements', 3),
  ...addTable(main, '3.1', 'Functional requirements and verification approach',
    ['ID', 'Requirement', 'Priority', 'Verification evidence'], [
      ['FR-01', 'Display entry points for Math, Puzzles and Trace.', 'Must', 'Home route inspection and navigation test.'],
      ['FR-02', 'Present counting with a staged visual interaction.', 'Must', 'Counting workflow test.'],
      ['FR-03', 'Allow a child to match shapes and browse puzzle levels.', 'Must', 'Matching and level-selector tests.'],
      ['FR-04', 'Allow tracing practice with guide and reduced-help controls.', 'Must', 'Pointer and stage-transition tests.'],
      ['FR-05', 'Return validated learning content from MongoDB or bundled JSON.', 'Must', 'API success, schema rejection and fallback tests.'],
      ['FR-06', 'Record and restore browser-local progress backup.', 'Should', 'Local storage export/restore tests.'],
    ], [750, 3100, 850, 2600]),
  heading('3.1.3 Non-functional requirements', 3),
  ...addTable(main, '3.2', 'Non-functional requirements: target vs. verified evidence',
    ['Area', 'Illustrative requirement', 'Status in supplied evidence'], [
      ['Performance', 'Responsive interaction; measure load and pointer latency.', 'No device timing data supplied.'],
      ['Security / privacy', 'Do not expose DB credentials or collect unnecessary child data.', 'No account layer in source; audit deployment logs and storage.'],
      ['Usability / access', 'Large controls, clear labels and accessible input.', 'Intent visible; child study and WCAG audit absent.'],
      ['Reliability', 'Supported activities return content when DB is unavailable.', 'Fallback code exists; system failure test is needed.'],
    ], [1300, 2900, 3100]),
  heading('3.1.4 Feasibility Study', 3),
  body('Technical feasibility is supported by a common web stack, pure scoring functions, and a content fallback. Operational feasibility depends on the teacher’s ability to launch a task and on display input support. Economic feasibility cannot be quantified without actual hosting, domain, hardware, and maintenance costs; those should be recorded from receipts or provider plans rather than estimated as facts.'),
]);
page(main, '3.1.4 Context Diagram and Use Case', [
  body('The context diagram puts the web application inside a boundary and shows the main external actors and stores. Data-flow arrows describe broad exchanges, not a claim that every activity currently writes the same progress fields.'),
  ...figure('Figure 3.1', 'Context-level data flow for the current Sikaru application', [
    { x: 45, y: 100, w: 200, h: 75, label: 'Child /|learner', shape: 'external' },
    { x: 45, y: 275, w: 200, h: 75, label: 'Teacher /|caregiver', shape: 'external' },
    { x: 345, y: 175, w: 245, h: 90, label: 'Sikaru web|application' },
    { x: 665, y: 80, w: 200, h: 75, label: 'MongoDB|content', shape: 'store' },
    { x: 665, y: 200, w: 200, h: 75, label: 'Bundled JSON|content', shape: 'store' },
    { x: 665, y: 320, w: 200, h: 75, label: 'Browser local|progress', shape: 'store' },
  ], [[0,2,'activity input'],[1,2,'selection / guidance'],[2,3,'optional content read'],[2,4,'fallback content'],[2,5,'progress read/write']], { maxHeight: 320 }),
  body('The teacher interaction is modeled as selection and guidance; there is no implemented teacher dashboard in the current source. Progress is local to the browser, not a central classroom account. These boundaries should be reflected in the report’s claims and in the privacy discussion.'),
]);
page(main, '3.1.5 DFD Level 1', [
  body('At Level 1, the application is divided into activity presentation, content retrieval, and progress handling. Math, puzzle, and trace pages are user-facing activity areas. The content route validates a requested content type, queries MongoDB within a short time budget, and returns bundled JSON when a database lookup fails. The progress module reads and writes a single browser-local key and validates restored JSON before accepting it.'),
  ...figure('Figure 3.2', 'Level 1 data-flow diagram', [
    { x: 35, y: 80, w: 180, h: 70, label: 'Learner /|teacher', shape: 'external' },
    { x: 300, y: 65, w: 235, h: 75, label: '1. Activity|pages' },
    { x: 300, y: 200, w: 235, h: 75, label: '2. Content|service' },
    { x: 300, y: 335, w: 235, h: 75, label: '3. Progress|service' },
    { x: 655, y: 170, w: 205, h: 70, label: 'D1 MongoDB|content', shape: 'store' },
    { x: 655, y: 280, w: 205, h: 70, label: 'D2 JSON|bundles', shape: 'store' },
    { x: 655, y: 390, w: 205, h: 70, label: 'D3 Local|storage', shape: 'store' },
  ], [[0,1,'selection / input'],[1,2,'content request'],[2,4,'query'],[2,5,'fallback'],[1,3,'result'],[3,6,'save / restore']], { maxHeight: 380 }),
  body('The diagram is intentionally scoped to current flows. A deployment-specific database, authentication service, or classroom roster should only be added if it exists in the final version.'),
]);
page(main, '3.1.6 DFD Level 2: Content Loading', [
  body('The content API accepts one of the supported kinds: math-counting, shape-pairs, or prewriting. It validates the query parameter, selects the corresponding Zod schema, tries to connect to MongoDB with a 1.5-second lookup budget, validates returned documents, merges by stable item identifier where appropriate, and returns the data. If database access or parsing fails, the route returns validated bundled content and logs a sanitized error.'),
  ...figure('Figure 3.3', 'Level 2 flow for content retrieval and fallback', [
    { x: 315, y: 45, w: 270, h: 55, label: 'Receive kind query' },
    { x: 315, y: 130, w: 270, h: 55, label: 'Validate supported kind' },
    { x: 315, y: 215, w: 270, h: 55, label: 'Attempt bounded DB read' },
    { x: 65, y: 330, w: 280, h: 65, label: 'Validate & merge database records', shape: 'store' },
    { x: 555, y: 330, w: 280, h: 65, label: 'Validate bundled fallback', shape: 'store' },
    { x: 315, y: 445, w: 270, h: 55, label: 'Return JSON response' },
  ], [[0,1],[1,2],[2,3,'available'],[2,4,'timeout / error / empty'],[3,5],[4,5]], { maxHeight: 360 }),
  body('An invalid kind returns a 400 response rather than choosing a default. A robust system test should exercise invalid kinds, valid database results, empty database results, malformed records, and unavailable database behavior. The diagram is based on app/api/content/route.ts.'),
]);
page(main, '3.2.1 Architecture Design', [
  heading('Layered architecture', 3),
  body('The presentation layer consists of Next.js App Router pages and React activity components. Activity logic controls stages, visual state, pointer/touch interaction, and feedback. The content route is a server-side boundary for MongoDB access and Zod validation. Bundled JSON provides local content for defined types. Browser local storage holds progress records in the current design. A service worker and manifest support installation and caching; they should not be described as a complete offline-sync solution.'),
  ...figure('Figure 3.4', 'Current layered architecture and persistence boundary', [
    { x: 270, y: 45, w: 360, h: 60, label: 'Child / teacher browser' },
    { x: 270, y: 130, w: 360, h: 60, label: 'Next.js route and React interface' },
    { x: 270, y: 215, w: 360, h: 60, label: 'Activity modules and TypeScript engines' },
    { x: 40, y: 325, w: 255, h: 70, label: 'MongoDB learning_content', shape: 'store' },
    { x: 325, y: 325, w: 255, h: 70, label: 'Bundled JSON content', shape: 'store' },
    { x: 610, y: 325, w: 255, h: 70, label: 'Browser local progress', shape: 'store' },
  ], [[0,1],[1,2],[2,3,'optional server read'],[2,4,'bundled fallback'],[2,5,'local persistence']], { maxHeight: 320 }),
  body('The browser does not directly query MongoDB. The content route acts as the application boundary. Unlike the original planning architecture, the currently checked-in implementation does not include Supabase Auth or PostgreSQL progress storage.'),
]);
page(main, '3.2.2 Database and Data Schema Design', [
  body('The project has two distinct data concerns. Learning content is document-shaped and can be served from the MongoDB learning_content collection; matching JSON files are bundled with the application. Progress is stored separately in local storage under the key sikaru-learning-progress-v1. It is not a relational user schema and it is not synchronized across devices.'),
  ...figure('Figure 3.5', 'Current logical data model (not a relational ERD)', [
    { x: 50, y: 95, w: 250, h: 105, label: 'Content item|id, kind, title / glyph|activity-specific fields', shape: 'store' },
    { x: 325, y: 95, w: 250, h: 105, label: 'Activity result|attempts, bestStars|updatedAt', shape: 'store' },
    { x: 600, y: 95, w: 250, h: 105, label: 'Local progress map|activityId → result|browser storage', shape: 'store' },
    { x: 325, y: 300, w: 250, h: 65, label: 'Activity id links progress to activity' },
  ], [[0,3,'activity id'],[1,3,'result fields'],[3,2,'map entry']], { maxHeight: 300 }),
  ...addTable(main, '3.3', 'Data objects and fields visible in the implementation',
    ['Object', 'Example fields / constraints', 'Storage / caveat'], [
      ['Counting content', 'id, kind, title, question, answer, objects[]; answer agrees with object count.', 'MongoDB or bundled math-counting.json.'],
      ['Shape pairs', 'id, kind, title, pairs[] with shape and label.', 'MongoDB or bundled shape-pairs.json.'],
      ['Pre-writing content', 'id, kind, name, glyph, path, start, direction; optional group metadata.', 'MongoDB or bundled prewriting/extended content.'],
      ['ActivityProgress', 'attempts, bestStars 0–3, updatedAt ISO string.', 'Local storage map indexed by activity id.'],
    ], [1500, 3500, 1700]),
  body('A real schema chapter should include the exact Zod schema, field types, indexes, and example documents. Do not draw foreign-key relationships to account entities that are not in the current implementation.'),
]);
page(main, '3.2.3 Interface Design', [
  body('The interface uses three module cards as the entry point. Activity pages keep navigation in a top bar, place the task in a central area, and provide help actions near the bottom. Math uses a step selector and representation selector. Tracing presents group selectors, a row of stroke/character choices, five guidance stages, a paper-like drawing field, and undo/clear/next controls. The sample screenshots in Appendix A show representative initial states.'),
  body('The following text wireframe is deliberately schematic; it is not a claim about pixel-perfect dimensions. A design chapter should include annotated screenshots or a drawing file, followed by a short explanation of interaction priorities, language, contrast, and touch reach.'),
  paraNoIndent('┌──────────────────────────────────────────────────────────────┐'),
  paraNoIndent('│ ← BACK                 ACTIVITY TITLE              LEVEL / 🌱 │'),
  paraNoIndent('├──────────────────────────────────────────────────────────────┤'),
  paraNoIndent('│                  STAGE: LOOK → MAKE → ANSWER                  │'),
  paraNoIndent('│                                                              │'),
  paraNoIndent('│                 LARGE VISUAL TASK / CANVAS                    │'),
  paraNoIndent('│                                                              │'),
  paraNoIndent('├──────────────────────────────────────────────────────────────┤'),
  paraNoIndent('│   [Need a hint?]     [Ask your teacher]         [Next →]      │'),
  paraNoIndent('└──────────────────────────────────────────────────────────────┘'),
  caption('Figure 3.6', 'Schematic classroom activity wireframe'),
  body('The live design should be checked against actual viewing distance and input devices. A control can be large on a laptop yet still be hard to reach on a mounted board. Color should not be the only carrier of correctness or state. Labels in Nepali should be reviewed by a competent language educator.'),
]);
page(main, '3.3 Algorithmic Details: Tracing Score', [
  body('Tracing evaluation is a geometric comparison between user strokes and a template. The implementation resamples strokes to a fixed point count, optionally normalizes user coordinates to a supplied box, calculates coverage and precision by nearest-point distance, calculates direction from stroke endpoints, and estimates order by matching user strokes to their nearest template stroke and counting inversions. Active weighted metrics are normalized before applying star thresholds.'),
  ...figure('Figure 3.7', 'Tracing-score pipeline implemented in TypeScript', [
    { x: 315, y: 45, w: 270, h: 54, label: 'Capture user stroke points' },
    { x: 315, y: 125, w: 270, h: 54, label: 'Normalize and resample' },
    { x: 315, y: 205, w: 270, h: 54, label: 'Compute coverage / precision' },
    { x: 315, y: 285, w: 270, h: 54, label: 'Compute direction / order' },
    { x: 315, y: 365, w: 270, h: 54, label: 'Normalize weighted score' },
    { x: 315, y: 445, w: 270, h: 54, label: 'Map score to 0–3 stars' },
  ], [[0,1],[1,2],[2,3],[3,4],[4,5]], { maxHeight: 340 }),
  paraNoIndent('Illustrative pseudocode:'),
  paraNoIndent('INPUT userStrokes, templateStrokes, optionalBounds'),
  paraNoIndent('normalize user coordinates when bounds are supplied; resample both paths'),
  paraNoIndent('coverage ← template points near any user point / template point count'),
  paraNoIndent('precision ← user points near any template point / user point count'),
  paraNoIndent('direction ← endpoint agreement; order ← inverse-pair score'),
  paraNoIndent('score ← weighted active metrics / sum of active weights'),
  paraNoIndent('RETURN component scores, normalized score, and threshold-based stars'),
]);
page(main, '3.3.1 Content and Progress Algorithms', [
  heading('Content fallback', 3),
  body('Content retrieval validates the kind parameter before attempting a database request. The server applies a time budget to MongoDB connection, reads the matching collection documents, validates them, merges records with bundled items using stable ids, and returns JSON. If the read or parsing step fails, the route catches the error and parses bundled items before returning a response. The safe error description redacts connection strings before logging.'),
  heading('Local progress update', 3),
  body('When a valid activity result is recorded, the progress utility parses existing local storage, increments the attempt count, keeps the maximum of previous and new stars, writes an ISO timestamp, stores the serialized map, and dispatches a custom change event. Invalid activity ids or star values are ignored. If local storage fails, gameplay can continue, although persistence is unavailable.'),
  heading('Restore validation', 3),
  body('Restore parses the provided JSON, requires an object map, validates every activity id, nonnegative integer attempts, bestStars from zero to three, and a parseable timestamp, and only then writes the data. This all-or-nothing check prevents an invalid backup from partially replacing the stored map.'),
  body('These algorithms are implementation details, not proof of reliability. Boundary tests should cover malformed JSON, empty maps, storage exceptions, unknown content kinds, MongoDB timeout, and an invalid record inside a response.'),
]);

// CHAPTER 4 — implementation and test reporting.
page(main, 'Chapter 4: Implementation and Testing', [
  heading('4.1 Implementation', 2),
  body('The system is implemented as a Next.js App Router project with React and TypeScript. The package manifest lists Next.js 16.3.8, React 19.2.8, TypeScript 5, Tailwind CSS 4, Zod 4, MongoDB 7, Mongoose 9, Vitest 4, and ESLint 9. The deployed browser pages show the interactive product; repository files show the implementation boundaries. Versions in a final report should be rechecked against the lockfile used for the submitted build.'),
  ...addTable(main, '4.1', 'Tools and technologies identified in the project',
    ['Layer', 'Technology', 'Role in this project'], [
      ['Application', 'Next.js App Router / React', 'Routes, page rendering and interactive components.'],
      ['Language', 'TypeScript', 'Activity state, geometry and content types.'],
      ['Styling', 'Tailwind CSS 4 and project CSS', 'Responsive layout and visual tokens.'],
      ['Validation', 'Zod 4', 'Validate query kinds, records and tracing templates.'],
      ['Content store', 'MongoDB Node driver; bundled JSON', 'Optional content source with fallback.'],
      ['Testing', 'Vitest 4', 'Geometry, scoring and schema test cases.'],
      ['Deployment shell', 'Manifest and service worker', 'Installability and resource caching support.'],
    ], [1500, 2300, 2900]),
  body('The repository contains no Supabase package and no account routes in the reviewed source. Therefore, planned sign-in, learner profiles, cross-device progress, and cloud synchronization should be listed as future work unless a later branch adds them.'),
]);
page(main, '4.1.2 Math Module Implementation', [
  body('The math section includes a counting activity that starts with a bundled lesson and requests updated content from /api/content?kind=math-counting. If that request fails, the starter lesson remains usable. The activity stores its current representation and stage in React state. It offers Fruit, Touch & count, Fill boxes, Dot picture, and Number walk representations. The child moves through Look, Make, and Answer. The component prevents entering the Make stage before the initial watch stage has been completed.'),
  body('The deployed /math page also presents group/operation choices such as Add, Take away, Groups, and Share, while /math/addition displays representation choices such as Objects, Number line, Ten frame, Parts, and Story. The existence of a screen does not verify every answer rule or level transition. A final implementation section should include screenshots of each completed state and link those behaviors to methods and source files.'),
  body('A useful implementation explanation maps user action to state change: selecting a representation resets the stage and built items; adding an object is accepted only in the build stage and only once; a correct number selection records three stars and changes the activity to its completion state; an incorrect answer gives a retry prompt. These rules make test cases derivable from behavior.'),
  body('The sample reports three stars on a correct counting answer in code. That is a software reward rule; it is not an empirical measure of mathematical mastery. A separate study would need independent tasks and an appropriate design to test learning.'),
]);
page(main, '4.1.3 Puzzle Module Implementation', [
  body('The puzzle landing screen provides links to puzzle levels, drag-to-match, and photo puzzle activities. The matching screen presents circle, star, and triangle shapes and asks the learner to drag each item to a matching shadow. It includes a hint panel and a teacher prompt. The levels screen presents a sequence from matching through sorting, patterns, shape identification, and multi-piece builds; the live page shows several levels locked.'),
  body('A correct report should distinguish a navigable level card from a playable level. The project plan proposes a skill ladder and several puzzle types, but a locked card is not evidence that the corresponding activity has been implemented. System tests should record what happens when level 1 is selected, what locked levels do, how drag/drop behaves with touch or mouse, and how the system responds to an incorrect target.'),
  body('The puzzle interaction is suitable for a shared-screen setting because the shape and target can be visible to observers. Usability evidence should still measure whether the child can tell which shape is being dragged, whether the drop target is large enough, and whether the activity gives clear feedback after release. Those questions are not answered by the screenshot alone.'),
  body('The report can include a state model: ready → dragging → matched or returned-to-origin → completed. If the actual component has additional states, use the implementation as the source of truth and update both diagram and test cases.'),
]);
page(main, '4.1.4 Tracing Module Implementation', [
  body('The tracing practice page loads templates from content sources and lets a learner choose categories that include first strokes, shapes, numbers, Nepali alphabet, and English letters. It displays guidance options labeled Watch, Follow dots, Trace line, Try alone, and From memory. The drawing surface uses pointer input and provides undo, clear, and next controls. The repository’s scoring functions are pure TypeScript and accept normalized point arrays or user bounds.'),
  body('The underlying scoring design uses 64 resampled points and default tolerance 0.08. Active weights are coverage .30, precision .23, direction .25, and order .22. The star thresholds in constants.ts are .80 for three stars, .60 for two, and .35 for one. These values are engineering choices. They need tuning against representative drawings and expert review before the score is described as pedagogically valid.'),
  body('The sample should explain any disabled metrics by guide stage. It should also describe whether the user can retry, when a score is recorded, whether the system stores raw strokes, and how malformed templates are rejected. The current source comments and project rules emphasize not storing raw child strokes; this should be rechecked in all data paths before making a privacy guarantee.'),
  body('A screenshot communicates screen structure but not stroke latency, scoring fairness, or the correctness of Nepali character paths. Those properties require device and content review.'),
]);
page(main, '4.1.5 Content and Progress Implementation', [
  body('Content is stored in JSON files for counting, shape pairs, pre-writing, and extended traces. The seed script validates and upserts the supported records into MongoDB. The API route supports three content kinds and protects the application from malformed records through Zod validation. A MongoDB connection is optional at runtime because the route returns bundled content when the database path fails.'),
  body('Progress is represented as an object keyed by activity id. Each value includes attempts, bestStars, and updatedAt. The storage key is versioned, allowing later migrations to be considered. The UI exposes Save backup and Restore controls. This approach is simple and has no server costs per attempt, but it is browser-specific, can be deleted by site-data cleanup, and does not support a teacher viewing a class roster.'),
  body('The sample application should not be described as an offline-first synchronization platform. A service worker is present, but the architecture notes state that cloud sync is not implemented; local progress is saved in browser storage. A proper offline claim needs a cold-load test, cache inspection, activity-route test and a clear explanation of what data persists when connectivity returns.'),
  body('Build evidence should record the production commit, environment variables set by the deployment operator, and whether the public URL corresponds to the reviewed source revision. Do not place credentials or private URLs in an academic appendix.'),
]);
page(main, '4.2.1 Unit Testing', [
  body('The existing Vitest suite checks distance, normalization, equal-distance resampling, coverage, precision, direction, order, star conversion, combined scoring, hint independence and template-schema validation. The project log dated 6 October 2026 records 13 scoring/schema tests passing at that time. This is historical evidence, not a test run performed during creation of this sample. The submitted report should run the current suite and preserve the terminal output or CI record.'),
  ...addTable(main, '4.2', 'Representative unit tests and documented behavior',
    ['Test', 'Input / condition', 'Expected result', 'Evidence source'], [
      ['Geometry distance', 'Points (0,0) and (3,4).', 'Distance equals 5.', 'scoring.test.ts'],
      ['Normalization', 'Vertical points with a known bounding box.', 'Coordinates centered in unit box.', 'scoring.test.ts'],
      ['Coverage', 'Complete parallel stroke within tolerance.', 'Coverage equals 1.', 'scoring.test.ts'],
      ['Direction', 'Same path traced in reverse.', 'Coverage remains high; direction score is 0.', 'scoring.test.ts'],
      ['Order', 'Two strokes reversed.', 'Order score equals 0.', 'scoring.test.ts'],
      ['Stars', 'Scores at .80, .60, .35 and .3499.', '3, 2, 1 and 0 stars.', 'scoring.test.ts'],
      ['Template validation', 'Path point outside [0,1].', 'Schema rejects template.', 'scoring.test.ts'],
    ], [1350, 1950, 2000, 1400]),
  body('In a final results table, actual output and pass/fail should be recorded from the run performed by the group. A test name alone is not proof that a test passed on the submission revision.'),
]);
page(main, '4.2.2 System Testing and Bug-Fixing Record', [
  body('System testing verifies workflows across page, component, route, storage, and network boundaries. The following examples define a test plan, not results. Replace expected behavior with observed output and attach the browser/device and date. An offline test should distinguish a cached return visit from a first visit without a network.'),
  ...addTable(main, '4.3', 'System test plan (complete with observed results)',
    ['ID / workflow', 'Steps', 'Expected result', 'Actual / status'], [
      ['ST-01 Counting', 'Open Math → counting; build count; submit correct and incorrect answers.', 'Correct answer completes; incorrect answer gives retry.', '[Run and record]'],
      ['ST-02 Matching', 'Open puzzle matching; drag three shapes to their shadows.', 'Matched state appears only for correct target.', '[Run and record]'],
      ['ST-03 Trace', 'Draw, undo, clear, advance, and change guidance stage.', 'Controls affect only expected state.', '[Run and record]'],
      ['ST-04 Backup', 'Export progress; clear test profile; restore backup.', 'Progress returns; invalid JSON is rejected.', '[Run and record]'],
      ['ST-05 Content fallback', 'Disable DB or use test failure mode and request content.', 'Bundled validated records are returned.', '[Run and record]'],
      ['ST-06 Offline', 'Load, disconnect, reload activity, reconnect.', 'Record route availability and persistence accurately.', '[Run and record]'],
    ], [1150, 2350, 2050, 1150]),
  body('The repository progress log records a pointer drawing issue caused by reading event data in a deferred state updater; the fix captured coordinates synchronously. It also records removal of a failing remote font import and use of system fallbacks. These are project-log examples of defect and correction, but their dates and final regression status should be verified against commits before inclusion.'),
]);
page(main, '4.2.3 User Acceptance Testing (Illustrative Dataset)', [
  note(`SYNTHETIC TEACHING EXAMPLE ONLY — the values below are invented to demonstrate presentation. They are not Sikaru participant data and must not be described as a real UAT study. ${synthetic}`),
  body('A UAT report should name the participant type, sample size, recruitment method, tasks, environment, consent process, and analysis approach. The example below uses five fictional adult reviewers to show how a completion percentage could be calculated. It does not represent children or teachers who used Sikaru.'),
  ...addTable(main, '4.4', 'Synthetic task-completion example for report-writing practice only',
    ['Task', 'Completed (fictional n=5)', 'Illustrative rate', 'Example issue'], [
      ['Open a counting activity', '5 / 5', '100%', 'No example issue recorded.'],
      ['Identify next stage', '4 / 5', '80%', 'One fictional reviewer did not notice stage labels.'],
      ['Complete shape match', '4 / 5', '80%', 'One fictional reviewer missed the drag affordance.'],
      ['Restore backup file', '3 / 5', '60%', 'Fictional adults wanted clearer confirmation.'],
    ], [1900, 1550, 1200, 2050]),
  body('Illustrative calculation: task completion rate = participants who completed the task ÷ participants who attempted it × 100. For the second row, 4 ÷ 5 × 100 = 80%. A real study should report the raw counts, not only percentages, and should avoid generalizing from a very small convenience sample.'),
  body('The most useful outcome may be an observed breakdown and the resulting design change, rather than a high satisfaction score. A child-focused evaluation requires adult permission and an ethics process appropriate to the institution. Do not include identifiable child information.'),
]);
page(main, '4.3 Quality, Accessibility, and Limitations', [
  body('A quality discussion compares requirements with verified evidence. The current product design emphasizes large touch-friendly controls and gentle feedback. These are design goals. WCAG 2.2 includes testable criteria, but a formal conformance claim requires a scoped audit and should identify the level and pages tested. The project’s current materials do not contain a complete accessibility evaluation.'),
  ...addTable(main, '4.5', 'Evaluation checklist and evidence status',
    ['Quality dimension', 'Example check', 'Evidence status in this sample'], [
      ['Pointer / touch', 'Drag on target board, mouse and touch display.', 'Not measured here.'],
      ['Keyboard / focus', 'Reach controls and see focus state without pointer.', 'Not measured here.'],
      ['Contrast', 'Measure text and control contrast against applicable criterion.', 'Design token documented; not audited here.'],
      ['Performance', 'Record cold and warm load times on named devices.', 'No timing data supplied.'],
      ['Reliability', 'Check content fallback and storage exceptions.', 'Code path exists; full system results absent.'],
      ['Content accuracy', 'Educator reviews math examples and script-specific paths.', 'No signed content review supplied.'],
    ], [1500, 3000, 2200]),
  body('Limitations include browser-local progress, incomplete account and cloud-sync features, unverified offline behavior on classroom hardware, limited empirical feedback, and a need for local review of Nepali content. The tracing score is a geometric similarity heuristic. A small test set of engineered strokes cannot establish that stars align with teacher judgments or children’s learning.'),
  body('A careful limitation section improves the report because it makes the boundary of the evidence visible. It also lets future work be prioritized: evaluate the screen with teachers, review content, test touch hardware, and then decide whether progress synchronization is necessary.'),
]);

// CHAPTER 5 and REFERENCES.
page(main, 'Chapter 5: Conclusion and Recommendations', [
  heading('5.1 Conclusion', 2),
  body('The repository and deployed interface show a working foundation for Sikaru: a home page with three learning areas, an interactive counting flow, puzzle routes, a guided tracing surface, content validation with bundled fallback, a local progress model, and a geometric tracing score engine. This is a software implementation result. It is not evidence that children learned more, that teachers adopted the tool, or that it is accessible on every classroom display.'),
  ...addTable(main, '5.1', 'Objective-by-objective conclusion example',
    ['Objective', 'Illustrative status', 'Evidence and remaining work'], [
      ['O1 Counting activity', 'Partly achieved', 'Visible stages and representations; classroom comprehension untested.'],
      ['O2 Puzzles', 'Partly achieved', 'Matching and level navigation visible; locked-level scope needs verification.'],
      ['O3 Guided tracing', 'Partly achieved', 'Guide controls and score engine exist; template accuracy needs review.'],
      ['O4 Local progress', 'Implemented in source', 'Backup/restore controls and storage functions exist; system test needed.'],
      ['O5 Content fallback', 'Implemented in source', 'MongoDB route and bundled validation fallback exist; failure tests needed.'],
    ], [1750, 1600, 3350]),
  body('The objective status shown here is an example of cautious reporting. A group should use its approved objectives and observed test outcomes to determine its own status.'),
]);
page(main, '5.2 Lessons Learned and 5.3 Future Enhancements', [
  heading('5.2 Lessons Learned', 2),
  body('Technical lessons recorded in the project notes include the value of pure geometry/scoring functions for unit testing, the need to capture pointer coordinates before deferred state updates, and the importance of a local font fallback when a remote font module cannot compile. The group can connect these examples to code changes and regression evidence. Team lessons should be written by members from their own collaboration experience rather than invented for this sample.'),
  heading('5.3 Future Enhancements', 2),
  bullet('Run teacher-centered and classroom-device usability sessions with appropriate permission and a clear protocol.'),
  bullet('Have Nepali-language educators review glyph forms, stroke paths, labels, and learning order.'),
  bullet('Complete touch, keyboard, reduced-motion, contrast, and classroom-distance checks.'),
  bullet('Test offline route behavior and document which activities and assets work on a cold start.'),
  bullet('Consider account and cloud-sync functions only after privacy, ownership, and child-data requirements are settled.'),
  bullet('Tune tracing thresholds against a broader, ethically collected set and educator judgments.'),
  body('Future work should follow evidence. A dashboard is less urgent than verifying that the core activity is understandable and that the underlying content is accurate.'),
]);
page(main, 'References', [
  body('The following APA 7 references support the example discussion. Check every citation against the source version consulted and remove any reference that is not cited in the final group-authored report.', { indent: { firstLine: 0 } }),
  paraNoIndent('Frye, D., Baroody, A. J., Burchinal, M., Carver, S. M., Jordan, N. C., & McDowell, J. (2013). Teaching math to young children: A practice guide (NCEE 2014-4005). National Center for Education Evaluation and Regional Assistance, Institute of Education Sciences, U.S. Department of Education. https://ies.ed.gov/ncee/wwc/PracticeGuide/18', { indent: { left: 720, hanging: 720 }, spacing: { line: 300, after: 120 } }),
  paraNoIndent('Hirsh-Pasek, K., Zosh, J. M., Golinkoff, R. M., Gray, J. H., Robb, M. B., & Kaufman, J. (2015). Putting education in “educational” apps: Lessons from the science of learning. Psychological Science in the Public Interest, 16(1), 3–34. https://doi.org/10.1177/1529100615569721', { indent: { left: 720, hanging: 720 }, spacing: { line: 300, after: 120 } }),
  paraNoIndent('Khan Academy. (n.d.). Khan Academy Kids: Math support app. Retrieved December 10, 2026, from https://www.khanacademy.org/kids/math', { indent: { left: 720, hanging: 720 }, spacing: { line: 300, after: 120 } }),
  paraNoIndent('National Research Council. (2009). Mathematics learning in early childhood: Paths toward excellence and equity. The National Academies Press. https://doi.org/10.17226/12519', { indent: { left: 720, hanging: 720 }, spacing: { line: 300, after: 120 } }),
  paraNoIndent('National Association for the Education of Young Children, & National Council of Teachers of Mathematics. (2010). Early childhood mathematics: Promoting good beginnings. https://www.naeyc.org/sites/default/files/globally-shared/downloads/PDFs/resources/position-statements/psmath.pdf', { indent: { left: 720, hanging: 720 }, spacing: { line: 300, after: 120 } }),
  paraNoIndent('PBS KIDS for Parents. (n.d.). 11 fun math games from PBS KIDS. Retrieved December 10, 2026, from https://www.pbs.org/parents/thrive/pbs-kids-math-games', { indent: { left: 720, hanging: 720 }, spacing: { line: 300, after: 120 } }),
  paraNoIndent('Sikaru. (2026). Sikaru: Little steps, strong foundations [Web application]. https://sikaru.devstha.com.np/', { indent: { left: 720, hanging: 720 }, spacing: { line: 300, after: 120 } }),
  paraNoIndent('World Wide Web Consortium. (2023). Web content accessibility guidelines (WCAG) 2.2. https://www.w3.org/TR/WCAG22/', { indent: { left: 720, hanging: 720 }, spacing: { line: 300, after: 120 } }),
  body('The references above were checked against publisher, standards, and product pages for this sample. For a final report, keep the hanging indent, ensure the in-text author-year form matches the reference entry, and cite only sources actually used.'),
]);

// APPENDICES: verified live screenshots plus clearly illustrative templates.
page(appendices, 'Appendix A: Deployed System Screenshots — Home', [
  body('Captured from https://sikaru.devstha.com.np/ on 10 December 2026. The image documents the observed public build at that time; it does not prove every button was tested.', { indent: { firstLine: 0 } }),
  ...screenshot(await asset('sikaru-home-live.png'), 1, 'Home screen showing Math, Puzzles, Trace and local progress backup controls.'),
]);
page(appendices, 'Appendix A: Deployed System Screenshots — Counting', [
  body('The counting view shows fruit objects, the Look/Make/Answer stages, five representation selectors, and help controls. The particular lesson shown in this capture contains four fruit objects.', { indent: { firstLine: 0 } }),
  ...screenshot(await asset('sikaru-math-live.png'), 2, 'Counting activity in the initial Look stage.'),
]);
page(appendices, 'Appendix A: Deployed System Screenshots — Puzzle Levels', [
  body('The public level page displays a progression from matching through sorting, pattern recognition, and multi-piece builds. Several entries are visibly locked in the captured state.', { indent: { firstLine: 0 } }),
  ...screenshot(await asset('sikaru-puzzle-live.png'), 3, 'Puzzle level selection screen in the deployed build.'),
]);
page(appendices, 'Appendix A: Deployed System Screenshots — Tracing', [
  body('The practice screen exposes five guide stages and several content groups. This image is a visual record of the public interface, not an accessibility or handwriting-quality evaluation.', { indent: { firstLine: 0 } }),
  ...screenshot(await asset('sikaru-trace-live.png'), 4, 'Tracing practice with stroke group, guide-stage controls and paper-like drawing area.'),
]);
page(appendices, 'Appendix B: Key Code and Repository', [
  body('A concise code appendix should include only snippets necessary to explain an algorithm. The examples below paraphrase source behavior; a real submission should insert short verbatim excerpts from the submitted commit and explain each one.'),
  ...addTable(appendices, 'B.1', 'Implementation areas for code review',
    ['Area', 'Repository file', 'What it demonstrates'], [
      ['Scoring', 'app/engine/scoring/score.ts', 'Four geometric measures and star mapping.'],
      ['Progress', 'app/engine/progress.ts', 'Browser storage, validation, backup and restore.'],
      ['Content route', 'app/api/content/route.ts', 'Allowed kinds, schema parsing and bundled fallback.'],
      ['Counting activity', 'app/math/counting-activity.tsx', 'Stages, representations and answer feedback.'],
    ], [1500, 2750, 2850]),
  body('Repository URL: [Insert the group’s exact public GitHub repository URL and submitted commit/tag].'),
  note('Never include .env files, database credentials, personal access tokens, or private child data in the appendix.'),
]);
page(appendices, 'Appendix C: Supervisor Log Sheet', [
  body('Attach the authentic supervisor log sheet signed through the normal project process. The rows below are a blank organizational example only.'),
  caption('Table C.1', 'Blank supervisor-meeting log template'),
  table(['Date', 'Meeting topic / task reviewed', 'Supervisor comments', 'Signature'], [
    ['[Date]', '[Actual meeting topic]', '[Actual note]', '__________'], ['[Date]', '[Actual meeting topic]', '[Actual note]', '__________'],
    ['[Date]', '[Actual meeting topic]', '[Actual note]', '__________'], ['[Date]', '[Actual meeting topic]', '[Actual note]', '__________'],
    ['[Date]', '[Actual meeting topic]', '[Actual note]', '__________'],
  ], [1100, 2200, 2850, 950]),
  note('Do not fabricate a meeting, comment, or signature. Replace this page with the institution’s signed form.'),
]);
page(appendices, 'Appendix D: Gantt Chart', [
  body('The report brief requests the schedule actually followed. The following is an illustrative phase layout, not a historical schedule. Replace cells using dated commits, meeting notes, and submitted milestones.'),
  caption('Table D.1', 'Illustrative schedule template to replace with the actual project schedule'),
  table(['Work package', 'Sep', 'Oct', 'Nov', 'Dec', 'Evidence / actual dates'], [
    ['Requirements and design', '□', '□', '□', '□', '[Fill from records]'],
    ['Project foundation', '□', '■', '□', '□', '[Fill from records]'],
    ['Scoring and trace', '□', '■', '□', '□', '[Fill from records]'],
    ['Math and puzzle slices', '□', '□', '□', '□', '[Fill from records]'],
    ['Integration and fixes', '□', '□', '□', '□', '[Fill from records]'],
    ['Testing / feedback', '□', '□', '□', '□', '[Fill from records]'],
    ['Report / defense', '□', '□', '□', '□', '[Fill from records]'],
  ], [1900, 650, 650, 650, 650, 2600]),
  body('Legend: ■ marks only the one dated checkpoint documented in the example project log (scoring and foundation work in October 2026); □ is a placeholder, not proof that work was or was not performed. Rebuild this chart from the group’s own timeline.'),
]);
page(appendices, 'Appendix E: Example Interview and Survey Materials', [
  note('The questions below are a sample instrument, not proof that interviews took place. Get supervisor approval and consent before collecting data, especially from children.'),
  heading('Teacher / caregiver interview prompts', 3),
  ...[
    'What display or device is available during an ordinary lesson?',
    'How do children currently practice counting, matching, and early writing?',
    'Which parts of a shared-screen activity need adult explanation?',
    'What would make the text, controls, or feedback difficult to use?',
    'How should a learner retry after an incorrect answer?',
    'What evidence would persuade you that the activity supports the intended skill?',
  ].map((x, i) => body(`${i + 1}. ${x}`, { indent: { firstLine: 0 } })),
  heading('Adult usability rating example', 3),
  body('For each task, ask the adult observer to rate clarity from 1 (very unclear) to 5 (very clear), then add one optional comment. Report the number of participants and the distribution, not just the average. Do not ask a young child to provide personally identifying information.'),
]);
page(appendices, 'Appendix F: Work Division Table', [
  body('Each entry should describe work the named member actually completed. Use commits, design files, meeting records, and section ownership as supporting evidence. Do not divide credit based on planned work that was not completed.'),
  caption('Table F.1', 'Group work division table template'),
  table(['Member / ID', 'Contribution completed', 'Evidence / artifact', 'Member confirms'], [
    ['[Member A / ID]', '[Specific completed work]', '[Commit, file or record]', '[Initials]'],
    ['[Member B / ID]', '[Specific completed work]', '[Commit, file or record]', '[Initials]'],
    ['[Member C / ID]', '[Specific completed work]', '[Commit, file or record]', '[Initials]'],
    ['[Member D / ID]', '[Specific completed work]', '[Commit, file or record]', '[Initials]'],
  ], [1600, 2300, 2000, 1900]),
  body('For a group defense, all members should review the entire report, understand the diagrams and algorithms, and be able to explain limitations as well as successful features.'),
], { endBreak: false });

// Generate indexes from the figures and tables actually included.
const figureIndex = [
  'Figure 2.1  Conceptual learner journey for an early-learning app',
  'Figure 3.1  Context-level data flow for the current Sikaru application',
  'Figure 3.2  Level 1 data-flow diagram',
  'Figure 3.3  Level 2 flow for content retrieval and fallback',
  'Figure 3.4  Current layered architecture and persistence boundary',
  'Figure 3.5  Current logical data model (not a relational ERD)',
  'Figure 3.6  Schematic classroom activity wireframe',
  'Figure 3.7  Tracing-score pipeline implemented in TypeScript',
  'Figure A.1–A.4  Screenshots from the deployed system',
].map((x) => paraNoIndent(x));
const tableIndex = [
  'Table 1.1  Illustrative objectives and verification measures',
  'Table 2.1  Comparison of sources and visible product characteristics',
  'Table 2.2  Gap, Sikaru response, and evidence still required',
  'Table 3.1  Functional requirements and verification approach',
  'Table 3.2  Non-functional requirements: target vs. verified evidence',
  'Table 3.3  Data objects and fields visible in the implementation',
  'Table 4.1–4.5  Technology, test plans, synthetic UAT, and quality checks',
  'Table 5.1  Objective-by-objective conclusion example',
  'Table B.1  Implementation areas for code review',
  'Table C.1  Blank supervisor-meeting log template',
  'Table D.1  Illustrative schedule template',
  'Table F.1  Group work division table template',
].map((x) => paraNoIndent(x));
preliminary.splice(tablesPageStart + 1, tablesPageEnd - tablesPageStart - 2, ...tableIndex);
preliminary.splice(figuresPageStart + 1, figuresPageEnd - figuresPageStart - 2, ...figureIndex);
// Remove the final preliminary manual page break; the section break starts Chapter 1 on a new page.
preliminary.pop();

const footer = new Footer({ children: [new Paragraph({
  alignment: AlignmentType.CENTER,
  children: [new TextRun({ text: 'ILLUSTRATIVE SAMPLE — NOT FOR SUBMISSION  ·  ', font: 'Times New Roman', size: 18 }), new TextRun({ children: [PageNumber.CURRENT], font: 'Times New Roman', size: 18 })],
})] });
const header = new Header({ children: [new Paragraph({
  alignment: AlignmentType.RIGHT,
  children: [new TextRun({ text: 'Sikaru | Example for study and adaptation', font: 'Times New Roman', size: 17, italics: true, color: '666666' })],
})] });

const doc = new Document({
  creator: 'Sikaru Project — Illustrative Sample',
  title: 'Sikaru Final Report — 50-page Illustrative Sample',
  subject: 'Academic report sample with verified product observations and explicitly illustrative study templates',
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
    { properties: { page: { size: { width: pageWidth, height: 16838 }, margin: pageMargins }, titlePage: true }, children: cover },
    { properties: { type: 'nextPage', page: { size: { width: pageWidth, height: 16838 }, margin: pageMargins, pageNumbers: { start: 2, formatType: 'lowerRoman' } } }, headers: { default: header }, footers: { default: footer }, children: preliminary },
    { properties: { type: 'nextPage', page: { size: { width: pageWidth, height: 16838 }, margin: pageMargins, pageNumbers: { start: 1, formatType: 'decimal' } } }, headers: { default: header }, footers: { default: footer }, children: [...main, ...appendices] },
  ],
});

await fs.writeFile(output, await Packer.toBuffer(doc));
console.log(`Created ${output.pathname}`);
console.log(`Built ${preliminary.length} preliminary nodes, ${main.length} main nodes, and ${appendices.length} appendix nodes.`);
