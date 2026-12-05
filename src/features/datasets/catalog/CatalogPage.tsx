import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  Gem,
  Layers,
  LayoutGrid,
  Leaf,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { MarketplaceTypeToggle } from "@/shared/components/ui/marketplace-type-toggle";
import { CatalogPagination } from "./CatalogPagination";
import { CatalogResultsAnchor } from "./CatalogResultsAnchor";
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
  const subjectOptions = [
    { title: "All categories", href: href({ subject: "/datasets" }) },
    ...ordered.map((c) => ({
      title: c.name,
      href: href({ subject: categoryHref(c) }),
    })),
  ];
  if (primarySubject && !ordered.some((c) => c.id === primarySubject.id))
    subjectOptions.push({
      title: primarySubject.name,
      href: href({ subject: categoryHref(primarySubject) }),
    });
  if (selectedIds.length > 1)
    subjectOptions.push({ title: "Multiple categories", href: href({}) });
  const subjectValue = primarySubject
    ? href({ subject: categoryHref(primarySubject) })
    : selectedIds.length > 1
      ? href({})
      : subjectOptions[0].href;
  const collectionOptions = (Object.keys(collectionLabels) as Collection[]).map(
    (key) => ({ title: collectionLabels[key], href: href({ collection: key }) })
  );
  const sortOptions = Object.entries(SORT_LABELS).map(([key, label]) => ({
    title: label,
    href: href({ sort: key }),
  }));
  const sort = params.get("sort") || "relevance";
  const all =
    !category && !tokens.length && collection === "all" && !query.q && !extra;
  const spotlight =
    all && result.page === 1
      ? result.items.find(
          (row) => row.enterprise && row.modalities.includes("CAD")
        )
      : undefined;
  const sample = spotlight?.materials.find(
    (material) => material.component === "SAMPLE"
  );
  const heading = query.q
    ? "Search results"
    : primarySubject?.name ||
      (selectedIds.length > 1
        ? "Selected categories"
        : collection !== "all"
          ? collectionLabels[collection]
          : "Browse datasets");
  function subjectLink(c: (typeof subjects)[number]) {
    const Icon = subjectIcon(c.name);
    return (
      <Link
        key={c.id}
        prefetch={false}
        href={href({ subject: categoryHref(c) })}
        aria-current={selectedIds.includes(c.id) ? "page" : undefined}
      >
        <Icon aria-hidden="true" size={16} />
        <span>{c.name}</span>
        <small>{c.datasetCount}</small>
      </Link>
    );
  }
  const inRail = ordered.filter((c, i) => i < 6 || selectedIds.includes(c.id));
  const more = ordered.filter((c) => !inRail.includes(c));
  return (
    <div className={s.librarySurface}>
      <div className={s.stickyHeader}>
        <SourcingBanner />
        <NotchNavigation lite />
      </div>
      <main className={s.catalog}>
        <header className={s.heading}>
          <div>
            <h1>Dataset library</h1>
            <p>
              {all
                ? `Explore ${result.total.toLocaleString("en-US")} datasets across ${topical.length} subject areas.`
                : "Browse datasets by subject, format and access."}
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
                placeholder="Search datasets, topics, formats…"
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
            <nav className={s.menu} aria-label="Browse by category">
              <h2>Categories</h2>
              <Link
                href={href({ subject: "/datasets" })}
                aria-current={!selectedIds.length ? "page" : undefined}
              >
                <LayoutGrid size={16} aria-hidden="true" />
                <span>All categories</span>
              </Link>
              {inRail.map(subjectLink)}
              {!!more.length && (
                <details>
                  <summary>
                    More categories <ChevronDown size={14} />
                  </summary>
                  {more.map(subjectLink)}
                </details>
              )}
              <Link
                className={s.directory}
                href={href({ subject: "/datasets/categories" })}
              >
                Category directory <ArrowRight size={14} />
              </Link>
            </nav>
            <nav className={s.menu} aria-label="Dataset collections">
              <h2>Kuinbee collections</h2>
              {collectionOptions.map((item, i) => {
                const Icon = [Layers, Leaf, Gem][i];
                return (
                  <Link
                    key={item.title}
                    prefetch={false}
                    href={item.href}
                    aria-current={
                      item.title === collectionLabels[collection]
                        ? "page"
                        : undefined
                    }
                  >
                    <Icon aria-hidden="true" size={16} />
                    <span>{item.title}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
          <div className={s.mobileFilters}>
            <CatalogSelect
              label="Category"
              value={subjectValue}
              options={subjectOptions}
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
            <CatalogResultsAnchor page={result.page}>
              <div className={s.resultsTitle}>
                <h2>{heading}</h2>
                <span>{result.total.toLocaleString("en-US")}</span>
              </div>
              <div className={s.sort}>
                <CatalogSelect
                  label="Sort by"
                  value={href({
                    sort: sort in SORT_LABELS ? sort : "relevance",
                  })}
                  options={sortOptions}
                />
              </div>
            </CatalogResultsAnchor>
            <div className={s.filters}>
              <details key={params.toString()}>
                <summary>
                  <SlidersHorizontal size={15} />
                  Filters{extra ? " · active" : ""}
                </summary>
                <form action={path} className={s.filterForm}>
                  {Array.from(params.entries())
                    .filter(([k]) =>
                      ["collection", "q", "pageSize", "sort"].includes(k)
                    )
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
                  <Button type="submit">Apply filters</Button>
                </form>
              </details>
              {(extra || query.q || tokens.length > 0) && (
                <Link
                  className={s.clear}
                  href={
                    collection === "all"
                      ? path
                      : path + "?collection=" + collection
                  }
                >
                  Clear filters
                </Link>
              )}
            </div>
            {result.items.length ? (
              <ul className={s.list}>
                {result.items.map((row) => (
                  <ListingRow key={row.id} row={row} />
                ))}
              </ul>
            ) : (
              <div className={s.empty}>
                <h3>No matching datasets</h3>
                <p>Try another subject, collection, or search term.</p>
                <Link href="/datasets">
                  Browse all datasets <ArrowRight size={16} />
                </Link>
              </div>
            )}
            <CatalogPagination
              page={result.page}
              pages={pages}
              pageSize={result.pageSize}
              total={result.total}
              hrefForPage={(page) => href({ page }) + "#dataset-results"}
            />
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  );
}
