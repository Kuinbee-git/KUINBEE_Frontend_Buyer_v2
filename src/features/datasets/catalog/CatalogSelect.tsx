"use client";

import { useId, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { cn } from "@/shared/utils/cn";
import s from "./catalog.module.css";

export function CatalogSelect({
  label,
  value,
  options,
  showLabel = true,
  scroll = true,
  icon,
  triggerClassName,
}: {
  label: string;
  value: string;
  options: { title: string; href: string }[];
  showLabel?: boolean;
  scroll?: boolean;
  icon?: ReactNode;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const id = useId();
  return (
    <div className={s.catalogSelect}>
      {showLabel && <Label htmlFor={id}>{label}</Label>}
      <Select
        value={value}
        onValueChange={(href) => router.push(href, { scroll })}
      >
        <SelectTrigger
          id={id}
          aria-label={label}
          className={cn(
            "h-10 select-none gap-2 bg-background dark:bg-background",
            triggerClassName
          )}
        >
          {icon ? (
            <span className={s.selectLabel}>
              {icon}
              <SelectValue />
            </span>
          ) : (
            <SelectValue />
          )}
        </SelectTrigger>
        <SelectContent
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className={cn(s.selectMenu, "duration-200")}
        >
          {options.map(({ title, href }) => (
            <SelectItem key={href} value={href} className={s.selectOption}>
              {title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
