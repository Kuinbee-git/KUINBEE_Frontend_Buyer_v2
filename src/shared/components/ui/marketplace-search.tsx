"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { useSearchSuggestions } from "@/hooks/api/useSearchSuggestions";
import { cn } from "@/shared/utils/cn";
import { Input } from "./input";
import { MarketplaceTypeToggle } from "./marketplace-type-toggle";
import { SearchSuggestionDropdown } from "./search-suggestion-dropdown";

interface MarketplaceSearchProps {
  active: "datasets" | "services";
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  datasetsTotal?: number;
  servicesTotal?: number;
  className?: string;
}

export function MarketplaceSearch({
  active,
  value,
  onValueChange,
  placeholder,
  ariaLabel,
  datasetsTotal,
  servicesTotal,
  className,
}: MarketplaceSearchProps) {
  const [debouncedValue, setDebouncedValue] = useState(value.trim());
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedValue(value.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [value]);

  const { data: suggestions, isLoading } = useSearchSuggestions(debouncedValue);

  return (
    <div
      data-marketplace-page-search
      className={cn("min-w-0 flex-1", className)}
    >
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 z-10 h-5 w-5 -translate-y-1/2 text-[#4e5a7e] dark:text-white/60"
            aria-hidden="true"
          />
          <Input
            value={value}
            onChange={(event) => {
              onValueChange(event.target.value.slice(0, 200));
              setSuggestionsOpen(true);
            }}
            onFocus={() => value.trim().length >= 2 && setSuggestionsOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setSuggestionsOpen(false);
              if (event.key === "Enter") {
                setSuggestionsOpen(false);
                event.currentTarget.blur();
              }
            }}
            placeholder={placeholder}
            aria-label={ariaLabel}
            className="h-11 rounded-xl border-[#1a2240]/20 bg-white/95 pl-11 pr-10 text-base text-[#1a2240] shadow-sm placeholder:text-sm placeholder:text-[#4e5a7e]/60 focus-visible:ring-[#1a2240]/30 dark:border-white/20 dark:bg-white/10 dark:text-white dark:placeholder:text-white/40 dark:focus-visible:ring-white/30"
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onValueChange("");
                setSuggestionsOpen(false);
              }}
              className="absolute right-2.5 top-1/2 z-10 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-[#4e5a7e] transition-colors hover:bg-muted hover:text-foreground dark:text-white/60"
              aria-label="Clear search"
            >
              <X className="size-4" />
            </button>
          )}
          {suggestionsOpen && (
            <SearchSuggestionDropdown
              datasets={suggestions?.datasets ?? []}
              services={suggestions?.services ?? []}
              isLoading={isLoading || debouncedValue !== value.trim()}
              query={debouncedValue}
              onClose={() => setSuggestionsOpen(false)}
              className="sm:mt-10"
            />
          )}
        </div>

        <MarketplaceTypeToggle
          active={active}
          query={value.trim() || undefined}
          datasetsTotal={datasetsTotal}
          servicesTotal={servicesTotal}
          className="order-first w-full shrink-0 sm:order-none sm:w-auto sm:min-w-[250px]"
        />
      </div>
    </div>
  );
}
