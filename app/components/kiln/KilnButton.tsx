// app/components/kiln/KilnButton.tsx
"use client";

import type { HTMLAttributes, MouseEventHandler, ReactNode } from "react";
import Link from "next/link";

export type KilnButtonVariant =
  | "primary"
  | "outline"
  | "recess"
  | "ghost"
  | "link"
  | "danger";

export type KilnButtonSize = "sm" | "md" | "lg" | "icon";

export type KilnCursor = "inspect" | "launch" | "build" | "copy" | "drag";

export interface KilnButtonProps extends HTMLAttributes<HTMLElement> {
  variant?: KilnButtonVariant;
  size?: KilnButtonSize;
  loading?: boolean;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  name?: string;
  value?: string | number | readonly string[];
  form?: string;
  href?: string;
  target?: string;
  rel?: string;
  download?: string | boolean;
  cursor?: KilnCursor;
  className?: string;
  children?: ReactNode;
}

const SIZE_CLASSES: Record<KilnButtonSize, string> = {
  sm: "h-9 px-3.5 text-[13.5px] [&_svg]:size-[15px]",
  md: "h-11 px-5 text-[14.5px] [&_svg]:size-[17px]",
  lg: "h-[52px] px-7 text-[15.5px] [&_svg]:size-[18px]",
  icon: "h-11 w-11 sm:h-10 sm:w-10 text-[14.5px] [&_svg]:size-[18px]",
};

const LINK_SIZE_CLASSES: Record<KilnButtonSize, string> = {
  sm: "min-h-[36px] px-0.5 py-1 text-[13.5px] [&_svg]:size-[15px]",
  md: "min-h-[40px] px-0.5 py-1 text-[14.5px] [&_svg]:size-[17px]",
  lg: "min-h-[44px] px-0.5 py-1 text-[15.5px] [&_svg]:size-[18px]",
  icon: "min-h-[40px] min-w-[40px] p-1 text-[14.5px] [&_svg]:size-[18px]",
};

// Evenodd ring matching .chamfer-sm (8px 45-degree cuts) at 1.5px stroke width
// so the outline interior remains completely transparent on any substrate.
const OUTLINE_CHAMFER_CLIP =
  "polygon(evenodd, 0 100%, 0 8px, 8px 0, 100% 0, 100% calc(100% - 8px), calc(100% - 8px) 100%, 0 100%, 1.5px calc(100% - 1.5px), calc(100% - 8.62px) calc(100% - 1.5px), calc(100% - 1.5px) calc(100% - 8.62px), calc(100% - 1.5px) 1.5px, 8.62px 1.5px, 1.5px 8.62px, 1.5px calc(100% - 1.5px))";

