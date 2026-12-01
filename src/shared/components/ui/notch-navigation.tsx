"use client";

import * as React from "react";
import Image from "next/image";
import { useBrowserSearch } from "@/shared/hooks/use-browser-search";
import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { Link } from "@/components/router/Link";
import { SupplierEntryLink } from "@/app/supplier-resources/components/supplier-entry-link";
import { useModal, useAuth } from "@/core/providers";
import { useNavigationConfig } from "@/hooks/useNavigationConfig";
import { resources } from "@/config/navigation.config";
import { toast } from "sonner";

import { ArrowLeft, X, Heart, Search } from "lucide-react";
import { Button } from "./button";
import { ThemeToggle } from "./theme-toggle";
import { cn } from "@/shared/utils/cn";
import type { StagedDataset } from "./purchase-staging-panel";
import styles from "./notch-navigation.module.css";

const NotchNotificationBell = dynamic(
  () =>
    import("./notch-notification-bell").then(
      (module) => module.NotchNotificationBell
    ),
  { ssr: false }
);

const NavDropdown = dynamic(
  () => import("./nav-dropdown").then((module) => module.NavDropdown),
  { ssr: false }
);

const MobileNav = dynamic(
  () => import("./mobile-nav").then((module) => module.MobileNav),
  { ssr: false }
);

const NotchUserMenu = dynamic(
  () => import("./notch-user-menu").then((module) => module.NotchUserMenu),
  { ssr: false }
);

const NotchStagingPopover = dynamic(
  () =>
    import("./notch-staging-popover").then(
      (module) => module.NotchStagingPopover
    ),
  { ssr: false }
);

interface NavLinkProps {
  href: string;
  current?: "page" | "location";
  children: React.ReactNode;
  className?: string;
}

function NavLink({ href, current, children, className }: NavLinkProps) {
  return (
    <Link
      href={href}
      aria-current={current}
      className={cn(
        "relative text-sm font-medium transition-colors duration-200",
        "hover:text-foreground dark:hover:text-white",
        current
          ? "text-foreground dark:text-white"
          : "text-muted-foreground dark:text-white/70",
        className
      )}
    >
      {children}
    </Link>
  );
}

interface NotchNavigationProps {
  lite?: boolean;
}

