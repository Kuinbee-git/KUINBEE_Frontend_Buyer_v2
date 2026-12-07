"use client";

import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/core/providers/AuthProvider";
import {
  useWishlist,
  useAddToWishlist,
  useRemoveFromWishlist,
} from "@/hooks/api/useWishlist";

export function SaveListing({ id, title }: { id: string; title: string }) {
  const { isAuthenticated } = useAuth();
  const wishlist = useWishlist(isAuthenticated);
  const add = useAddToWishlist();
  const remove = useRemoveFromWishlist();
  const saved =
    wishlist.data?.items.some((item) => item.datasetId === id) ?? false;
  async function toggle() {
    if (!isAuthenticated) {
      toast.info("Sign in to save a dataset");
      return;
    }
    try {
      await (saved ? remove : add).mutateAsync(id);
    } catch {
      toast.error("Could not update your wishlist. Please try again.");
    }
  }
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${saved ? "Remove" : "Save"} ${title} ${saved ? "from" : "to"} wishlist`}
      title={saved ? "Remove from wishlist" : "Save to wishlist"}
      onClick={toggle}
      disabled={
        add.isPending ||
        remove.isPending ||
        (isAuthenticated && !wishlist.isSuccess)
      }
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <Bookmark
        aria-hidden="true"
        className="size-4"
        fill={saved ? "currentColor" : "none"}
      />
    </button>
  );
}
