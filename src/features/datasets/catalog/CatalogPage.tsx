import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { LandingHeader } from "@/features/landing/components/LandingHeader";
import { LandingFooter } from "@/features/landing/components/LandingFooter";
import {
  categoryHref,
  listPublicCategories,
} from "@/services/public-catalogue.service";
import {
  datasetCategoryApi,
  DatasetCategoryError,
  isDatasetCategoryId,
} from "@/services/dataset-category.service";
import { DATASET_CONTENT_BUYER_ENABLED } from "@/lib/dataset-content-environment";
import { discoveryQuery } from "../discovery-query";
import { SORT_LABELS } from "../components/types";
import { collectionLabels, readListings, type Collection } from "./listings";
import { ListingRow } from "./ListingRow";
import s from "./catalog.module.css";

export async function CatalogPage({
  params,
  category,
}: {
  params: URLSearchParams;
  category?: { id: string; name: string; directoryRevision?: string };
}) {
  const directory = await listPublicCategories();
  const subjects = directory.items.filter((c) => (c.datasetCount ?? 0) > 0);
  const topical = subjects.filter(
    (c) => !/^enterprise datasets?$/i.test(c.name.trim())
  );
  const featured = topical
    .slice()
    .sort((a, b) => (b.datasetCount ?? 0) - (a.datasetCount ?? 0))
    .slice(0, 5);
  if (category && !featured.some((c) => c.id === category.id))
    featured.push(category);
  const path = category ? categoryHref(category) : "/datasets";
  const value = params.get("collection");
  const collection: Collection =
    value === "kuinbee-free" || value === "kuinbee-enterprise" ? value : "all";
  const query = discoveryQuery(params);
  const tags = params
    .get("tags")
    ?.split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  query.tags = tags?.length ? [...new Set(tags)] : undefined;
  const tokens = [
    ...new Set(
      params
        .getAll("category")
        .flatMap((t) => t.split(","))
        .filter(Boolean)
    ),
  ];
  if (tokens.length > 20) notFound();
  const revision =
    "revision" in directory ? String(directory.revision) : undefined;
  if (category) query.categoryIds = [category.id];
  else if (tokens.length) {
    query.categoryIds = await Promise.all(
      tokens.map(async (token) => {
        if (isDatasetCategoryId(token)) return token;
        if (DATASET_CONTENT_BUYER_ENABLED) {
          const result = await datasetCategoryApi
            .resolve(token)
            .catch((error) => {
              if (
                error instanceof DatasetCategoryError &&
                [400, 404].includes(error.status)
              )
                notFound();
              throw error;
            });
          if (result.revision !== revision)
            throw new Error("Dataset categories changed. Reload the catalog.");
          return result.category.id;
        }
        const match = subjects.find((c) =>
          categoryHref(c).endsWith("/" + token)
        );
        if (!match) notFound();
        return match.id;
      })
    );
  }
  query.expectedCategoryRevision = category?.directoryRevision ?? revision;
  const result = await readListings(query, collection);
  const pages = Math.ceil(result.total / result.pageSize);
  if (result.page > 1 && result.page > pages) notFound();
  function href(next: {
    collection?: Collection;
    subject?: string;
    page?: number;
  }) {
    const search = new URLSearchParams(params);
    search.delete("page");
    if (next.page && next.page > 1) search.set("page", String(next.page));
    if (next.collection) {
      search.delete("collection");
      if (next.collection !== "all") search.set("collection", next.collection);
    }
    if (next.subject) search.delete("category");
    return (next.subject || path) + (search.size ? "?" + search : "");
  }
  const extra = [
    "pricingType",
    "minPrice",
    "maxPrice",
    "country",
    "state",
    "city",
    "tags",
    "minKdtsScore",
    "sort",
  ].some(
    (k) => !!params.get(k) && !["all", "relevance"].includes(params.get(k)!)
  );
  return (
    <div className="min-h-screen bg-background">
      <LandingHeader />
      <main className={s.catalog}>
        <div className={s.path}>
          <Link href="/marketplace">Marketplace</Link>
          <ChevronRight size={12} />
          {category ? <Link href="/datasets">Datasets</Link> : "Datasets"}
        </div>
        <header className={s.heading}>
          <div>
            <h1>
              {category
                ? /datasets?$/i.test(category.name)
                  ? category.name
                  : category.name + " datasets"
                : "Dataset catalog"}
            </h1>
          </div>
          <Link
            className={s.directory}
            href={href({ subject: "/datasets/categories" })}
          >
            Category directory <ArrowRight size={15} />
          </Link>
        </header>
        <nav className={s.subjects} aria-label="Browse by category">
          <Link
            href={href({ subject: "/datasets" })}
            aria-current={!category && !tokens.length ? "page" : undefined}
          >
            All subjects
          </Link>
          {featured.map((c) => (
            <Link
              prefetch={false}
              key={c.id}
              href={href({ subject: categoryHref(c) })}
              aria-current={
                category?.id === c.id ||
                (!category && query.categoryIds?.includes(c.id))
                  ? "page"
                  : undefined
              }
            >
              {c.name}
            </Link>
          ))}
        </nav>
        <div className={s.tools}>
          <nav className={s.collections} aria-label="Dataset collections">
            {(Object.keys(collectionLabels) as Collection[]).map((key) => (
              <Link
                prefetch={false}
                key={key}
                href={href({ collection: key })}
                aria-current={collection === key ? "page" : undefined}
              >
                {collectionLabels[key]}
              </Link>
            ))}
          </nav>
          <form action={path} className={s.search} role="search">
            {Array.from(params.entries())
              .filter(([k]) => k !== "q" && k !== "page")
              .map(([k, v], i) => (
                <input type="hidden" key={i} name={k} value={v} />
              ))}
            <input
              type="search"
              key={params.get("q")}
              name="q"
              maxLength={200}
              defaultValue={query.q}
              aria-label="Search datasets"
              placeholder="Search datasets"
            />
            <button aria-label="Submit dataset search">
              <Search size={17} />
            </button>
          </form>
        </div>
        <div className={s.filters}>
          <details key={params.toString()}>
            <summary>
              <SlidersHorizontal size={15} /> Filters and sort
              {extra ? " · active" : ""}
            </summary>
            <form action={path} className={s.filterForm}>
              {Array.from(params.entries())
                .filter(([k]) => ["collection", "q", "pageSize"].includes(k))
                .map(([k, v], i) => (
                  <input key={i} type="hidden" name={k} value={v} />
                ))}
              {!category && (
                <label>
                  Subjects
                  <select
                    multiple
                    name="category"
                    defaultValue={query.categoryIds ?? []}
                    size={4}
                  >
                    {topical.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label>
                Sort by
                <select
                  name="sort"
                  defaultValue={params.get("sort") || "relevance"}
                >
                  {Object.entries(SORT_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Pricing
                <select
                  name="pricingType"
                  defaultValue={params.get("pricingType") || "all"}
                >
                  <option value="all">All prices</option>
                  <option value="free">Free</option>
                  <option value="paid">Paid</option>
                </select>
              </label>
              <label>
                Price currency
                <select
                  name="currency"
                  defaultValue={params.get("currency") || "INR"}
                >
                  {["INR", "USD", "EUR", "GBP"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              {(
                [
                  ["minPrice", "Minimum paid price"],
                  ["maxPrice", "Maximum paid price"],
                  ["country", "Country"],
                  ["state", "State"],
                  ["city", "City"],
                  ["tags", "Tags (comma-separated)"],
                  ["minKdtsScore", "Minimum KDTS score"],
                ] as const
              ).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    name={key}
                    defaultValue={params.get(key) || ""}
                    type={/Price|Score/.test(key) ? "number" : "text"}
                    min="0"
                    max={key === "minKdtsScore" ? 100 : undefined}
                    step="any"
                  />
                </label>
              ))}
              <button className={s.apply}>Apply filters</button>
            </form>
          </details>
          <div className={s.resultCount}>
            {result.total.toLocaleString("en-US")}{" "}
            {result.total === 1 ? "dataset" : "datasets"}
            {result.total > result.pageSize &&
              ` · Page ${result.page} of ${pages}`}
          </div>
        </div>
        {(extra || query.q || tokens.length > 0) && (
          <Link
            href={
              collection === "all" ? path : path + "?collection=" + collection
            }
            className={s.clear}
          >
            Clear filters
          </Link>
        )}
        {result.items.length ? (
          <>
            <div className={s.columnHead}>
              <span>Dataset</span>
              <span>Dataset metadata</span>
              <span>Access</span>
            </div>
            <ul className={s.list}>
              {result.items.map((row) => (
                <ListingRow key={row.id} row={row} />
              ))}
            </ul>
          </>
        ) : (
          <div className={s.empty}>
            <h2>No matching datasets</h2>
            <p>Try another subject, collection, or search term.</p>
            <Link href="/datasets">
              Browse all datasets <ArrowRight size={16} />
            </Link>
          </div>
        )}
        <div className={s.bottom}>
          <Link
            href={`/data-request/services${query.q ? "?q=" + encodeURIComponent(query.q) : ""}`}
          >
            Explore collection services <ArrowRight size={14} />
          </Link>
          {pages > 1 && (
            <nav aria-label="Dataset pagination">
              {result.page > 1 && (
                <Link href={href({ page: result.page - 1 })}>
                  <ChevronLeft size={15} /> Previous
                </Link>
              )}
              {result.page < pages && (
                <Link href={href({ page: result.page + 1 })}>
                  Next <ChevronRight size={15} />
                </Link>
              )}
            </nav>
          )}
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
