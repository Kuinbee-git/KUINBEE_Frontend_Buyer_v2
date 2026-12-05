"use client";

import { useRouter } from "next/navigation";

export function CatalogSelect({
  label,
  value,
  options,
}: {
  label: string;
  value: string;
  options: { title: string; href: string }[];
}) {
  const router = useRouter();
  return (
    <label>
      <span>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => router.push(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.href} value={option.href}>
            {option.title}
          </option>
        ))}
      </select>
    </label>
  );
}
