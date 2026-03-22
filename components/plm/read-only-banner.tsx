"use client";

import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ReadOnlyBannerProps {
  message?: string;
  className?: string;
}

export function ReadOnlyBanner({
  message = "This record is archived and cannot be modified.",
  className,
}: ReadOnlyBannerProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-lg border border-warning/30 bg-warning/10 px-4 py-3",
        className
      )}
    >
      <AlertTriangle className="h-5 w-5 text-warning" />
      <p className="text-sm font-medium text-warning">{message}</p>
    </div>
  );
}
