import { z } from "zod";
import { API_BASE_URL } from "@/core/api/endpoints";
import { DATASET_CONTENT_BUYER_ENABLED } from "@/lib/dataset-content-environment";
import {
  DatasetCatalogueMaterialSummarySchema,
  DatasetPublicDescriptionSchema,
  DatasetModalitySchema,
} from "@kuinbee/dataset-preparation-contracts";
import type { DatasetListQuery } from "@/types";

export const collectionLabels = {
  all: "All datasets",
  "kuinbee-free": "Kuinbee Free",
  "kuinbee-enterprise": "Kuinbee Enterprise",
} as const;
export type Collection = keyof typeof collectionLabels;

const nullableText = z.string().nullable();
const listingSchema = z
  .object({
    id: z.string(),
    title: z.string(),
    category: nullableText,
    summary: nullableText,
    representation: z.enum(["LEGACY", "CONTENT"]),
    enterprise: z.boolean(),
    free: z.boolean(),
    license: nullableText,
    tags: z.array(z.string()),
    updatedAt: z.string(),
    searchScore: z.number().nullable(),
    mode: z.enum(["FREE", "PAID", "ENQUIRY", "SAMPLE_ONLY", "UNAVAILABLE"]),
    price: z
      .object({
        amount: z.string(),
        currency: z.string(),
        original: nullableText,
      })
      .nullable(),
    perFile: z.boolean(),
    sample: z.boolean(),
    buyInParts: z.boolean(),
    modalities: z.array(DatasetModalitySchema),
    measurements: z
      .array(DatasetPublicDescriptionSchema.shape.measurements.element)
      .max(3),
    materials: z.array(DatasetCatalogueMaterialSummarySchema),
    format: z
      .object({
        fileFormat: nullableText,
        rows: z.number().nullable(),
        cols: z.number().nullable(),
        fileSize: nullableText,
      })
      .nullable(),
    coverage: nullableText,
    statedSize: nullableText,
    score: nullableText,
  })
  .strict();
export type Listing = z.infer<typeof listingSchema>;
const pageSchema = z.object({
  items: z.array(listingSchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
});

export async function readListings(
  query: DatasetListQuery,
  collection: Collection
) {
  const version = DATASET_CONTENT_BUYER_ENABLED ? "v2" : "v1";
  const url = new URL(
    `/api/${version}/marketplace/datasets/listings`,
    API_BASE_URL
  );
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined)
      for (const entry of Array.isArray(value) ? value : [value])
        url.searchParams.append(key, String(entry));
  }
  if (collection !== "all") url.searchParams.set("collection", collection);
  const response = await fetch(url, {
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(18000),
  });
  if (!response.ok)
    throw new Error(`Dataset listings unavailable (${response.status})`);
  return pageSchema.parse((await response.json()).data);
}
