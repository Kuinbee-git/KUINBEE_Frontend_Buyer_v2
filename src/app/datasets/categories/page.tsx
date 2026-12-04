import Link from "next/link";
import { generateMetadata as genMeta } from "@/core/config";
import { LandingHeader } from "@/features/landing/components/LandingHeader";
import { LandingFooter } from "@/features/landing/components/LandingFooter";
import {
  categoryHref,
  listPublicCategories,
} from "@/services/public-catalogue.service";
import {
  toUrlSearchParams,
  type SearchParams,
} from "@/features/datasets/discovery-query";
import { connection } from "next/server";
import { DATASET_CONTENT_BUYER_ENABLED } from "@/lib/dataset-content-environment";

export const revalidate = 3600;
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
  const suffix = params.size ? "?" + params.toString() : "";
  if (DATASET_CONTENT_BUYER_ENABLED) await connection();
  const { items } = await listPublicCategories();
  const categories = items.filter(
    (category) =>
      (category.datasetCount ?? 0) > 0 &&
      !/^enterprise datasets?$/i.test(category.name.trim())
  );
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader />
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-28">
        <Link
          href={"/datasets" + suffix}
          className="text-sm text-muted-foreground underline"
        >
          All datasets
        </Link>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight">
          Find datasets by category
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-muted-foreground">
          Choose a subject to compare datasets by coverage, format, licensing,
          and access. Category counts include all collections.
        </p>
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li
              key={category.id}
              className="rounded-xl border border-border bg-card p-6"
            >
              <h2 className="text-xl font-semibold">
                <Link
                  href={categoryHref(category) + suffix}
                  className="hover:underline"
                >
                  {category.name}
                </Link>
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                {category.datasetCount}{" "}
                {category.datasetCount === 1 ? "dataset" : "datasets"}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-10 text-muted-foreground">
          Need data that is not already listed?{" "}
          <Link
            href="/data-request/services"
            className="font-medium text-foreground underline"
          >
            Explore custom data collection services
          </Link>
          .
        </p>
      </main>
      <LandingFooter />
    </div>
  );
}
