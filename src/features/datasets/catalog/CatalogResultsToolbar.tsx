"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownWideNarrow,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react";
import { useLenis } from "lenis/react";
import { Button } from "@/shared/components/ui/button";
import { CatalogSelect } from "./CatalogSelect";
import s from "./catalog.module.css";

export function CatalogResultsToolbar({
  title,
  range,
  page,
  sortValue,
  sortOptions,
  activeFilters,
  filterScope,
  filters,
  pagination,
}: {
  title: string;
  range: string;
  page: number;
  sortValue: string;
  sortOptions: { title: string; href: string }[];
  activeFilters: number;
  filterScope: string;
  filters: ReactNode;
  pagination: ReactNode;
}) {
  const results = useRef<HTMLDivElement>(null);
  const filterToggle = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const [openScope, setOpenScope] = useState<string | null>(null);
  const filtersOpen = openScope === filterScope;
  const lenis = useLenis();

  useEffect(() => {
    if (window.location.hash !== "#dataset-results") return;
    const frame = window.requestAnimationFrame(() => {
      const toolbar = results.current;
      if (!toolbar) return;
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(toolbar, { immediate: true });
      } else {
        toolbar.scrollIntoView({ block: "start", behavior: "instant" });
      }
      toolbar.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [filterScope, lenis, page]);

  return (
    <div
      ref={results}
      id="dataset-results"
      className={s.resultsToolbar}
      tabIndex={-1}
    >
      <div className={s.resultsHeader}>
        <div className={s.resultsTitle}>
          <h2>{title}</h2>
          <p role="status">{range}</p>
        </div>
        {pagination}
        <div className={s.resultsActions}>
          <Button
            ref={filterToggle}
            type="button"
            variant="outline"
            className={s.filterToggle}
            aria-expanded={filtersOpen}
            aria-controls={panelId}
            onClick={() => setOpenScope(filtersOpen ? null : filterScope)}
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filters
            {activeFilters > 0 && (
              <span
                key={activeFilters}
                className={s.filterCount}
                aria-label={`${activeFilters} active filters`}
              >
                {activeFilters}
              </span>
            )}
            <ChevronDown
              className={s.filterChevron}
              size={14}
              aria-hidden="true"
            />
          </Button>
          <CatalogSelect
            label="Sort by"
            showLabel={false}
            value={sortValue}
            options={sortOptions}
            icon={<ArrowDownWideNarrow size={16} aria-hidden="true" />}
          />
        </div>
      </div>
      <div
        className={s.filterPanel}
        id={panelId}
        data-open={filtersOpen}
        inert={!filtersOpen}
        aria-hidden={!filtersOpen}
        onKeyDown={(event) => {
          if (
            event.key === "Escape" &&
            !event.defaultPrevented &&
            event.currentTarget.contains(event.target as Node)
          ) {
            setOpenScope(null);
            filterToggle.current?.focus();
          }
        }}
      >
        <div className={s.filterPanelClip}>
          <div className={s.filterSurface} key={filterScope}>
            {filters}
          </div>
        </div>
      </div>
    </div>
  );
}
