"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, ChevronDown, Search } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Checkbox } from "@/shared/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { subjectIcon } from "./catalogSubjects";
import s from "./catalog.module.css";

const selectionLimit = 20;

export function CatalogCategoryPicker({
  allHref,
  categories,
  selectedIds,
  mobileLabel,
}: {
  allHref: string;
  categories: { id: string; name: string; count?: number; href: string }[];
  selectedIds: string[];
  mobileLabel?: string;
}) {
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState(() => new Set(selectedIds));
  const matching = categories.filter(({ name }) =>
    name.toLowerCase().includes(search.trim().toLowerCase())
  );
  const changed =
    draft.size !== selectedIds.length ||
    selectedIds.some((id) => !draft.has(id));

  function apply() {
    let target = allHref;
    const single =
      draft.size === 1 && categories.find(({ id }) => draft.has(id));
    if (single) {
      target = single.href;
    } else if (draft.size) {
      const [path, query] = allHref.split("?");
      const params = new URLSearchParams(query);
      draft.forEach((id) => params.append("category", id));
      target = path + "?" + params.toString();
    }
    setOpen(false);
    router.push(target);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) {
          setSearch("");
          setDraft(new Set(selectedIds));
        }
        setOpen(next);
      }}
    >
      {mobileLabel ? (
        <div className={s.mobileCategoryPicker}>
          <span>Category</span>
          <DialogTrigger aria-label={`Category: ${mobileLabel}`}>
            <span>{mobileLabel}</span>
            <ChevronDown size={16} aria-hidden="true" />
          </DialogTrigger>
        </div>
      ) : (
        <DialogTrigger className={s.moreCategoriesTrigger}>
          More categories <ArrowUpRight size={15} aria-hidden="true" />
        </DialogTrigger>
      )}
      <DialogContent
        className={s.categoryPicker}
        overlayClassName={s.categoryPickerOverlay}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          heading.current?.focus({ preventScroll: true });
        }}
      >
        <header className={s.categoryPickerHeader}>
          <DialogTitle ref={heading} tabIndex={-1}>
            Choose categories
          </DialogTitle>
          <DialogDescription>
            Select one or more categories to narrow the catalog.
          </DialogDescription>
        </header>
        <div className={s.categoryPickerSearch}>
          <Search size={17} aria-hidden="true" />
          <Input
            type="search"
            aria-label="Search categories"
            placeholder="Search categories"
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />
        </div>
        <div className={s.categoryPickerOptions}>
          {matching.length ? (
            <div
              className={s.categoryPickerGrid}
              role="group"
              aria-label="Categories"
            >
              {matching.map(({ id, name, count }) => {
                const Icon = subjectIcon(name);
                return (
                  <label key={id} className={s.categoryPickerOption}>
                    <Checkbox
                      checked={draft.has(id)}
                      disabled={draft.size >= selectionLimit && !draft.has(id)}
                      onCheckedChange={(checked) => {
                        setDraft((current) => {
                          const next = new Set(current);
                          if (checked === true) next.add(id);
                          else next.delete(id);
                          return next;
                        });
                      }}
                    />
                    <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                    <span>{name}</span>
                    {count != null && (
                      <small aria-label={`${count} datasets`}>{count}</small>
                    )}
                  </label>
                );
              })}
            </div>
          ) : (
            <p role="status">No matching categories</p>
          )}
        </div>
        <footer className={s.categoryPickerFooter}>
          <span role="status">
            {draft.size >= selectionLimit
              ? "20 categories selected (maximum)"
              : draft.size
                ? `${draft.size} selected`
                : "All categories"}
          </span>
          <div className={s.categoryPickerActions}>
            <Button
              type="button"
              variant="ghost"
              disabled={!draft.size}
              onClick={() => setDraft(new Set())}
            >
              Clear selection
            </Button>
            <Button type="button" disabled={!changed} onClick={apply}>
              Apply categories
            </Button>
          </div>
        </footer>
      </DialogContent>
    </Dialog>
  );
}
