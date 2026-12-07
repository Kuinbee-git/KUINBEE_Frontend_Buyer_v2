import type { Metadata } from "next";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { CatalogPage } from "@/features/datasets/catalog/CatalogPage";
import {
  toUrlSearchParams,
  type SearchParams,
} from "@/features/datasets/discovery-query";
import { DATASET_CONTENT_BUYER_ENABLED } from "@/lib/dataset-content-environment";
import {
  categorySlug,
  listPublicCategories,
} from "@/services/public-catalogue.service";
import {
  datasetCategoryApi,
  DatasetCategoryError,
} from "@/services/dataset-category.service";
import {
  generateMetadata as genMeta,
  generateBreadcrumbSchema,
} from "@/core/config";

const introductions: Record<string, string> = {
  "agriculture-and-food-security":
    "Explore agricultural and food-security datasets for research and analytics. Compare crop, production, and food-system coverage in the available listings.",
  economics:
    "Explore economic datasets for market research, policy analysis, and forecasting. Review the geographic coverage, indicators, periods, and sources of each listing.",
  finance:
    "Find financial datasets for business research and analytics. Compare the entities, measures, time periods, and access conditions covered by each dataset.",
  energy:
    "Explore energy datasets for research, forecasting, and operational analysis. Check the available measures, geographic coverage, formats, and update dates.",
  environment:
    "Find environmental datasets for climate and sustainability research. Compare coverage, measurement periods, provenance, and permitted uses.",
  healthcare:
    "Explore healthcare datasets for research and model development. Review each listing's content, provenance, licensing, and governance before selecting data for your project.",
  "medical-imagery":
    "Explore medical imaging datasets for computer-vision research and model development. Check modality, sample availability, coverage, and licensing on each listing.",
  "call-center":
    "Find call-center datasets for speech recognition and conversation analysis. Compare the languages, recording formats, samples, and permitted uses described in each listing.",
  manufacturing:
    "Explore manufacturing datasets for industrial analytics and AI research. Compare the recorded processes, signals, formats, and access conditions.",
  telecom:
    "Explore telecommunications datasets for research and analytics. Review content, language or geographic coverage, source, and licensing for each listing.",
};

const getCategory = cache(async (slug: string, search: string) => {
  if (DATASET_CONTENT_BUYER_ENABLED) {
    await connection();
    const result = await datasetCategoryApi.resolve(slug).catch((error) => {
      if (
        error instanceof DatasetCategoryError &&
        [400, 404].includes(error.status)
      )
        notFound();
      throw error;
    });
    if (result.redirect)
      redirect(
        "/datasets/categories/" +
          result.category.routeKey +
          (search ? "?" + search : "")
      );
    return { ...result.category, directoryRevision: result.revision };
  }
  const { items } = await listPublicCategories();
  const category = items.find(
    (c) => categorySlug(c.name) === slug && (c.datasetCount ?? 0) > 0
  );
  if (!category) notFound();
  return category;
});
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
};
export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const { slug } = await params;
  const search = toUrlSearchParams(await searchParams);
  const category = await getCategory(slug, search.toString());
  const page = Number.parseInt(search.get("page") || "1", 10);
  return genMeta({
    title:
      category.name +
      " Datasets" +
      (page > 1 ? " — Page " + page : "") +
      " | Kuinbee",
    description:
      introductions[categorySlug(category.name)] ||
      "Browse " + category.name + " datasets by coverage, format, and access.",
    path: "/datasets/categories/" + slug + (page > 1 ? "?page=" + page : ""),
  });
}
export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const search = toUrlSearchParams(await searchParams);
  const category = await getCategory(slug, search.toString());
  const breadcrumbs = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Datasets", url: "/datasets" },
    { name: "Categories", url: "/datasets/categories" },
    { name: category.name + " datasets", url: "/datasets/categories/" + slug },
  ]);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbs).replace(/</g, "\\u003c"),
        }}
      />
      <CatalogPage params={search} category={category} />
    </>
  );
}
