import React from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: {
    box: "h-9 w-9 rounded-xl",
    title: "text-base",
    subtitle: "text-[10px]",
  },
  md: {
    box: "h-11 w-11 rounded-xl",
    title: "text-lg",
    subtitle: "text-[11px]",
  },
  lg: {
    box: "h-14 w-14 rounded-2xl",
    title: "text-2xl",
    subtitle: "text-xs",
  },
};

export function BrandLogo({
  variant = "light",
  size = "md",
  subtitle,
  showWordmark = true,
  className,
}: BrandLogoProps) {
  const s = SIZE_MAP[size];

  return (
    <div className={cn("inline-flex items-center gap-3", className)}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden bg-[#040B24] ring-1 ring-[#FF8C00]/45 shadow-[0_0_18px_rgba(255,122,0,0.22)]",
          s.box
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/logo-abd-ecom.jpg"
          alt="Logo ABD-ECOM"
          className="h-full w-full object-cover scale-110"
        />
      </div>

      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "font-black italic tracking-tight uppercase",
              s.title,
              variant === "dark" ? "text-white" : "text-[#050D26]"
            )}
          >
            ABD-
            <span className="bg-gradient-to-r from-[#FF7A00] via-[#FF9E1B] to-[#FFC857] bg-clip-text text-transparent">
              ECOM
            </span>
          </span>
          {subtitle && (
            <span
              className={cn(
                "mt-1 font-medium tracking-wide",
                s.subtitle,
                variant === "dark" ? "text-amber-300/90" : "text-slate-500"
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
