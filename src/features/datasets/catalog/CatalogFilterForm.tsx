"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  ArrowRight,
  ListFilter,
  LoaderCircle,
  MapPin,
  Tag,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/shared/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import s from "./catalog.module.css";

const prices = [
  { value: "all", label: "Any price" },
  { value: "free", label: "Free" },
  { value: "paid", label: "Paid" },
];
const currencies = ["INR", "USD", "EUR", "GBP"];

export function CatalogFilterForm({
  path,
  search,
  clearHref,
}: {
  path: string;
  search: string;
  clearHref?: string;
}) {
  const router = useRouter();
  const params = new URLSearchParams(search);
  const [pricing, setPricing] = useState(params.get("pricingType") || "all");
  const [applying, startTransition] = useTransition();
  const paid = pricing === "paid";

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (applying) return;
    const next = new URLSearchParams();
    for (const [key, value] of new FormData(event.currentTarget)) {
      if (
        typeof value === "string" &&
        value.trim() &&
        !(key === "pricingType" && value === "all")
      ) {
        next.append(key, value.trim());
      }
    }
    startTransition(() => {
      router.push(path + (next.size ? "?" + next : "") + "#dataset-results", {
        scroll: false,
      });
    });
  }

  return (
    <form
      action={path}
      onSubmit={applyFilters}
      aria-label="Filter datasets"
      aria-busy={applying}
    >
      {Array.from(params.entries())
        .filter(([key]) =>
          ["category", "collection", "q", "pageSize", "sort"].includes(key)
        )
        .map(([key, value], index) => (
          <input key={index} type="hidden" name={key} value={value} />
        ))}
      <div className={s.filterGroups}>
        <fieldset className={s.filterGroup}>
          <legend>
            <Tag aria-hidden="true" /> Price
          </legend>
          <RadioGroup
            aria-label="Pricing"
            name="pricingType"
            value={pricing}
            onValueChange={setPricing}
            className={s.priceChoices}
          >
            {prices.map(({ value, label }) => (
              <Label
                key={value}
                htmlFor={`catalog-price-${value}`}
                className={s.priceChoice}
              >
                <RadioGroupItem
                  id={`catalog-price-${value}`}
                  value={value}
                  className="sr-only"
                />
                {label}
              </Label>
            ))}
          </RadioGroup>
          <div
            className={s.priceDisclosure}
            data-expanded={paid}
            inert={!paid}
            aria-hidden={!paid}
          >
            <div className={s.priceFields}>
              <div className={s.filterField}>
                <Label htmlFor="catalog-currency">Currency</Label>
                <Select
                  name="currency"
                  defaultValue={params.get("currency") || "INR"}
                  disabled={!paid}
                >
                  <SelectTrigger
                    id="catalog-currency"
                    className="h-10 bg-background dark:bg-background"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="motion-reduce:animate-none">
                    {currencies.map((value) => (
                      <SelectItem value={value} key={value}>
                        {value}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className={s.priceRange}>
                {(
                  [
                    ["minPrice", "Min price"],
                    ["maxPrice", "Max price"],
                  ] as const
                ).map(([name, label]) => (
                  <div className={s.filterField} key={name}>
                    <Label htmlFor={`catalog-${name}`}>{label}</Label>
                    <Input
                      id={`catalog-${name}`}
                      type="number"
                      name={name}
                      min="0"
                      step="any"
                      disabled={!paid}
                      defaultValue={params.get(name) ?? ""}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </fieldset>
        <fieldset className={s.filterGroup}>
          <legend>
            <MapPin aria-hidden="true" /> Coverage
          </legend>
          <div className={s.coverageFields}>
            {(
              [
                ["country", "Country"],
                ["state", "State or region"],
                ["city", "City"],
              ] as const
            ).map(([name, label]) => (
              <div className={s.filterField} key={name}>
                <Label htmlFor={`catalog-${name}`}>{label}</Label>
                <Input
                  id={`catalog-${name}`}
                  name={name}
                  defaultValue={params.get(name) ?? ""}
                />
              </div>
            ))}
          </div>
        </fieldset>
        <fieldset className={s.filterGroup}>
          <legend>
            <ListFilter aria-hidden="true" /> Dataset details
          </legend>
          <div className={s.metadataFields}>
            <div className={s.filterField}>
              <Label htmlFor="catalog-filter-tags">Tags</Label>
              <Input
                id="catalog-filter-tags"
                name="tags"
                placeholder="e.g. speech, audio"
                defaultValue={params.get("tags") ?? ""}
              />
            </div>
            <div className={s.filterField}>
              <Label htmlFor="catalog-filter-score">Minimum KDTS score</Label>
              <Input
                id="catalog-filter-score"
                type="number"
                name="minKdtsScore"
                min="0"
                max="100"
                step="any"
                placeholder="0–100"
                defaultValue={params.get("minKdtsScore") ?? ""}
              />
            </div>
          </div>
        </fieldset>
      </div>
      <div className={s.filterActions}>
        {clearHref && (
          <Button asChild variant="ghost">
            <Link
              scroll={false}
              prefetch={false}
              href={clearHref + "#dataset-results"}
            >
              Clear filters
            </Link>
          </Button>
        )}
        <Button type="submit" disabled={applying} className={s.applyFilters}>
          {applying ? "Applying…" : "Apply filters"}
          {applying ? (
            <LoaderCircle
              aria-hidden="true"
              className="motion-safe:animate-spin"
            />
          ) : (
            <ArrowRight aria-hidden="true" className={s.applyArrow} />
          )}
        </Button>
      </div>
    </form>
  );
}
