"use client";

import Link, { useLinkStatus } from "next/link";
import { Handshake, LibraryBig } from "lucide-react";
import { cn } from "@/shared/utils/cn";

export function marketplaceTypeHref(
  type: "datasets" | "services",
  query?: string
) {
  const path = type === "datasets" ? "/datasets" : "/data-request/services";
  const search = query?.trim();
  return search ? `${path}?q=${encodeURIComponent(search)}` : path;
}

interface MarketplaceTypeToggleProps {
  active: "datasets" | "services";
  query?: string;
  datasetsTotal?: number;
  servicesTotal?: number;
  className?: string;
}

export function MarketplaceTypeToggle({
  active,
  query,
  datasetsTotal,
  servicesTotal,
  className,
}: MarketplaceTypeToggleProps) {
  const options = [
    {
      type: "datasets",
      label: "Datasets",
      icon: LibraryBig,
      count: datasetsTotal,
    },
    {
      type: "services",
      label: "Services",
      icon: Handshake,
      count: servicesTotal,
    },
  ] as const;

  return (
    <nav
      aria-label="Marketplace result type"
      className={cn(
        "grid h-11 min-w-0 shrink-0 grid-cols-2 items-stretch rounded-xl border border-border bg-muted/40 p-1",
        className
      )}
    >
      {options.map(({ type, label, icon: Icon, count }) => {
        const current = active === type;
        const itemClass = cn(
          "relative flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring motion-safe:transition-[background-color,color,box-shadow] motion-safe:duration-150",
          current
            ? "bg-card text-foreground shadow-sm ring-1 ring-inset ring-border"
            : "text-muted-foreground hover:bg-card/70 hover:text-foreground"
        );
        const content = (
          <>
            <Icon
              className="size-4 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {label}
            {current && count != null && (
              <span className="text-xs tabular-nums text-muted-foreground">
                {count.toLocaleString()}
              </span>
            )}
          </>
        );
        return current ? (
          <span key={type} aria-current="page" className={itemClass}>
            {content}
          </span>
        ) : (
          <Link
            key={type}
            className={itemClass}
            prefetch={false}
            href={marketplaceTypeHref(type, query)}
          >
            {content}
            <PendingSwitch />
          </Link>
        );
      })}
    </nav>
  );
}

function PendingSwitch() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span
      aria-hidden="true"
      className="absolute inset-x-4 bottom-0.5 h-0.5 rounded-full bg-current opacity-40 motion-safe:animate-pulse"
    />
  ) : null;
}
