import bundledPrewriting from "@/content/prewriting.json";
import bundledExtendedTracing from "@/content/trace-extended.json";

const items = [...bundledPrewriting, ...bundledExtendedTracing];
const allowedKinds = new Set(items.map((item) => item.kind));

export async function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  if (kind !== null && !allowedKinds.has(kind)) {
    return Response.json({ error: `Unknown content kind: ${kind}` }, { status: 400 });
  }
  const filteredItems = kind ? items.filter((item) => item.kind === kind) : items;

  return Response.json({ items: filteredItems });
}
