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
  Manufacturing: Cog,
  "Call Center": AudioLines,
  "Medical Imagery": ScanLine,
  "Agriculture and Food Security": Sprout,
  Finance: Landmark,
  Environment: Leaf,
  Economics: ChartNoAxesCombined,
  Healthcare: Activity,
  "Medical Audio": AudioLines,
} as const;

export const featuredSubjects = Object.keys(subjects).slice(0, 6);
export function subjectIcon(name: string) {
  return Object.hasOwn(subjects, name)
    ? subjects[name as keyof typeof subjects]
    : Database;
}
