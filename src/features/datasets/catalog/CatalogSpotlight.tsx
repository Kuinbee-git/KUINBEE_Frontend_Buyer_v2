"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, AudioLines, Pause, Play, ScanLine } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/shared/components/ui/button";
import type { FeaturedListing } from "./featuredListings";
import s from "./catalog.module.css";

const verticalLabels = {
  engineering: { title: "Engineering", short: "Engineering" },
  imaging: { title: "Medical imagery", short: "Imaging" },
  audio: { title: "Call center audio", short: "Audio" },
} as const;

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

  return (
    <section
      className={s.spotlight}
      aria-label="Featured datasets"
      aria-roledescription={stacked ? "carousel" : undefined}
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
          const active = index === activeIndex;
          const Icon = listing.vertical === "imaging" ? ScanLine : AudioLines;
          return (
            <article
              key={listing.id}
              className={s.spotlightCard}
              data-vertical={listing.vertical}
              data-active={active}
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
        <div className={s.spotlightControls}>
          <div
            className={s.spotlightTabs}
            role="group"
            aria-label="Featured verticals"
          >
            {listings.map(({ id, vertical }, index) => (
              <button
                key={id}
                type="button"
                aria-pressed={index === activeIndex}
                aria-label={verticalLabels[vertical].title}
                onClick={() => setActiveIndex(index)}
              >
                <span className={s.spotlightTabTitle}>
                  {verticalLabels[vertical].title}
                </span>
                <span className={s.spotlightTabShort}>
                  {verticalLabels[vertical].short}
                </span>
              </button>
            ))}
          </div>
          <button
            className={s.spotlightPlayback}
            type="button"
            aria-label={rotation ? "Pause rotation" : "Play rotation"}
            onClick={() => setOverriddenRotation(!rotation)}
          >
            {rotation ? <Pause size={14} /> : <Play size={14} />}
          </button>
        </div>
      )}
    </section>
  );
}