function NotchNavigationInner({ lite = false }: NotchNavigationProps) {
  const [scrolled, setScrolled] = React.useState(false);
  const [marketplaceSearchPassed, setMarketplaceSearchPassed] =
    React.useState(false);
  const router = useRouter();
  const { openModal } = useModal();
  const { user, logout } = useAuth();
  const navConfig = useNavigationConfig();
  const pathname = usePathname();
  const activeHref = navConfig.directLinks?.reduce((best, { href }) => {
    const matches = pathname === href || pathname.startsWith(`${href}/`);
    return matches && href.length > best.length ? href : best;
  }, "");
  const isIndustryOpening = [
    "/industries/egocentric",
    "/industries/healthcare",
    "/industries/voice",
  ].includes(pathname);
  const isSupplierResources = pathname === "/supplier-resources";
  const isMarketplaceListing =
    pathname === "/datasets" || pathname === "/data-request/services";
  const shouldShowNavSearch =
    pathname !== "/" && (!isMarketplaceListing || marketplaceSearchPassed);
  const searchTarget =
    pathname === "/data-request/services"
      ? "/data-request/services"
      : "/datasets";
  const searchPlaceholder =
    pathname === "/data-request/services"
      ? "Search services..."
      : navConfig.searchPlaceholder || "Search datasets and services...";

  // Search bar state
  const [navSearchQuery, setNavSearchQuery] = React.useState("");

  const browserSearch = useBrowserSearch();
  const urlQuery = new URLSearchParams(browserSearch).get("q") || "";
  const [searchContext, setSearchContext] = React.useState({ pathname, urlQuery });
  if (searchContext.pathname !== pathname || searchContext.urlQuery !== urlQuery) {
    setSearchContext({ pathname, urlQuery });
    setNavSearchQuery(urlQuery);
  }
  const [searchPage, setSearchPage] = React.useState(pathname);
  if (searchPage !== pathname) {
    setSearchPage(pathname);
    setMarketplaceSearchPassed(false);
  }

  // Handle scroll state
  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20); // Reduced threshold for earlier transition
    };

    // Check initial scroll position
    handleScroll();

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [lite]);

  // On marketplace listings, reveal the compact search only after the
  // full-size page search has passed beneath the sticky navigation.
  React.useEffect(() => {
    if (!isMarketplaceListing) return;

    let frameId = 0;
    const pageSearch = document.querySelector<HTMLElement>(
      "[data-marketplace-page-search]"
    );

    const updateSearchPosition = () => {
      frameId = 0;
      if (!pageSearch) return;
      setMarketplaceSearchPassed(
        pageSearch.getBoundingClientRect().bottom <= 72
      );
    };

    const scheduleUpdate = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(updateSearchPosition);
    };

    updateSearchPosition();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
    };
  }, [isMarketplaceListing, pathname]);

  // Calculate actual width based on scroll state
  const actualMaxWidth = scrolled ? 1152 : 1400; // 1152px = max-w-6xl, 1400px default

  // Get staged dataset from global state (if exists)
  const [stagedDataset, setStagedDataset] =
    React.useState<StagedDataset | null>(null);

  // Listen for staged dataset updates
  React.useEffect(() => {
    const handleStagedDatasetUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<StagedDataset>;
      setStagedDataset(customEvent.detail);
    };

    window.addEventListener(
      "stagedDatasetUpdate",
      handleStagedDatasetUpdate as EventListener
    );
    return () =>
      window.removeEventListener(
        "stagedDatasetUpdate",
        handleStagedDatasetUpdate as EventListener
      );
  }, []);

  const handleProceedToCheckout = () => {
    // Dispatch checkout event
    window.dispatchEvent(
      new CustomEvent("proceedToCheckout", { detail: stagedDataset })
    );
  };

  const handleRemoveFromStaging = () => {
    setStagedDataset(null);
    window.dispatchEvent(new CustomEvent("removeFromStaging"));
  };

  return (
    <header
      className={cn(
        "absolute top-0 left-0 right-0 z-50",
        isIndustryOpening && styles.industryInk,
        isSupplierResources && styles.supplierHeader
      )}
      data-egocentric-navigation={
        pathname === "/industries/egocentric" ? "true" : undefined
      }
      data-industry-navigation={
        isIndustryOpening ? pathname.split("/").at(-1) : undefined
      }
    >
      <div className="flex justify-center px-6">
        {/* Notch container */}
        <div
          className="relative w-full transition-all duration-500 ease-out"
          style={{ maxWidth: `${actualMaxWidth}px` }}
        >
          {/* Main notch */}
          <div
            className={cn(
              "relative overflow-hidden rounded-b-[2.5rem]",
              "border-x border-b duration-500 ease-out",
              isSupplierResources
                ? "pointer-events-auto transition-[backdrop-filter,box-shadow]"
                : "transition-all",
              scrolled
                ? cn(
                    "border-border/20 dark:border-white/5 backdrop-blur-3xl shadow-2xl shadow-black/5 dark:shadow-black/10",
                    isSupplierResources
                      ? "bg-popover/95"
                      : "bg-background/95 dark:bg-[#1a2240]/90"
                  )
                : "border-transparent bg-transparent backdrop-blur-none shadow-none"
            )}
          >
            {/* Top highlight - only visible when scrolled */}
            <div
              className={cn(
                "absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/10 dark:via-white/[0.05] to-transparent transition-opacity duration-500",
                scrolled ? "opacity-100" : "opacity-0"
              )}
            />

            {/* Content */}
            <div
              className={cn(
                "flex items-center justify-between transition-all duration-500",
                scrolled ? "h-14 px-5" : "h-16 px-6"
              )}
            >
              {/* Left: Logo */}
              <div className="shrink-0 xl:w-32">
                <Link
                  href="/"
                  className="group flex items-center gap-2 transition-opacity hover:opacity-80"
                  onClick={(e) => {
                    if (pathname === "/") {
                      e.preventDefault();
                      document
                        .getElementById("hero")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                >
                  {/* Show favicon black logo in light mode, dark logo in dark mode */}
                  <Image
                    src="/favicon-black.png"
                    alt="Kuinbee marketplace favicon light theme | Kuinbee"
                    width={32}
                    height={32}
                    priority
                    fetchPriority="high"
                    sizes="32px"
                    className={cn(
                      "transition-all duration-500 block dark:hidden",
                      scrolled ? "h-3 w-6" : "h-4 w-8"
                    )}
                  />
                  <Image
                    src="/favicon.svg"
                    alt="Kuinbee marketplace favicon dark theme | Kuinbee"
                    width={32}
                    height={32}
                    priority
                    fetchPriority="high"
                    sizes="32px"
                    className={cn(
                      "transition-all duration-500 hidden dark:block dark:brightness-200",
                      scrolled ? "h-6 w-6" : "h-8 w-8"
                    )}
                  />
                  <span
                    className={cn(
                      "font-semibold leading-none tracking-tight text-foreground dark:text-white transition-all duration-500 hidden lg:inline",
                      scrolled ? "text-xs" : "text-sm"
                    )}
                  >
                    Kuinbee
                  </span>
                </Link>
              </div>

              {/* Center: Navigation (Flex-1, Centered) */}
              <nav
                className={cn(
                  "hidden items-center md:flex flex-1 justify-center transition-all duration-500",
                  scrolled ? "gap-3 xl:gap-4" : "gap-3 xl:gap-6"
                )}
              >
                {/* Back Button (if configured) */}
                {navConfig.showBack &&
                  (navConfig.useBack ? (
                    <button
                      onClick={() => router.back()}
                      className="flex items-center gap-2 text-sm font-medium text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white transition-colors"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span className="hidden lg:inline">
                        {navConfig.backLabel || "Back"}
                      </span>
                    </button>
                  ) : (
                    <Link
                      href={navConfig.backUrl || "/"}
                      className="flex items-center gap-2 text-sm font-medium text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white transition-colors"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span className="hidden lg:inline">
                        {navConfig.backLabel || "Back"}
                      </span>
                    </Link>
                  ))}

                {/* Page Title (if configured) */}
                {navConfig.pageTitle && (
                  <span className="text-sm font-semibold text-foreground dark:text-white">
                    {navConfig.pageTitle}
                  </span>
                )}

                {/* Direct Links */}
                {navConfig.directLinks?.map((link) => (
                  <NavLink
                    key={link.href}
                    href={link.href}
                    current={link.href === pathname ? "page" : link.href === activeHref ? "location" : undefined}
                    className={link.prominent ? "font-semibold" : ""}
                  >
                    {link.label}
                  </NavLink>
                ))}

                {/* Dropdowns */}
                {navConfig.dropdowns?.includes("resources") && (
                  <NavDropdown label="Resources" items={resources} />
                )}

                {/* Global search — delayed on marketplace listings until scroll */}
                {pathname !== "/" && (
                  <div
                    className={cn(
                      "relative hidden shrink-0 overflow-visible",
                      isIndustryOpening ? "xl:block" : "lg:block",
                      "origin-right transition-[width,opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                      shouldShowNavSearch
                        ? "w-36 translate-x-0 scale-100 opacity-100 xl:w-56"
                        : "pointer-events-none w-0 translate-x-2 scale-[0.98] opacity-0"
                    )}
                    aria-hidden={!shouldShowNavSearch}
                  >
                    <form
                      className="relative w-full"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (navSearchQuery.length > 200) {
                          toast.error(
                            "Search query cannot exceed 200 characters."
                          );
                          return;
                        }
                        const params = new URLSearchParams();
                        if (navSearchQuery) params.set("q", navSearchQuery);
                        router.push(
                          `${searchTarget}${params.toString() ? `?${params.toString()}` : ""}`
                        );
                      }}
                    >
                      <Search
                        className={cn(
                          "absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground",
                          !isSupplierResources && "dark:text-white/40"
                        )}
                      />
                      <input
                        type="text"
                        placeholder={searchPlaceholder}
                        value={navSearchQuery}
                        tabIndex={shouldShowNavSearch ? 0 : -1}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val.length > 200) {
                            toast.error(
                              "Search query cannot exceed 200 characters."
                            );
                            return;
                          }
                          setNavSearchQuery(val);
                          // Keep marketplace listing search in sync with the page.
                          if (isMarketplaceListing) {
                            const params = new URLSearchParams(
                              window.location.search
                            );
                            if (e.target.value) {
                              params.set("q", e.target.value);
                            } else {
                              params.delete("q");
                            }
                            const query = params.toString();
                            router.replace(
                              `${searchTarget}${query ? `?${query}` : ""}`,
                              { scroll: false }
                            );
                          }
                        }}
                        className={cn(
                          "h-9 w-full rounded-lg border border-primary/25 bg-white/90 pl-9 pr-8 text-sm text-foreground shadow-sm shadow-primary/[0.04] placeholder:text-muted-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-white/10 dark:bg-white/5 dark:text-white dark:shadow-none dark:focus:border-white/25 dark:focus:ring-white/20",
                          !isSupplierResources &&
                            "dark:placeholder:text-white/40"
                        )}
                      />
                      {navSearchQuery && (
                        <button
                          type="button"
                          onClick={() => {
                            setNavSearchQuery("");
                            if (isMarketplaceListing) {
                              const params = new URLSearchParams(
                                window.location.search
                              );
                              params.delete("q");
                              const query = params.toString();
                              router.replace(
                                `${searchTarget}${query ? `?${query}` : ""}`,
                                { scroll: false }
                              );
                            }
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-muted-foreground/60 hover:text-foreground dark:text-white/50 dark:hover:text-white transition-colors"
                          aria-label="Clear search"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </form>
                  </div>
                )}
              </nav>

              {/* Right Side Actions */}
              <div className="flex shrink-0 items-center justify-end gap-2">
                <ThemeToggle />

                {/* Notifications Bell (code-split and disabled for lite nav) */}
                <NotchNotificationBell enabled={!!user && !lite} />

                {/* Wishlist Action */}
                {navConfig.actions?.includes("wishlist") && (
                  <Link href="/wishlist">
                    <button
                      className="relative p-2 text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white transition-colors focus:outline-none"
                      aria-label="Wishlist"
                    >
                      <Heart className="h-4 w-4" />
                    </button>
                  </Link>
                )}

                {/* Purchase Staging Utility (Conditional) */}
                {stagedDataset && (
                  <NotchStagingPopover
                    stagedDataset={stagedDataset}
                    onProceedToCheckout={handleProceedToCheckout}
                    onRemove={handleRemoveFromStaging}
                  />
                )}

                {/* Desktop Auth */}
                {user ? (
                  <NotchUserMenu onLogout={logout} />
                ) : (
                  <div className="hidden items-center gap-2 md:flex">
                    {navConfig.isSupplierPage ? (
                      <Button size="sm" asChild>
                        <SupplierEntryLink>Apply</SupplierEntryLink>
                      </Button>
                    ) : (
                      <>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground dark:text-white/70 hover:text-foreground dark:hover:text-white"
                          onClick={() => openModal("login")}
                        >
                          Sign In
                        </Button>
                        <Button
                          size="sm"
                          className={cn(
                            "relative bg-gradient-to-b from-black/5 to-transparent dark:!bg-none dark:bg-white/[0.04] backdrop-blur-md border border-black/10 dark:border-white/10 text-[#1a2240] dark:text-white/90 shadow-sm hover:shadow-md hover:bg-gradient-to-r hover:from-[#1a2240] hover:to-[#2d3a5f] hover:text-white dark:hover:!bg-none dark:hover:bg-white/[0.08] hover:border-[#1a2240]/30 dark:hover:border-white/20 transition-all duration-300",
                            styles.inkSignup
                          )}
                          onClick={() => openModal("signup")}
                        >
                          Sign Up
                        </Button>
                      </>
                    )}
                  </div>
                )}

                {/* Mobile Menu */}
                <MobileNav />
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export function NotchNavigation({ lite = false }: NotchNavigationProps) {
  return <NotchNavigationInner lite={lite} />;
}
