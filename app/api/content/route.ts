import { NextRequest } from "next/server";
import { z } from "zod";
import bundledCounting from "@/content/math-counting.json";
import bundledShapes from "@/content/shape-pairs.json";
import bundledPrewriting from "@/content/prewriting.json";
import bundledExtendedTracing from "@/content/trace-extended.json";
import { getMongoClient } from "@/server/mongo/client";

const ContentKindSchema = z.enum(["shape-pairs", "prewriting", "math-counting"]);

const ShapePairsSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("shape-pairs"),
  title: z.string().min(1),
  pairs: z.array(z.object({
    id: z.string().min(1),
    shape: z.string().min(1),
    label: z.string().min(1),
  })).min(2),
});

const PrewritingSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("prewriting"),
  name: z.string().min(1),
  glyph: z.string().min(1),
  path: z.string().min(1),
  start: z.object({ x: z.number().min(0).max(600), y: z.number().min(0).max(300) }),
  direction: z.string().min(1),
  group: z.enum(["prewriting", "shapes", "digits", "letters-ne", "letters-en"]).optional(),
  section: z.enum(["vowels", "consonants", "joined-letters"]).optional(),
  item: z.string().min(1).optional(),
  step: z.number().int().positive().optional(),
});

const MathCountingSchema = z.object({
  id: z.string().min(1),
  kind: z.literal("math-counting"),
  title: z.string().min(1),
  question: z.string().min(1),
  answer: z.number().int().min(1).max(5),
  objects: z.array(z.object({
    id: z.string().min(1),
    icon: z.string().min(1),
    name: z.string().min(1),
  })).min(1).max(5),
}).refine((item) => item.objects.length === item.answer, "Counting lesson object count must match its answer.");

const validators = {
  "shape-pairs": ShapePairsSchema,
  prewriting: PrewritingSchema,
  "math-counting": MathCountingSchema,
} as const;

const bundledContent = {
  "shape-pairs": bundledShapes,
  prewriting: [...bundledPrewriting, ...bundledExtendedTracing],
  "math-counting": bundledCounting,
} as const;

async function getMongoClientWithinBudget() {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      getMongoClient(),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error("MongoDB content lookup exceeded the 1.5 second fallback budget.")), 1_500);
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function describeSafeError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Unknown database error";
  const uri = process.env.MONGODB_URI;
  return uri
    ? message.replaceAll(uri, "[redacted]").replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, "mongodb://[redacted]")
    : message.replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, "mongodb://[redacted]");
}

export async function GET(request: NextRequest) {
  const parsedKind = ContentKindSchema.safeParse(request.nextUrl.searchParams.get("kind"));
  if (!parsedKind.success) {
    return Response.json({ error: "Choose math-counting, shape-pairs, or prewriting content." }, { status: 400 });
  }

  const kind = parsedKind.data;
  const validator = validators[kind];

  try {
    const mongoClient = await getMongoClientWithinBudget();
    const records = await mongoClient
      .db()
      .collection("learning_content")
      .find({ kind }, { projection: { _id: 0 } })
      .toArray();

    if (kind === "prewriting") {
      const bundledItems = z.array(PrewritingSchema).parse(bundledContent.prewriting);
      const mongoItems = z.array(PrewritingSchema).parse(records);
      const byId = new Map(bundledItems.map((item) => [item.id, item]));
      mongoItems.forEach((item) => {
        const bundledItem = byId.get(item.id);
        if (bundledItem?.group === "letters-ne" || (item.id.startsWith("ne-") && !item.section)) return;
        byId.set(item.id, bundledItem ? {
          ...bundledItem,
          ...item,
          group: item.group ?? bundledItem.group,
          section: item.section ?? bundledItem.section,
          item: item.item ?? bundledItem.item,
          step: item.step ?? bundledItem.step,
        } : item);
      });
      return Response.json({ items: [...byId.values()], source: records.length ? "mongodb" : "bundled" });
    }

    const bundledItems = z.array(validator).parse(bundledContent[kind]);
    const mongoItems = z.array(validator).parse(records);
    const byId = new Map(bundledItems.map((item) => [item.id, item]));
    mongoItems.forEach((item) => byId.set(item.id, item));
    return Response.json({ items: [...byId.values()], source: records.length ? "mongodb" : "bundled" });
  } catch (error) {
    console.error("[api/content] Using bundled content after MongoDB read failed", describeSafeError(error));
    const items = z.array(validator).parse(bundledContent[kind]);
    return Response.json({ items, source: "bundled" });
  }
}
