import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import {
  contentModalityLabels,
  declaredMeasurement,
  physicalBytes,
} from "../content/content-description";
import type { Listing } from "./listings";
import { SaveListing } from "./SaveListing";
import s from "./catalog.module.css";

function money(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Number(amount));
}

function facts(row: Listing) {
  const values: string[] = [];
  if (row.modalities.length)
    values.push(contentModalityLabels(row.modalities).join(", "));
  const format = row.format;
  if (format?.fileFormat && !["UNKNOWN", "OTHER"].includes(format.fileFormat))
    values.push(format.fileFormat);
  if (row.statedSize) values.push(`${row.statedSize} collection`);
  const quantity = row.measurements
    .find((group) => group.scope === "REPRESENTED_COLLECTION")
    ?.values.find((v) => v.state !== "UNKNOWN");
  if (quantity) values.push(`${declaredMeasurement(quantity)} in collection`);
  if (
    format?.rows != null &&
    format.rows > 0 &&
    !row.statedSize &&
    ["PAID", "FREE"].includes(row.mode)
  )
    values.push(`${format.rows.toLocaleString("en-US")} rows`);
  if (row.coverage) values.push(row.coverage);
  for (const material of row.materials)
    values.push(
      `${physicalBytes(material.sizeBytes)} ${material.component === "SAMPLE" ? "sample" : "full upload"}`
    );
  if (row.license) values.push(row.license);
  return values;
}

export function ListingRow({ row }: { row: Listing }) {
  const price = row.mode === "FREE" ? null : row.price;
  const access = price
    ? money(price.amount, price.currency) + (row.perFile ? " per file" : "")
    : {
        FREE: "Free full dataset",
        PAID: "Paid access",
        ENQUIRY: "Price on request",
        SAMPLE_ONLY: "Sample only",
        UNAVAILABLE: "Access unavailable",
      }[row.mode];
  return (
    <li
      className={s.row}
      data-dataset-listing={row.id}
      data-content-card={row.representation === "CONTENT" ? row.id : undefined}
    >
      <div className={s.identity}>
        <div className={s.eyebrow}>
          {[
            row.category,
            row.enterprise && "Kuinbee Enterprise",
            row.free && "Kuinbee Free",
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
        <h2>
          <Link
            prefetch={false}
            href={`/datasets/${encodeURIComponent(row.id)}`}
          >
            {row.title} <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </h2>
        {row.summary && <p>{row.summary}</p>}
      </div>
      <div className={s.facts}>
        {facts(row).map((value, index) => (
          <span key={index}>{value}</span>
        ))}
      </div>
      <div className={s.access}>
        <strong>{access}</strong>
        {price?.original && <del>{money(price.original, price.currency)}</del>}
        {row.mode === "ENQUIRY" && <span>Full collection by enquiry</span>}
        {row.sample && row.mode !== "SAMPLE_ONLY" && (
          <span>Sample available</span>
        )}
        {row.buyInParts && <span>Buy in parts</span>}
      </div>
      <SaveListing id={row.id} title={row.title} />
    </li>
  );
}
