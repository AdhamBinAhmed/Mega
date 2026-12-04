// app/components/kiln/PageHeader.tsx

import type { ReactNode } from "react";
import Link from "next/link";
import { FiChevronRight } from "react-icons/fi";
import { MachinedSeam } from "./MachinedSeam";

export interface PageHeaderBreadcrumbItem {
  label: string;
  href?: string;
}

export interface PageHeaderProps {
  kicker: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  breadcrumb?: PageHeaderBreadcrumbItem[];
  action?: ReactNode;
  className?: string;
}

export function PageHeader({
  kicker,
  title,
  description,
  breadcrumb,
  action,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={["flex flex-col gap-6 pt-4 sm:pt-8", className]
        .filter(Boolean)
        .join(" ")}
    >
      {breadcrumb && breadcrumb.length > 0 && (
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5 font-sans text-[13.5px] font-medium text-ink-dim">
            {breadcrumb.map((item, idx) => {
              const isLast = idx === breadcrumb.length - 1;
              return (
                <li
                  key={`${item.label}-${idx}`}
                  className="inline-flex items-center gap-1.5"
                >
                  {idx > 0 && (
                    <FiChevronRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-ink-mute rtl:rotate-180"
                    />
                  )}
                  {item.href && !isLast ? (
                    <Link
                      href={item.href}
                      className="kiln-link inline-flex min-h-[44px] items-center px-1 text-ink-dim hover:text-ink focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-2"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={isLast ? "page" : undefined}
                      className={[
                        "inline-flex min-h-[44px] items-center px-1",
                        isLast ? "font-semibold text-ink" : "text-ink-dim",
                      ].join(" ")}
                    >
                      {item.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 flex-1 space-y-4 text-start">
          <div className="inline-flex items-center gap-2.5 font-sans text-sm font-semibold text-ink-dim">
            <span
              aria-hidden="true"
              className="h-1.5 w-5 shrink-0 bg-volt-ink"
            />
            <span>{kicker}</span>
          </div>

          <h1 className="text-kiln-xl font-display font-bold text-ink text-start">
            {title}
          </h1>

          {description && (
            <p className="max-w-[62ch] font-sans text-base leading-relaxed text-ink-dim sm:text-[17px] text-start">
              {description}
            </p>
          )}
        </div>

        {action && (
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            {action}
          </div>
        )}
      </div>

      <MachinedSeam accentTick className="pt-2" />
    </header>
  );
}
