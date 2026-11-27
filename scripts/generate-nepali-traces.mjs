import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const weightsUrl = "https://huggingface.co/Vishwasaidev/lipi/resolve/main/weights.safetensors";
const root = new URL("../", import.meta.url);
const extendedPath = fileURLToPath(new URL("content/trace-extended.json", root));
const response = await fetch(weightsUrl);
if (!response.ok) throw new Error(`Could not download Devanagari stroke data (${response.status}).`);
const weights = Buffer.from(await response.arrayBuffer());
const headerLength = Number(weights.readBigUInt64LE(0));
const header = JSON.parse(weights.toString("utf8", 8, 8 + headerLength));
const dataStart = 8 + headerLength;

function readArray(name, readValue) {
  const tensor = header[name];
  const [start, end] = tensor.data_offsets;
  const bytesPerValue = tensor.dtype === "F32" ? 4 : 4;
  const values = [];
  for (let offset = start; offset < end; offset += bytesPerValue) {
    values.push(readValue(dataStart + offset));
  }
  return values;
}

const keys = JSON.parse(header.__metadata__.deva_keys);
const pointValues = readArray("glyphs.deva.points", (offset) => weights.readFloatLE(offset));
const strokeStarts = readArray("glyphs.deva.stroke_start", (offset) => weights.readInt32LE(offset));
const glyphStarts = readArray("glyphs.deva.glyph_start", (offset) => weights.readInt32LE(offset));
const metricValues = readArray("glyphs.deva.metrics", (offset) => weights.readFloatLE(offset));
const keyIndexes = new Map(keys.map(([key, kind], index) => [`${kind}:${key}`, index]));

function glyphRecord(key, kind = "glyph") {
  const index = keyIndexes.get(`${kind}:${key}`);
  if (index === undefined) throw new Error(`The stroke source does not contain ${key}.`);
  const metrics = metricValues.slice(index * 5, index * 5 + 5);
  const [advance, bar, headlineStart, headlineEnd] = metrics;
  const firstStroke = glyphStarts[index];
  const afterLastStroke = glyphStarts[index + 1];
  const strokes = [];
  for (let strokeIndex = firstStroke; strokeIndex < afterLastStroke; strokeIndex += 1) {
    const firstPoint = strokeStarts[strokeIndex];
    const afterLastPoint = strokeStarts[strokeIndex + 1];
    const points = [];
    for (let pointIndex = firstPoint; pointIndex < afterLastPoint; pointIndex += 1) {
      points.push([pointValues[pointIndex * 2], pointValues[pointIndex * 2 + 1]]);
    }
    strokes.push(points);
  }
  return { advance, bar: Number.isFinite(bar) ? bar : null, headline: Number.isFinite(headlineStart) ? [headlineStart, headlineEnd] : null, span: Number.isFinite(metrics[4]) ? metrics[4] : null, strokes };
}

function makeGlyph(char) {
  const strokes = [];
  const headlines = [];
  let cursor = 0;
  const addGlyph = (key) => {
    const glyph = glyphRecord(key);
    for (const stroke of glyph.strokes) strokes.push(stroke.map(([x, y]) => [x + cursor, y]));
    if (glyph.bar !== null) strokes.push([[cursor + glyph.bar, 0.4], [cursor + glyph.bar, 10]]);
    if (glyph.headline) headlines.push([cursor + glyph.headline[0], cursor + glyph.headline[1]]);
    const placed = { x: cursor, advance: glyph.advance, bar: glyph.bar };
    cursor += glyph.advance;
    return placed;
  };
  const anchor = (placed) => placed.bar !== null ? placed.bar : placed.x + placed.advance * 0.55;
  const addMark = (key, at) => {
    const kind = keyIndexes.has(`mark:${key}`) ? "mark" : "glyph";
    const mark = glyphRecord(key, kind);
    for (const stroke of mark.strokes) strokes.push(stroke.map(([x, y]) => [at + x, y]));
  };

  let base;
  switch (char) {
    case "आ": base = addGlyph("अ"); addMark("ा", anchor(base)); break;
    case "ई": base = addGlyph("इ"); addMark("reph", base.x + 6.2); break;
    case "ऐ": base = addGlyph("ए"); addMark("े", base.x + 6.6); break;
    case "ओ": base = addGlyph("अ"); addMark("ा", anchor(base)); addMark("े", base.x + 6.2); break;
    case "औ": base = addGlyph("अ"); addMark("ा", anchor(base)); addMark("ै", base.x + 6.2); break;
    case "अं": base = addGlyph("अ"); addMark("ं", anchor(base)); break;
    case "अः": addGlyph("अ"); addGlyph("ः"); break;
    default: addGlyph(char);
  }

  for (const [start, end] of headlines) strokes.push([[start - 0.2, 0.4], [end + 0.2, 0.4]]);
  return strokes.filter((stroke) => stroke.length > 1);
}

