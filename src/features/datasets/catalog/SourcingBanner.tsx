"use client";

import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useState } from "react";
import s from "./catalog.module.css";

export function SourcingBanner() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setVisible(true), 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <aside
      className={s.sourcing}
      aria-label="Custom Data Sourcing"
      data-visible={visible}
      inert={!visible}
      aria-hidden={!visible}
    >
      <div>
        <div className={s.sourcingInner}>
          <p>
            <strong>Custom Data Sourcing</strong>{" "}
            <span>Can&apos;t find the right dataset? </span>
            Let our sourcing experts find it for you.
          </p>
          <Link prefetch={false} href="/data-request/submit-requirement">
            Submit Request <ArrowRight size={14} aria-hidden="true" />
          </Link>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setVisible(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
