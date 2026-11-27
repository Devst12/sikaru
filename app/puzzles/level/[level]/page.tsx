import { PuzzleLevelActivity } from "../../puzzle-level-activity";

export default async function PuzzleLevelPage({ params }: PageProps<"/puzzles/level/[level]">) {
  const { level: levelParam } = await params;
  const parsed = Number.parseInt(levelParam, 10);
  const level = Number.isInteger(parsed) && parsed >= 1 && parsed <= 10 ? parsed : 1;
  return <PuzzleLevelActivity level={level} />;
}
