import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { generateMetadata as genMeta } from "@/core/config";
import { CatalogPage } from "@/features/datasets/catalog/CatalogPage";
import {
  toUrlSearchParams,
  type SearchParams,
} from "@/features/datasets/discovery-query";

export const metadata: Metadata = genMeta({
  title: "Buy Verified Datasets for AI, ML & Research | Kuinbee",
  description:
    "Find datasets for AI training, research, and analytics. Compare finance, healthcare, energy, environmental, and speech data with samples, licensing, and access details.",
  keywords: [
    "browse datasets",
    "search datasets",
    "dataset marketplace",
    "find training data",
    "data discovery",
  ],
  path: "/datasets",
});

export default async function DatasetsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = toUrlSearchParams(await searchParams);
  if (params.getAll("category").includes("voice")) {
    const others = params
      .getAll("category")
      .filter((value) => value !== "voice");
    params.delete("category");
    others.forEach((value) => params.append("category", value));
    if (!params.has("q")) params.set("q", "voice");
    redirect("/datasets?" + params.toString());
  }
  return <CatalogPage params={params} />;
}
