"use client";

import { useRef, type ReactNode } from "react";
import { Eye } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import s from "./catalog.module.css";

export function ListingPreview({
  title,
  kind,
  children,
}: {
  title: string;
  kind: string;
  children: ReactNode;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const content = useRef<HTMLDivElement>(null);
  return (
    <Dialog>
      <DialogTrigger
        ref={trigger}
        className={s.quickView}
        aria-label={`Quick view of ${title}`}
      >
        <Eye size={16} aria-hidden="true" /> Quick view
      </DialogTrigger>
      <DialogContent
        ref={content}
        className={s.preview}
        overlayClassName={s.previewOverlay}
        data-kind={kind}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          content.current
            ?.querySelector<HTMLElement>("[data-slot=dialog-title]")
            ?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
