"use client";

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

type StatusType = "Active" | "Archived" | "New" | "Approval" | "Done" | "Current" | "Previous" | "Rejected";

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const getStatusStyles = (status: StatusType) => {
    switch (status) {
      case "Active":
      case "Done":
      case "Current":
        return "bg-success/15 text-success border-success/25";
      case "Approval":
        return "bg-warning/15 text-warning border-warning/25";
      case "New":
        return "bg-info/15 text-info border-info/25";
      case "Rejected":
        return "bg-destructive/15 text-destructive border-destructive/25";
      case "Archived":
      case "Previous":
        return "bg-muted/50 text-muted-foreground border-muted";
      default:
        return "bg-muted text-muted-foreground border-muted";
    }
  };

  const isPositive = status === "Active" || status === "Done" || status === "Current";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-black uppercase tracking-wider",
        getStatusStyles(status),
        className
      )}
    >
      <div className="relative mr-2 flex h-2 w-2 items-center justify-center">
        {isPositive && (
          <motion.span 
            animate={{ scale: [1, 1.8, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute h-full w-full rounded-full bg-success/50" 
          />
        )}
        <span className={cn(
          "h-1.5 w-1.5 rounded-full relative z-10",
          isPositive ? "bg-success" :
          status === "Approval" ? "bg-warning" :
          status === "New" ? "bg-info" :
          status === "Rejected" ? "bg-destructive" :
          "bg-muted-foreground"
        )} />
      </div>
      {status}
    </span>
  );
}

