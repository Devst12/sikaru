import { describe, expect, it } from "vitest";
import { createPieces } from "@/app/puzzles/photo-puzzle-activity";

describe("photo jigsaw pieces", () => {
  it.each([4, 6, 12] as const)("creates every matching jigsaw option for %i pieces", (pieceCount) => {
    const pieces = createPieces(12345, pieceCount);
    const ids = pieces.map((piece) => piece.id);

    expect(pieces).toHaveLength(pieceCount);
    expect(new Set(ids).size).toBe(pieceCount);
    expect(ids).toEqual(Array.from({ length: pieceCount }, (_, index) => `piece-${index}`));
    expect(pieces.every((piece) => piece.path.includes("C "))).toBe(true);
  });

  it.each([4, 6, 12] as const)("keeps reverse-traversed cuts attached to the correct corners for %i pieces", (pieceCount) => {
    const columns = pieceCount === 4 ? 2 : pieceCount === 12 ? 4 : 3;
    const rows = pieceCount === 12 ? 3 : 2;
    const width = 600 / columns;
    const height = 400 / rows;
    const pieces = createPieces(12345, pieceCount);

    pieces.forEach((piece, index) => {
      const row = Math.floor(index / columns);
      const col = index % columns;
      const corners = [
        { x: col * width, y: row * height },
        { x: (col + 1) * width, y: row * height },
        { x: (col + 1) * width, y: (row + 1) * height },
        { x: col * width, y: (row + 1) * height },
      ];
      const ids = [`${row},${col}`, `${row},${col + 1}`, `${row + 1},${col + 1}`, `${row + 1},${col}`];
      corners.forEach((start, side) => {
        const next = corners[(side + 1) % 4]!;
        const startId = ids[side]!;
        const endId = ids[(side + 1) % 4]!;
        if (startId <= endId) return;
        const startRow = Number(startId.split(",")[0]);
        const startCol = Number(startId.split(",")[1]);
        const endRow = Number(endId.split(",")[0]);
        const outer = startRow === endRow ? startRow === 0 || startRow === rows : startCol === 0 || startCol === columns;
        if (outer) return;
        const leadIn = `L ${(start.x + (next.x - start.x) * .32).toFixed(1)} ${(start.y + (next.y - start.y) * .32).toFixed(1)}`;
        expect(piece.path).toContain(leadIn);
      });
    });
  });

  it("keeps the easy triangle puzzle separate from jigsaw difficulties", () => {
    const pieces = createPieces(12345, 3);

    expect(pieces).toHaveLength(3);
    expect(pieces.filter((piece) => piece.name.startsWith("Triangle"))).toHaveLength(2);
    expect(pieces.filter((piece) => piece.name === "Rectangle")).toHaveLength(1);
  });
});
