import bundledPrewriting from "@/content/prewriting.json";
import bundledExtendedTracing from "@/content/trace-extended.json";

const items = [...bundledPrewriting, ...bundledExtendedTracing];

export async function GET(request: Request) {
  const kind = new URL(request.url).searchParams.get("kind");
  const filteredItems = kind ? items.filter((item) => item.kind === kind) : items;

  return Response.json({ items: filteredItems });
}
