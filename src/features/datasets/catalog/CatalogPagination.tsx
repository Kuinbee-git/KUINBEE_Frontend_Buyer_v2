import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@/shared/components/ui/pagination";
import s from "./catalog.module.css";

export function CatalogPagination({
  page,
  pages,
  total,
  pageSize,
  hrefForPage,
}: {
  page: number;
  pages: number;
  total: number;
  pageSize: number;
  hrefForPage: (page: number) => string;
}) {
  if (pages <= 1) return null;

  const numbers = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((number) => number >= 1 && number <= pages)
    .sort((a, b) => a - b);
  const items = numbers.flatMap((number, index) =>
    number - numbers[index - 1] > 1 ? [`gap-${number}`, number] : [number]
  );
  const rangeStart = (page - 1) * pageSize + 1;
  const rangeEnd = Math.min(page * pageSize, total);

  return (
    <div className={s.pageBar}>
      <p>
        {rangeStart.toLocaleString()}–{rangeEnd.toLocaleString()} of{" "}
        {total.toLocaleString()} datasets
      </p>
      <Pagination className={s.pagination} aria-label="Dataset pagination">
        <PaginationContent>
          <PaginationItem>
            {page > 1 ? (
              <Link
                prefetch={false}
                scroll={false}
                href={hrefForPage(page - 1)}
                aria-label="Previous page"
                rel="prev"
              >
                <ChevronLeft size={17} aria-hidden="true" />
              </Link>
            ) : (
              <span aria-hidden="true" className={s.disabledPage}>
                <ChevronLeft size={17} />
              </span>
            )}
          </PaginationItem>
          {items.map((item) => (
            <PaginationItem key={item}>
              {typeof item === "string" ? (
                <span className={s.pageGap} aria-hidden="true">
                  …
                </span>
              ) : item === page ? (
                <span
                  aria-current="page"
                  aria-label={`Page ${item} of ${pages}`}
                >
                  {item}
                </span>
              ) : (
                <Link
                  prefetch={false}
                  scroll={false}
                  href={hrefForPage(item)}
                  aria-label={`Page ${item}`}
                >
                  {item}
                </Link>
              )}
            </PaginationItem>
          ))}
          <PaginationItem>
            {page < pages ? (
              <Link
                prefetch={false}
                scroll={false}
                href={hrefForPage(page + 1)}
                aria-label="Next page"
                rel="next"
              >
                <ChevronRight size={17} aria-hidden="true" />
              </Link>
            ) : (
              <span aria-hidden="true" className={s.disabledPage}>
                <ChevronRight size={17} />
              </span>
            )}
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    </div>
  );
}