const vowels = [
  ["अ", "a"], ["आ", "aa"], ["इ", "i"], ["ई", "ii"], ["उ", "u"], ["ऊ", "uu"],
  ["ऋ", "ri"], ["ए", "e"], ["ऐ", "ai"], ["ओ", "o"], ["औ", "au"], ["अं", "am"], ["अः", "aha"],
];
const consonants = [
  ["क", "ka"], ["ख", "kha"], ["ग", "ga"], ["घ", "gha"], ["ङ", "nga"],
  ["च", "cha"], ["छ", "chha"], ["ज", "ja"], ["झ", "jha"], ["ञ", "nya"],
  ["ट", "tta"], ["ठ", "ttha"], ["ड", "dda"], ["ढ", "ddha"], ["ण", "nna"],
  ["त", "ta"], ["थ", "tha"], ["द", "da"], ["ध", "dha"], ["न", "na"],
  ["प", "pa"], ["फ", "pha"], ["ब", "ba"], ["भ", "bha"], ["म", "ma"],
  ["य", "ya"], ["र", "ra"], ["ल", "la"], ["व", "va"],
  ["श", "sha"], ["ष", "ssha"], ["स", "sa"], ["ह", "ha"],
];
const conjuncts = [["क्ष", "ksha"], ["त्र", "tra"], ["ज्ञ", "gya"], ["श्र", "shra"]];

function toSvgPath(points) {
  const allPoints = points.flat();
  const xs = allPoints.map(([x]) => x);
  const ys = allPoints.map(([, y]) => y);
  const lowX = Math.min(...xs);
  const highX = Math.max(...xs);
  const lowY = Math.min(...ys);
  const highY = Math.max(...ys);
  const scale = Math.min(17.7, 460 / Math.max(highX - lowX, 1), 190 / Math.max(highY - lowY, 1));
  const centerX = (lowX + highX) / 2;
  const centerY = (lowY + highY) / 2;
  const project = ([x, y]) => [300 + (x - centerX) * scale, 150 + (y - centerY) * scale];
  return points.map((stroke) => stroke.map(project).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L "));
}

function recordsFor(items, section) {
  return items.flatMap(([glyph, transliteration]) => {
    const strokes = toSvgPath(makeGlyph(glyph));
    return strokes.map((path, index) => {
      const firstPoint = path.match(/^(-?[\d.]+) (-?[\d.]+)/);
      if (!firstPoint) throw new Error(`Could not find the first point for ${glyph}.`);
      return {
        id: `ne-${section}-${transliteration}-${index + 1}`,
        kind: "prewriting",
        group: "letters-ne",
        section,
        item: `${section}-${transliteration}`,
        step: index + 1,
        name: `Nepali ${section} · ${transliteration} · stroke ${index + 1}`,
        glyph,
        path: `M ${path}`,
        start: { x: Number(firstPoint[1]), y: Number(firstPoint[2]) },
        direction: "Follow the dotted stroke",
      };
    });
  });
}

const existing = JSON.parse(await readFile(extendedPath, "utf8"));
const nonNepali = existing.filter((item) => item.group !== "letters-ne");
const generated = [
  ...recordsFor(vowels, "vowels"),
  ...recordsFor(consonants, "consonants"),
  ...recordsFor(conjuncts, "joined-letters"),
];
await writeFile(extendedPath, `${JSON.stringify([...nonNepali, ...generated], null, 2)}\n`, "utf8");
console.log(`Generated ${generated.length} strokes for ${vowels.length} vowels, ${consonants.length} consonants, and ${conjuncts.length} joined letters.`);
