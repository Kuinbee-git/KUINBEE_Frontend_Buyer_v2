import {
  AudioLines,
  BrainCircuit,
  CarFront,
  ChartNoAxesCombined,
  Coins,
  Factory,
  Headset,
  Plane,
  RadioTower,
  ScanHeart,
  ShieldCheck,
  Stethoscope,
  Tags,
  Trees,
  Wheat,
  Zap,
} from "lucide-react";

const subjects = {
  Manufacturing: Factory,
  "Call Center": Headset,
  "Medical Imagery": ScanHeart,
  "Agriculture and Food Security": Wheat,
  Finance: Coins,
  Environment: Trees,
  "AI & ML": BrainCircuit,
  Automobile: CarFront,
  Aviation: Plane,
  Economics: ChartNoAxesCombined,
  Energy: Zap,
  Healthcare: Stethoscope,
  Insurance: ShieldCheck,
  "Medical Audio": AudioLines,
  Telecom: RadioTower,
} as const;

export const featuredSubjects = Object.keys(subjects).slice(0, 6);
export function subjectIcon(name: string) {
  return Object.hasOwn(subjects, name)
    ? subjects[name as keyof typeof subjects]
    : Tags;
}
