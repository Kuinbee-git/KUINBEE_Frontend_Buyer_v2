import { generateMetadata as genMeta } from "@/core/config";
import { CatalogPage } from "@/features/datasets/catalog/CatalogPage";
import {
  toUrlSearchParams,
  type SearchParams,
} from "@/features/datasets/discovery-query";

export const metadata = genMeta({
  title: "Dataset Categories for AI, Research and Analytics | Kuinbee",
  description:
    "Explore datasets by subject: agriculture, economics, finance, energy, environment, healthcare, speech, and manufacturing. Compare available data and access details.",
  path: "/datasets/categories",
});

export default async function DatasetCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = toUrlSearchParams(await searchParams);
  params.delete("page");
  params.delete("category");
  return <CatalogPage params={params} browseCategories />;
}
