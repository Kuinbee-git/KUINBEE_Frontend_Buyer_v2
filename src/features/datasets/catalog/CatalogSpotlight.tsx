"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  AudioLines,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ScanLine,
} from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/shared/components/ui/button";
import type { FeaturedListing } from "./featuredListings";
import s from "./catalog.module.css";

const intervalMs = 7000;
const motionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(callback: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function CatalogSpotlight({
  listings,
}: {
  listings: FeaturedListing[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [overriddenRotation, setOverriddenRotation] = useState<boolean | null>(
    null
  );
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const reduceMotion = useSyncExternalStore(
    subscribeToMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false
  );
  const count = listings.length;
  const stacked = count > 1;
  const rotation = overriddenRotation ?? !reduceMotion;
  const rotating = stacked && rotation && !hovered && !focused;

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setActiveIndex((index) => (index + 1) % count);
      }
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [rotating, count]);

  if (!count) return null;

  function select(offset: number) {
    setActiveIndex((index) => (index + offset + count) % count);
  }

  return (
    <section
      className={s.spotlight}
      aria-label="Featured datasets"
      aria-roledescription={stacked ? "carousel" : undefined}
      data-stack-size={count}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
    >
      <div className={s.spotlightCards}>
        {listings.map((listing, index) => {
          const depth = (index - activeIndex + count) % count;
          const active = depth === 0;
          const Icon = listing.vertical === "imaging" ? ScanLine : AudioLines;
          return (
            <article
              key={listing.id}
              className={s.spotlightCard}
              data-vertical={listing.vertical}
              data-depth={depth}
              inert={!active}
              aria-hidden={!active}
              aria-roledescription={stacked ? "slide" : undefined}
              aria-label={stacked ? `${index + 1} of ${count}` : undefined}
            >
              <div className={s.featureArt} aria-hidden="true">
                <Image
                  src={listing.image}
                  alt=""
                  fill
                  sizes="(max-width: 767px) 80vw, (max-width: 1400px) 60vw, 760px"
                />
              </div>
              <div className={s.featureBody}>
                <div className={s.featureLabel}>
                  {listing.enterprise ? (
                    <Image src="/favicon.svg" alt="" width={21} height={9} />
                  ) : (
                    <Icon size={14} aria-hidden="true" />
                  )}
                  {listing.label}
                </div>
                <h2>{listing.title}</h2>
                {listing.description && <p>{listing.description}</p>}
                <small>{listing.access}</small>
                <Button asChild variant="secondary" size="sm">
                  <Link
                    prefetch={false}
                    href={`/datasets/${encodeURIComponent(listing.id)}`}
                  >
                    Explore dataset <ArrowUpRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="sr-only" aria-live={rotating ? "off" : "polite"}>
        {stacked &&
          `${listings[activeIndex].title}, ${activeIndex + 1} of ${count}`}
      </p>
      {stacked && (
        <div
          className={s.spotlightControls}
          role="group"
          aria-label="Featured dataset controls"
        >
          <button
            type="button"
            aria-label={rotation ? "Pause rotation" : "Play rotation"}
            onClick={() => setOverriddenRotation(!rotation)}
          >
            {rotation ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            type="button"
            aria-label="Previous featured dataset"
            onClick={() => select(-1)}
          >
            <ChevronLeft size={16} />
          </button>
          <span aria-hidden="true">
            {activeIndex + 1} / {count}
          </span>
          <button
            type="button"
            aria-label="Next featured dataset"
            onClick={() => select(1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