export function KilnButton({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  type = "button",
  name,
  value,
  form,
  href,
  target,
  rel,
  download,
  cursor,
  className,
  children,
  onClick,
  tabIndex,
  ...rest
}: KilnButtonProps) {
  const isDisabled = Boolean(disabled || loading);
  const isLinkVariant = variant === "link";
  const hasSweep = variant === "primary" || variant === "outline";

  const sizeClass = isLinkVariant
    ? LINK_SIZE_CLASSES[size]
    : SIZE_CLASSES[size];

  const textToneClass = (() => {
    switch (variant) {
      case "primary":
        return !isDisabled
          ? "text-on-volt [@media(hover:hover)]:group-hover:text-canvas"
          : "text-on-volt";
      case "outline":
        return !isDisabled
          ? "text-ink [@media(hover:hover)]:group-hover:text-canvas"
          : "text-ink";
      case "recess":
        return "text-ink";
      case "ghost":
        return !isDisabled
          ? "text-ink-dim [@media(hover:hover)]:group-hover:text-ink"
          : "text-ink-dim";
      case "link":
        return "text-ink";
      case "danger":
        return "text-canvas";
    }
  })();

  const sharedClasses = [
    "group relative inline-flex shrink-0 items-center justify-center gap-2 font-sans font-semibold leading-none whitespace-nowrap select-none",
    "focus-visible:outline-2 focus-visible:outline-volt-ink focus-visible:outline-offset-[3px]",
    "transition-[transform,color,opacity] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
    !isDisabled &&
      "cursor-pointer active:translate-y-px active:scale-[0.985] motion-reduce:active:transform-none",
    disabled && "opacity-45 cursor-not-allowed",
    !disabled && loading && "cursor-progress",
    sizeClass,
    textToneClass,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const surfaceChrome = !isLinkVariant ? (
    <span
      aria-hidden="true"
      className={[
        "pointer-events-none absolute inset-0 overflow-hidden chamfer-sm transition-[background-color,opacity] duration-200 motion-reduce:transition-none",
        variant === "primary" && "bg-volt",
        variant === "outline" && "bg-transparent",
        variant === "recess" &&
          (!isDisabled
            ? "bg-recess [@media(hover:hover)]:group-hover:bg-plate"
            : "bg-recess"),
        variant === "ghost" &&
          (!isDisabled
            ? "bg-transparent [@media(hover:hover)]:group-hover:bg-recess"
            : "bg-transparent"),
        variant === "danger" &&
          (!isDisabled
            ? "bg-status-err [@media(hover:hover)]:group-hover:opacity-90"
            : "bg-status-err"),
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {hasSweep && (
        <span
          className={[
            "absolute inset-0 bg-ink origin-bottom scale-y-0 transition-transform duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
            !isDisabled && "[@media(hover:hover)]:group-hover:scale-y-100",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      )}
      {variant === "outline" && (
        <span
          style={{ clipPath: OUTLINE_CHAMFER_CLIP }}
          className={[
            "absolute inset-0 bg-seam-strong transition-colors duration-200 motion-reduce:transition-none",
            !isDisabled && "[@media(hover:hover)]:group-hover:bg-ink",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      )}
      {variant === "recess" && (
        <span
          className={[
            "absolute inset-x-0 top-0 h-[1.5px] bg-volt opacity-0 transition-opacity duration-200 motion-reduce:transition-none",
            !isDisabled && "[@media(hover:hover)]:group-hover:opacity-100",
          ]
            .filter(Boolean)
            .join(" ")}
        />
      )}
    </span>
  ) : (
    <span
      aria-hidden="true"
      className={[
        "pointer-events-none absolute inset-x-0 bottom-1 h-[1.5px] bg-volt-ink ltr:origin-left rtl:origin-right scale-x-0 transition-transform duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
        !isDisabled && "[@media(hover:hover)]:group-hover:scale-x-100",
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );

  const innerContent = (
    <>
      {surfaceChrome}
      <span
        className={[
          "relative z-10 inline-flex items-center justify-center gap-2",
          loading ? "opacity-0" : "opacity-100",
        ].join(" ")}
      >
        {children}
      </span>
      {loading && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center gap-1"
        >
          {[0, 1, 2].map((bar) => (
            <span
              key={bar}
              className="h-3.5 w-1 bg-current animate-pulse motion-reduce:animate-none"
              style={{ animationDelay: `${bar * 140}ms` }}
            />
          ))}
        </span>
      )}
    </>
  );

  if (href !== undefined) {
    const isInternal = href.startsWith("/") && !href.startsWith("//");
    const safeRel =
      target === "_blank" && !rel ? "noopener noreferrer" : rel;

    const handleAnchorClick: MouseEventHandler<HTMLAnchorElement> = (e) => {
      if (isDisabled) {
        e.preventDefault();
        return;
      }
      onClick?.(e);
    };

    if (isInternal) {
      return (
        <Link
          href={href}
          target={target}
          rel={safeRel}
          aria-disabled={isDisabled || undefined}
          aria-busy={loading || undefined}
          tabIndex={isDisabled ? -1 : tabIndex}
          data-cursor={cursor}
          className={sharedClasses}
          onClick={handleAnchorClick}
          {...rest}
        >
          {innerContent}
        </Link>
      );
    }

    return (
      <a
        href={href}
        target={target}
        rel={safeRel}
        download={download}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        tabIndex={isDisabled ? -1 : tabIndex}
        data-cursor={cursor}
        className={sharedClasses}
        onClick={handleAnchorClick}
        {...rest}
      >
        {innerContent}
      </a>
    );
  }

  return (
    <button
      type={type}
      disabled={isDisabled}
      name={name}
      value={value}
      form={form}
      aria-busy={loading || undefined}
      tabIndex={tabIndex}
      data-cursor={cursor}
      className={sharedClasses}
      onClick={onClick}
      {...rest}
    >
      {innerContent}
    </button>
  );
}
