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
        <div className="relative isolate flex items-center justify-center gap-x-6 border-b border-[#2b61eb]/80 bg-[#2b61eb] px-6 py-2.5 shadow-sm sm:px-3.5 dark:border-white/10 dark:bg-white/[0.02] dark:shadow-[0_4px_24px_-8px_rgba(255,255,255,0.1)] dark:backdrop-blur-md">
          <div
            className="absolute inset-0 -z-10 bg-[radial-gradient(45rem_50rem_at_top,theme(colors.white/0.1),transparent)] dark:bg-[radial-gradient(45rem_50rem_at_top,theme(colors.white/0.05),transparent)]"
            aria-hidden="true"
          />
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <p className="text-sm leading-6 text-white/90">
              <strong className="font-semibold tracking-wide text-white">
                Custom Data Sourcing
              </strong>
              <span className="md:hidden">{" "}</span>
              <svg
                viewBox="0 0 2 2"
                className="mx-2 hidden h-0.5 w-0.5 fill-current text-white/50 md:inline"
                aria-hidden="true"
              >
                <circle cx="1" cy="1" r="1" />
              </svg>
              <span className="hidden md:inline">
                Can&apos;t find the right dataset?{" "}
              </span>
              Let our sourcing experts find it for you.
            </p>
            <Link
              prefetch={false}
              href="/data-request/submit-requirement"
              className="inline-flex flex-none items-center gap-1.5 rounded-md bg-white px-3.5 py-1 text-sm font-semibold text-[#2b61eb] shadow-sm transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:border dark:border-white/10 dark:bg-white/[0.04] dark:text-white/90 dark:backdrop-blur-md dark:hover:border-white/20 dark:hover:bg-white/[0.08]"
            >
              <span>Submit Request</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="absolute right-0 flex flex-1 justify-end pr-4 sm:pr-6">
            <button
              type="button"
              aria-label="Dismiss"
              onClick={() => setVisible(false)}
              className="-m-3 rounded-full p-3 transition-colors hover:bg-white/10 focus-visible:outline-offset-[-4px]"
            >
              <X className="h-5 w-5 text-white/80 hover:text-white" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
