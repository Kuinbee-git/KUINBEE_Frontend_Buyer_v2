import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BriefcaseBusiness,
  Gem,
  Gift,
  LibraryBig,
  Search,
  Shapes,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { InstitutionalBackground } from "@/shared/components/ui/institutional-background";
import { MarketplaceTypeToggle } from "@/shared/components/ui/marketplace-type-toggle";
import { CatalogPagination } from "./CatalogPagination";
import { CatalogCategoryPicker } from "./CatalogCategoryPicker";
import { CatalogResultsToolbar } from "./CatalogResultsToolbar";
import { CatalogFilterForm } from "./CatalogFilterForm";
import { CatalogSelect } from "./CatalogSelect";
import { featuredSubjects, subjectIcon } from "./catalogSubjects";
import { physicalBytes } from "../content/content-description";
import { NotchNavigation } from "@/shared/components/ui/notch-navigation";
import { SourcingBanner } from "./SourcingBanner";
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
import { ListingRow, listingAccess } from "./ListingRow";
import s from "./catalog.module.css";

const collectionIcons = {
  all: LibraryBig,
  "kuinbee-free": Gift,
  "kuinbee-enterprise": BriefcaseBusiness,
};

export async function CatalogPage({
  params,
  category,
  browseCategories = false,
}: {
  params: URLSearchParams;
  category?: { id: string; name: string; directoryRevision?: string };
  browseCategories?: boolean;
}) {
  const directory = await listPublicCategories();
  const subjects = directory.items.filter((c) => (c.datasetCount ?? 0) > 0);
  const topical = subjects.filter(
    (c) => !/^enterprise datasets?$/i.test(c.name.trim())
  );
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
    sort?: string;
  }) {
    const search = new URLSearchParams(params);
    search.delete("page");
    if (next.page && next.page > 1) search.set("page", String(next.page));
    if (next.collection) {
      search.delete("collection");
      if (next.collection !== "all") search.set("collection", next.collection);
    }
    if (next.sort) {
      search.delete("sort");
      if (next.sort !== "relevance") search.set("sort", next.sort);
    }
    if (next.subject) search.delete("category");
    return (next.subject || path) + (search.size ? "?" + search : "");
  }
  const activeFilters =
    [
      "pricingType",
      "minPrice",
      "maxPrice",
      "country",
      "state",
      "city",
      "tags",
      "minKdtsScore",
    ].filter((key) => {
      const value = params.get(key)?.trim();
      return value && (key !== "pricingType" || value !== "all");
    }).length;
  const resetFilters = new URLSearchParams(
    Array.from(params.entries()).filter(([key]) =>
      ["category", "q", "sort", "collection", "pageSize"].includes(key)
    )
  );
  const resetHref = path + (resetFilters.size ? "?" + resetFilters : "");
  const ordered = [...topical].sort((a, b) => {
    const priority = (name: string) =>
      featuredSubjects.includes(name)
        ? featuredSubjects.indexOf(name)
        : featuredSubjects.length;
    return priority(a.name) - priority(b.name) || a.name.localeCompare(b.name);
  });
  const selectedIds = query.categoryIds ?? [];
  const primarySubject =
    category ??
    (selectedIds.length === 1
      ? subjects.find((c) => c.id === selectedIds[0])
      : undefined);
  const categoryPicker = {
    allHref: href({ subject: "/datasets" }),
    selectedIds,
    categories: ordered.map((c) => ({
      id: c.id,
      name: c.name,
      count: c.datasetCount,
      href: href({ subject: categoryHref(c) }),
    })),
  };
  const collectionOptions = (Object.keys(collectionLabels) as Collection[]).map(
    (key) => ({
      key,
      title: collectionLabels[key],
      href: href({ collection: key }),
    })
  );
  const sortOptions = Object.entries(SORT_LABELS).map(([key, label]) => ({
    title: label
      .replace(/\b[A-Z][a-z]+\b/g, (word, index) =>
        index ? word.toLowerCase() : word
      )
      .replace(": ", " "),

    href: href({ sort: key }),
  }));
  const sort = params.get("sort") || "relevance";
  const all =
    !category &&
    !tokens.length &&
    collection === "all" &&
    !query.q &&
    !activeFilters &&
    sort === "relevance";
  const spotlight =
    !browseCategories && all && result.page === 1
      ? result.items.find(
          (row) => row.enterprise && row.modalities.includes("CAD")
        )
      : undefined;
  const sample = spotlight?.materials.find(
    (material) => material.component === "SAMPLE"
  );
  const heading = query.q
    ? `Results for “${query.q}”`
    : primarySubject?.name ||
      (selectedIds.length > 1
        ? "Selected categories"
        : collection !== "all"
          ? collectionLabels[collection]
          : "Browse datasets");
  const rangeStart = (result.page - 1) * result.pageSize + 1;
  const rangeEnd = Math.min(result.page * result.pageSize, result.total);
  const range =
    result.total <= result.pageSize
      ? `${result.total.toLocaleString()} ${result.total === 1 ? "dataset" : "datasets"}`
      : `${rangeStart.toLocaleString()}–${rangeEnd.toLocaleString()} of ${result.total.toLocaleString()} datasets`;
  function subjectLink(c: (typeof subjects)[number]) {
    const Icon = subjectIcon(c.name);
    return (
      <Link
        key={c.id}
        prefetch={false}
        href={href({ subject: categoryHref(c) })}
        aria-current={selectedIds.includes(c.id) ? "page" : undefined}
      >
        <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
        <span>{c.name}</span>
        <small>{c.datasetCount}</small>
      </Link>
    );
  }
  const inRail = ordered.filter((c, i) => i < 6 || selectedIds.includes(c.id));
  return (
    <div className={s.librarySurface}>
      <div className={s.libraryBackdrop} aria-hidden="true">
        <InstitutionalBackground />
      </div>
      <div className={s.stickyHeader}>
        <SourcingBanner />
        <div className="relative z-40 w-full border-b border-border/40 bg-background/80 backdrop-blur-lg">
          <NotchNavigation lite />
        </div>
      </div>
      <main className={s.catalog}>
        <header className={s.heading}>
          <div>
            <h1>
              {browseCategories ? "Browse datasets by category" : "Dataset library"}
            </h1>
            <p>
              {browseCategories
                ? "Browse a category or combine several to narrow the catalog."
                : "Compare formats, coverage, pricing, and sample availability."}
            </p>
          </div>
          <div className={s.headerTools}>
            <form
              action={path}
              className={s.search}
              role="search"
              data-marketplace-page-search
            >
              {Array.from(params.entries())
                .filter(([k]) => k !== "q" && k !== "page")
                .map(([k, v], i) => (
                  <input key={i} type="hidden" name={k} value={v} />
                ))}
              <Input
                type="search"
                name="q"
                key={query.q}
                maxLength={200}
                defaultValue={query.q}
                placeholder="Search the library"
                aria-label="Search datasets"
              />
              <Button
                variant="ghost"
                size="icon"
                type="submit"
                aria-label="Submit dataset search"
              >
                <Search />
              </Button>
            </form>
            <MarketplaceTypeToggle
              active="datasets"
              query={query.q}
              className={s.marketplaceSwitch}
            />
            <Button asChild variant="ghost" size="sm">
              <Link href="/wishlist">
                <Bookmark />
                Saved
              </Link>
            </Button>
          </div>
        </header>
        <div className={s.workspace}>
          <aside className={s.sidebar}>
            <nav className={s.menu} aria-label="Dataset collections">
              <div className={s.menuHeading}>
                <h2>Kuinbee collections</h2>
              </div>
              {collectionOptions.map((item) => {
                const Icon = collectionIcons[item.key];
                return (
                  <Link
                    key={item.key}
                    prefetch={false}
                    href={item.href}
                    aria-current={item.key === collection ? "page" : undefined}
                  >
                    <Icon aria-hidden="true" size={18} strokeWidth={1.75} />
                    <span>{item.title}</span>
                  </Link>
                );
              })}
            </nav>
            <nav className={s.menu} aria-label="Browse by category">
              <div className={s.menuHeading}>
                <h2>Categories</h2>
              </div>
              <Link
                href={categoryPicker.allHref}
                aria-current={!selectedIds.length ? "page" : undefined}
              >
                <Shapes size={18} strokeWidth={1.75} aria-hidden="true" />
                <span>All categories</span>
              </Link>
              {inRail.map(subjectLink)}
              {ordered.length > inRail.length && <CatalogCategoryPicker {...categoryPicker} />}
            </nav>
          </aside>
          <div className={s.mobileFilters}>
            <CatalogCategoryPicker
              {...categoryPicker}
              mobileLabel={
                primarySubject?.name ||
                (selectedIds.length > 1 ? "Multiple categories" : "All categories")
              }
            />
            <CatalogSelect
              label="Collection"
              value={href({ collection })}
              options={collectionOptions}
            />
          </div>
          <section className={s.content} aria-label="Dataset listings">
            {spotlight && (
              <article className={s.spotlight}>
                <div className={s.featureBody}>
                  <div className={s.featureLabel}>
                    <Gem size={14} />
                    Kuinbee Enterprise
                  </div>
                  <h2>{spotlight.title.split(/\s+[—–]\s+/)[0]}</h2>
                  <p>
                    {spotlight.title.includes(" — ")
                      ? spotlight.title.slice(
                          spotlight.title.indexOf(" — ") + 3
                        )
                      : spotlight.summary}
                  </p>
                  <small>
                    {[
                      sample && physicalBytes(sample.sizeBytes) + " sample",
                      listingAccess(spotlight),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                  <Button asChild variant="secondary" size="sm">
                    <Link
                      prefetch={false}
                      href={`/datasets/${encodeURIComponent(spotlight.id)}`}
                    >
                      Explore dataset <ArrowUpRight />
                    </Link>
                  </Button>
                </div>
              </article>
            )}
            <CatalogResultsToolbar
              filterScope={params.toString()}
              page={result.page}
              title={heading}
              range={range}
              sortValue={href({
                sort: Object.hasOwn(SORT_LABELS, sort) ? sort : "relevance",
              })}
              sortOptions={sortOptions}
              activeFilters={activeFilters}
              filters={
                <CatalogFilterForm
                  path={path}
                  search={params.toString()}
                  clearHref={activeFilters > 0 ? resetHref : undefined}
                />
              }
              pagination={
                <CatalogPagination
                  position="top"
                  page={result.page}
                  pages={pages}
                  hrefForPage={(page) => href({ page }) + "#dataset-results"}
                />
              }
            />
            {result.items.length ? (
              <ul key={`results-${params.toString()}`} className={s.list}>
                {result.items.map((row) => (
                  <ListingRow
                    key={row.id}
                    row={row}
                    collection={collection}
                    categoryName={primarySubject?.name}
                  />
                ))}
              </ul>
            ) : (
              <div className={s.empty}>
                <h3>No datasets found</h3>
                <p>
                  {query.q
                    ? "Try a broader search or choose another category."
                    : activeFilters
                      ? "Clear filters to broaden these results."
                      : "Choose a different category or collection."}
                </p>
                <Link href="/datasets">
                  Browse all datasets{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            )}
            <CatalogPagination
              position="bottom"
              page={result.page}
              pages={pages}
              hrefForPage={(page) => href({ page }) + "#dataset-results"}
            />
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
