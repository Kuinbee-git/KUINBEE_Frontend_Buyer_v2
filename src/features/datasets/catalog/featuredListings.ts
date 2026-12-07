import { physicalBytes } from "../content/content-description";
import { listingAccess } from "./ListingRow";
import { collectionLabels, readListings, type Listing } from "./listings";

const verticals = [
  {
    key: "engineering",
    category: "Manufacturing",
    label: "Engineering",
    image: "/images/datasets/engineering-cad.webp",
    matches: (listing: Listing) =>
      listing.enterprise && listing.modalities.includes("CAD"),
  },
  {
    key: "imaging",
    category: "Medical Imagery",
    label: "Medical imagery",
    image:
      "/images/industries/healthcare/healthcare-hero-radiology-light-v2.webp",
    matches: (listing: Listing) => listing.modalities.includes("IMAGE"),
  },
  {
    key: "audio",
    category: "Call Center",
    label: "Call center audio",
    image: "/images/industries/voice/voice-hero-headset-light-v2.webp",
    matches: (listing: Listing) => listing.modalities.includes("AUDIO"),
  },
] as const;

export type FeaturedListing = {
  id: string;
  vertical: (typeof verticals)[number]["key"];
  image: string;
  label: string;
  enterprise: boolean;
  title: string;
  description: string | null;
  access: string;
};

export async function featuredListings(
  listings: Listing[],
  categories: { id: string; name: string }[],
  expectedCategoryRevision?: string
): Promise<FeaturedListing[]> {
  const featured = await Promise.all(
    verticals.map(async ({ key, category, label, image, matches }) => {
      const isEligible = (listing: Listing) =>
        listing.category === category &&
        listing.mode !== "UNAVAILABLE" &&
        matches(listing);
      let listing = listings.find(isEligible);
      const subject = categories.find(({ name }) => name === category);
      if (!listing && subject) {
        const fallback = await readListings(
          { categoryIds: [subject.id], pageSize: 12, expectedCategoryRevision },
          key === "engineering" ? "kuinbee-enterprise" : "all"
        ).catch(() => null);
        listing = fallback?.items.find(isEligible);
      }
      if (!listing) return null;

      const sample = listing.materials.find(
        ({ component }) => component === "SAMPLE"
      );
      const [title, ...subtitle] = listing.title.split(/\s+[—–]\s+/);
      return {
        id: listing.id,
        vertical: key,
        image,
        label: listing.enterprise
          ? collectionLabels["kuinbee-enterprise"]
          : label,
        enterprise: listing.enterprise,
        title,
        description: subtitle.join(" — ") || listing.summary,
        access: [
          sample
            ? `${physicalBytes(sample.sizeBytes)} sample`
            : listing.sample
              ? "Sample available"
              : null,
          listingAccess(listing),
        ]
          .filter(Boolean)
          .join(" · "),
      };
    })
  );
  return featured.filter((listing) => listing !== null);
}
