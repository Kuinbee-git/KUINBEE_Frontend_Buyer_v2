import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  AudioLines,
  Box,
  Braces,
  Database,
  FileText,
  Film,
  Gem,
  Image as ImageIcon,
  Layers,
  Leaf,
  Table2,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { DialogDescription, DialogTitle } from "@/shared/components/ui/dialog";
import {
  contentModalityLabels,
  declaredMeasurement,
  physicalBytes,
} from "../content/content-description";
import type { Listing } from "./listings";
import { ListingPreview } from "./ListingPreview";
import { SaveListing } from "./SaveListing";
import s from "./catalog.module.css";

const modalityStyles = {
  AUDIO: { icon: AudioLines, label: "Audio" },
  IMAGE: { icon: ImageIcon, label: "Images" },
  VIDEO: { icon: Film, label: "Video" },
  CAD: { icon: Box, label: "CAD / 3D" },
  TEXT: { icon: FileText, label: "Text" },
  SENSOR: { icon: Activity, label: "Sensor" },
  TABULAR: { icon: Table2, label: "Tabular" },
} satisfies Record<
  Listing["modalities"][number],
  { icon: typeof Box; label: string }
>;

function listingType(row: Listing, format: string | null) {
  const [first, second] = row.modalities;
  if (second) {
    const labels = row.modalities.map((m) => modalityStyles[m].label);
    return {
      icon: Layers,
      kind: "MIXED",
      label:
        labels.slice(0, 2).join(" + ") +
        (labels.length > 2 ? ` +${labels.length - 2}` : ""),
    };
  }
  if (first) return { ...modalityStyles[first], kind: first };
  if (format) {
    const table = ["CSV", "EXCEL", "TSV", "PARQUET", "FEATHER"].includes(
      format
    );
    return {
      icon: table ? Table2 : Braces,
      label: format,
      kind: table ? "TABULAR" : "FILE",
    };
  }
  return { icon: Database, label: "Dataset", kind: "OTHER" };
}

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

type Fact = [label: string, value: string];

function listingFacts(row: Listing, format: string | null) {
  const facts: Fact[] = [];
  for (const group of row.measurements.filter(
    (g) => g.scope === "REPRESENTED_COLLECTION"
  )) {
    for (const value of group.values.filter((v) => v.state !== "UNKNOWN"))
      facts.push(["Collection", declaredMeasurement(value)]);
  }
  if (row.statedSize) facts.push(["Collection size", row.statedSize]);
  if (row.mode === "PAID" || row.mode === "FREE") {
    if (row.format?.rows != null)
      facts.push(["Rows", row.format.rows.toLocaleString("en-US")]);
    if (row.format?.cols != null)
      facts.push(["Columns", row.format.cols.toLocaleString("en-US")]);
  }
  if (row.coverage) facts.push(["Coverage", row.coverage]);
  if (format) facts.push(["File format", format]);
  for (const material of row.materials)
    facts.push([
      material.component === "SAMPLE" ? "Sample size" : "Full upload",
      physicalBytes(material.sizeBytes),
    ]);
  if (row.license) facts.push(["License", row.license]);
  return facts;
}

function Facts({ items, className }: { items: Fact[]; className: string }) {
  if (!items.length) return null;
  return (
    <dl className={className}>
      {items.map(([label, value], i) => (
        <div key={i}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ListingRow({ row }: { row: Listing }) {
  const format =
    row.format?.fileFormat &&
    !["UNKNOWN", "OTHER"].includes(row.format.fileFormat)
      ? row.format.fileFormat
      : null;
  const type = listingType(row, format);
  const facts = listingFacts(row, format);
  // The band already displays the file format for older listings without a declared modality.
  const cardFacts = facts.filter(
    ([label]) =>
      label !== "License" && !(label === "File format" && type.label === format)
  );
  const summary =
    row.summary?.length === 350 && !/[.!?…]$/.test(row.summary)
      ? row.summary.replace(/\s+\S*$/, "").trimEnd() + "…"
      : row.summary;
  const href = `/datasets/${encodeURIComponent(row.id)}`;
  const access = listingAccess(row);
  const accessNotes = [
    row.mode === "ENQUIRY" && row.price && "Full access by enquiry",
    row.sample && row.mode !== "SAMPLE_ONLY" && "Sample available",
  ]
    .filter(Boolean)
    .join(" · ");
  const previewAccessNotes = [accessNotes, row.buyInParts && "Buy in parts"]
    .filter(Boolean)
    .join(" · ");
  const price = (
    <>
      <strong>{access}</strong>
      {row.price?.original && row.mode !== "FREE" && (
        <del>{money(row.price.original, row.price.currency)}</del>
      )}
    </>
  );
  const identity = (
    <div className={s.identity}>
      {row.category && <span>{row.category}</span>}
      {row.enterprise && (
        <span>
          <Gem size={13} aria-hidden="true" /> Kuinbee Enterprise
        </span>
      )}
      {row.free && (
        <span>
          <Leaf size={13} aria-hidden="true" /> Kuinbee Free
        </span>
      )}
    </div>
  );
  return (
    <li
      className={s.card}
      data-kind={type.kind}
      data-dataset-listing={row.id}
      data-content-card={row.representation === "CONTENT" ? row.id : undefined}
    >
      <div className={s.band}>
        <span className={s.type}>
          <type.icon size={18} aria-hidden="true" />
          {type.label}
        </span>
        <SaveListing id={row.id} title={row.title} />
      </div>
      <div className={s.cardBody}>
        {identity}
        <h3>
          <Link prefetch={false} href={href}>
            <span>{row.title}</span>
          </Link>
        </h3>
        {summary && <p className={s.description}>{summary}</p>}
        <Facts items={cardFacts.slice(0, 2)} className={s.facts} />
      </div>
      <div className={s.access}>
        <div className={s.pricing}>
          <div>{price}</div>
          {accessNotes && <small>{accessNotes}</small>}
        </div>
        <ListingPreview title={row.title} kind={type.kind}>
          <div className={s.previewBand}>
            <span className={s.type}>
              <type.icon size={19} aria-hidden="true" />
              {type.label}
            </span>
          </div>
          <div className={s.previewBody}>
            {identity}
            <DialogTitle tabIndex={-1}>{row.title}</DialogTitle>
            <DialogDescription
              className={summary ? s.previewDescription : "sr-only"}
            >
              {summary || "Dataset metadata and access details."}
            </DialogDescription>
            <Facts
              className={s.previewFacts}
              items={[
                ...(row.modalities.length
                  ? [
                      [
                        "Data type",
                        contentModalityLabels(row.modalities).join(", "),
                      ] as Fact,
                    ]
                  : []),
                ...facts,
              ]}
            />
            {!!row.tags.length && (
              <ul className={s.tags} aria-label="Topics">
                {row.tags.map((tag, i) => (
                  <li key={i}>{tag}</li>
                ))}
              </ul>
            )}
          </div>
          <div className={s.previewFooter}>
            <div className={s.pricing}>
              <div>{price}</div>
              {previewAccessNotes && <small>{previewAccessNotes}</small>}
            </div>
            <Button asChild size="sm">
              <Link prefetch={false} href={href}>
                View dataset <ArrowUpRight aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </ListingPreview>
      </div>
    </li>
  );
}
