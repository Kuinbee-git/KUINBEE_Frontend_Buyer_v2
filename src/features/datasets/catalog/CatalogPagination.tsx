import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/shared/components/ui/pagination";
import { CatalogSelect } from "./CatalogSelect";
import { PageTurnFeedback } from "./PageTurnFeedback";
import s from "./catalog.module.css";

function PageStep({
  direction,
  href,
  showLabel,
}: {
  direction: "previous" | "next";
  href?: string;
  showLabel?: boolean;
}) {
  const previous = direction === "previous";
  const label = previous ? "Previous page" : "Next page";
  const Icon = previous ? ChevronLeft : ChevronRight;
  return (
    <PaginationItem>
      {href ? (
        <Link
          prefetch={false}
          scroll={false}
          href={href}
          aria-label={label}
          rel={previous ? "prev" : "next"}
        >
          {previous && <Icon size={16} aria-hidden="true" />}
          {showLabel && label}
          {!previous && <Icon size={16} aria-hidden="true" />}
          <PageTurnFeedback />
        </Link>
      ) : (
        <span aria-hidden="true" className={s.disabledPage}>
          <Icon size={16} />
        </span>
      )}
    </PaginationItem>
  );
}

export function CatalogPagination({
  page,
  pages,
  hrefForPage,
  position,
}: {
  page: number;
  pages: number;
  hrefForPage: (page: number) => string;
  position: "top" | "bottom";
}) {
  if (pages <= 1) return null;

  const atTop = position === "top";
  const picker = atTop
    ? Array.from({ length: pages }, (_, index) => {
        const number = index + 1;
        return {
          href: hrefForPage(number),
          title: `${number} / ${pages}`,
        };
      })
    : [];

  return (
    <Pagination
      className={s.pagination}
      data-position={position}
      aria-label={
        atTop ? "Dataset pagination" : "Dataset pagination at end of results"
      }
    >
      <PaginationContent>
        <PageStep
          direction="previous"
          href={page > 1 ? hrefForPage(page - 1) : undefined}
          showLabel={!atTop}
        />
        {atTop && (
          <PaginationItem className={s.pagePicker}>
            <CatalogSelect
              label="Dataset page"
              showLabel={false}
              value={hrefForPage(page)}
              options={picker}
              scroll={false}
              triggerClassName={s.pageTrigger}
            />
          </PaginationItem>
        )}
        <PageStep
          direction="next"
          href={page < pages ? hrefForPage(page + 1) : undefined}
          showLabel={!atTop}
        />
      </PaginationContent>
    </Pagination>
  );
}
