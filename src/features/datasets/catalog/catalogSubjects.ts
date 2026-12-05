import {
  Activity,
  AudioLines,
  ChartNoAxesCombined,
  Cog,
  Database,
  Landmark,
  Leaf,
  ScanLine,
  Sprout,
} from "lucide-react";

const subjects = {
  Manufacturing: { icon: Cog, pattern: "engineering" },
  "Call Center": { icon: AudioLines, pattern: "speech" },
  "Medical Imagery": { icon: ScanLine, pattern: "imaging" },
  "Agriculture and Food Security": { icon: Sprout, pattern: "fields" },
  Finance: { icon: Landmark, pattern: "markets" },
  Environment: { icon: Leaf, pattern: "fields" },
  Economics: { icon: ChartNoAxesCombined, pattern: "markets" },
  Healthcare: { icon: Activity, pattern: "imaging" },
  "Medical Audio": { icon: AudioLines, pattern: "speech" },
} as const;

export const featuredSubjects = Object.keys(subjects).slice(0, 6);
export function subjectStyle(name: string | null) {
  return (
    subjects[name as keyof typeof subjects] ?? {
      icon: Database,
      pattern: "neutral",
    }
  );
}
