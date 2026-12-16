import fs from 'node:fs/promises';
import {
  AlignmentType,
  Document,
  Footer,
  HeadingLevel,
  PageBreak,
  PageNumber,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';

const sourcePath = new URL('./Sikaru_Project_Proposal.md', import.meta.url);
const outputPath = new URL('./Sikaru_Project_Proposal.docx', import.meta.url);
const markdown = await fs.readFile(sourcePath, 'utf8');

function richText(text) {
  const runs = [];
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    if (match.index > cursor) runs.push(new TextRun(text.slice(cursor, match.index)));
    const token = match[0];
    if (token.startsWith('**')) {
      runs.push(new TextRun({ text: token.slice(2, -2), bold: true }));
    } else if (token.startsWith('*')) {
      runs.push(new TextRun({ text: token.slice(1, -1), italics: true }));
    } else {
      runs.push(new TextRun({ text: token.slice(1, -1), font: 'Consolas' }));
    }
    cursor = match.index + token.length;
  }
  if (cursor < text.length) runs.push(new TextRun(text.slice(cursor)));
  return runs;
}

const paragraphs = [];
const body = markdown.slice(markdown.indexOf('## Abstract'));
let paragraphLines = [];

function flushParagraph() {
  const text = paragraphLines.join(' ').trim();
  if (text) {
    paragraphs.push(new Paragraph({
      children: richText(text),
      alignment: AlignmentType.JUSTIFIED,
      spacing: { after: 150, line: 300 },
      widowControl: true,
    }));
  }
  paragraphLines = [];
}

for (const rawLine of body.split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line === '---') {
    flushParagraph();
    continue;
  }

  const heading3 = line.match(/^###\s+(.*)$/);
  const heading2 = line.match(/^##\s+(.*)$/);
  const bullet = line.match(/^-\s+(.*)$/);
  const numbered = line.match(/^(\d+)\.\s+(.*)$/);

  if (heading3 || heading2 || bullet || numbered) flushParagraph();

  if (heading2) {
    paragraphs.push(new Paragraph({
      text: heading2[1].replace(/\*\*/g, ''),
      heading: HeadingLevel.HEADING_1,
      keepNext: true,
      spacing: { before: 300, after: 120 },
    }));
  } else if (heading3) {
    paragraphs.push(new Paragraph({
      text: heading3[1].replace(/\*\*/g, ''),
      heading: HeadingLevel.HEADING_2,
      keepNext: true,
      spacing: { before: 220, after: 90 },
    }));
  } else if (bullet) {
    paragraphs.push(new Paragraph({
      children: richText(bullet[1]),
      bullet: { indent: 420 },
      spacing: { after: 90, line: 280 },
    }));
  } else if (numbered) {
    paragraphs.push(new Paragraph({
      children: [new TextRun({ text: `${numbered[1]}. `, bold: true }), ...richText(numbered[2])],
      indent: { left: 360, hanging: 240 },
      spacing: { after: 90, line: 280 },
    }));
  } else {
    paragraphLines.push(line);
  }
}
flushParagraph();

const cover = [
  new Paragraph({ text: 'KATHMANDU UNIVERSITY', alignment: AlignmentType.CENTER, spacing: { before: 800, after: 220 }, style: 'CoverUniversity' }),
  new Paragraph({ text: 'SEMESTER PROJECT PROPOSAL', alignment: AlignmentType.CENTER, spacing: { after: 820 }, style: 'CoverSubtitle' }),
  new Paragraph({ text: 'SIKARU', alignment: AlignmentType.CENTER, spacing: { after: 160 }, style: 'CoverTitle' }),
  new Paragraph({ text: 'A Classroom-First Early Learning Application', alignment: AlignmentType.CENTER, spacing: { after: 120 }, style: 'CoverDescription' }),
  new Paragraph({ text: 'Mathematics • Puzzles • Guided Writing Practice', alignment: AlignmentType.CENTER, spacing: { after: 850 }, style: 'CoverDescription' }),
  new Paragraph({ text: 'Submitted to Kathmandu University', alignment: AlignmentType.CENTER, spacing: { after: 100 } }),
  new Paragraph({ text: 'In partial fulfilment of the requirements for the semester project', alignment: AlignmentType.CENTER, spacing: { after: 420 } }),
  new Paragraph({ text: 'Prepared by: [Student Name]', alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ text: 'Student ID: [Student ID]', alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ text: 'Department / Programme: [Programme Name]', alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ text: 'Supervisor: [Supervisor Name]', alignment: AlignmentType.CENTER, spacing: { after: 420 } }),
  new Paragraph({ text: 'Kathmandu, Nepal', alignment: AlignmentType.CENTER, spacing: { after: 80 } }),
  new Paragraph({ text: '29 November 2026', alignment: AlignmentType.CENTER }),
  new Paragraph({ children: [new PageBreak()] }),
];

const doc = new Document({
  creator: 'Sikaru Project',
  title: 'Sikaru: A Classroom-First Early Learning Application — Semester Project Proposal',
  subject: 'Formal semester project proposal',
  description: 'Proposal prepared from the Sikaru project documentation and current repository.',
  styles: {
    default: {
      document: { run: { font: 'Times New Roman', size: 22, color: '202124' } },
      paragraph: { spacing: { line: 300, after: 150 } },
    },
    paragraphStyles: [
      { id: 'CoverUniversity', name: 'Cover University', basedOn: 'Normal', run: { font: 'Times New Roman', size: 28, bold: true, color: '17365D' } },
      { id: 'CoverSubtitle', name: 'Cover Subtitle', basedOn: 'Normal', run: { font: 'Times New Roman', size: 24, bold: true, color: '404040' } },
      { id: 'CoverTitle', name: 'Cover Title', basedOn: 'Normal', run: { font: 'Times New Roman', size: 48, bold: true, color: '17365D' } },
      { id: 'CoverDescription', name: 'Cover Description', basedOn: 'Normal', run: { font: 'Times New Roman', size: 24, color: '404040' } },
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Times New Roman', size: 30, bold: true, color: '17365D' }, paragraph: { outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Times New Roman', size: 24, bold: true, color: '365F91' }, paragraph: { outlineLevel: 1 } },
    ],
  },
  sections: [{
    properties: {
      page: { size: { width: 11906, height: 16838 }, margin: { top: 1270, right: 1270, bottom: 1270, left: 1524 } },
    },
    footers: {
      default: new Footer({ children: [new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun('Sikaru Project Proposal  •  '), new TextRun({ children: [PageNumber.CURRENT] })],
        border: { top: { color: 'B7C9D6', space: 6, style: 'single', size: 4 } },
      })] }),
    },
    children: [...cover, ...paragraphs],
  }],
});

await fs.writeFile(outputPath, await Packer.toBuffer(doc));
console.log(`Created ${outputPath.pathname}`);
