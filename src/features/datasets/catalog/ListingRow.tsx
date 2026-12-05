import Link from "next/link";
import {
  contentModalityLabels,
  declaredMeasurement,
  physicalBytes,
} from "../content/content-description";
import type { Listing } from "./listings";
import { SaveListing } from "./SaveListing";
import { subjectStyle } from "./catalogSubjects";
import s from "./catalog.module.css";

function money(amount: string, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format(Number(amount));
}

export function listingAccess(row: Listing) {
  if (row.price && row.mode !== "FREE")
    return (
      money(row.price.amount, row.price.currency) +
      (row.perFile ? " per file" : "")
    );
  return {
    FREE: "Free full dataset",
    PAID: "Paid access",
    ENQUIRY: "Price on request",
    SAMPLE_ONLY: "Sample only",
    UNAVAILABLE: "Access unavailable",
  }[row.mode];
}

function listingFacts(row: Listing) {
  const facts: [string, string][] = [];
  const quantity = row.measurements
    .find((group) => group.scope === "REPRESENTED_COLLECTION")
    ?.values.find((value) => value.state !== "UNKNOWN");
  if (quantity) facts.push(["Collection", declaredMeasurement(quantity)]);
  if (row.statedSize) facts.push(["Collection size", row.statedSize]);
  if (
    row.format?.rows &&
    !row.statedSize &&
    (row.mode === "PAID" || row.mode === "FREE")
  )
    facts.push(["Records", row.format.rows.toLocaleString("en-US") + " rows"]);
  if (
    row.format?.fileFormat &&
    !["UNKNOWN", "OTHER"].includes(row.format.fileFormat)
  )
    facts.push(["File format", row.format.fileFormat]);
  if (row.modalities.length)
    facts.push(["Data type", contentModalityLabels(row.modalities).join(", ")]);
  for (const material of row.materials)
    facts.push([
      material.component === "SAMPLE" ? "Sample size" : "Full upload",
      physicalBytes(material.sizeBytes),
    ]);
  if (row.coverage) facts.push(["Coverage", row.coverage]);
  if (row.license) facts.push(["License", row.license]);
  return facts;
}

export function ListingRow({ row }: { row: Listing }) {
  const facts = listingFacts(row);
  return (
    <li
      className={s.card}
      data-dataset-listing={row.id}
      data-content-card={row.representation === "CONTENT" ? row.id : undefined}
    >
      <div className={s.band} data-pattern={subjectStyle(row.category).pattern}>
        <span>{row.category || "Dataset"}</span>
      </div>
      <div className={s.cardBody}>
        <div className={s.cardHeading}>
          <h3>
            <Link
              prefetch={false}
              href={`/datasets/${encodeURIComponent(row.id)}`}
            >
              {row.title}
            </Link>
          </h3>
          <SaveListing id={row.id} title={row.title} />
        </div>
        {row.summary && <p className={s.description}>{row.summary}</p>}
        {facts.length > 0 && (
          <dl className={s.facts}>
            {facts.slice(0, 4).map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className={s.access}>
        <div>
          <strong>{listingAccess(row)}</strong>
          {row.price?.original && row.mode !== "FREE" && (
            <del>{money(row.price.original, row.price.currency)}</del>
          )}
          {row.mode === "ENQUIRY" && row.price && (
            <small>Full access by enquiry</small>
          )}
        </div>
        <div>
          {row.enterprise && <small>Kuinbee Enterprise</small>}
          {row.free && <small>Kuinbee Free</small>}
          {row.sample && row.mode !== "SAMPLE_ONLY" && (
            <small>Sample available</small>
          )}
          {row.buyInParts && <small>Buy in parts</small>}
        </div>
      </div>
    </li>
  );
}
