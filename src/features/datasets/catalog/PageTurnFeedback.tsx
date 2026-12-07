"use client";

import { useLinkStatus } from "next/link";
import s from "./catalog.module.css";

export function PageTurnFeedback() {
  const { pending } = useLinkStatus();
  return pending ? <span className={s.pagePending} aria-hidden="true" /> : null;
}
