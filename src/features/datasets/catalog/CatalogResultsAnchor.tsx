"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useLenis } from "lenis/react";
import s from "./catalog.module.css";

export function CatalogResultsAnchor({
  children,
  page,
}: {
  children: ReactNode;
  page: number;
}) {
  const results = useRef<HTMLDivElement>(null);
  const lenis = useLenis();

  useEffect(() => {
    if (window.location.hash !== "#dataset-results") return;
    const frame = window.requestAnimationFrame(() => {
      const heading = results.current;
      if (!heading) return;
      if (lenis) {
        lenis.resize();
        lenis.scrollTo(heading, { immediate: true });
      } else {
        heading.scrollIntoView({ block: "start", behavior: "instant" });
      }
      heading.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [lenis, page]);

  return (
    <div
      ref={results}
      id="dataset-results"
      className={s.resultsHead}
      tabIndex={-1}
    >
      {children}
    </div>
  );
}
