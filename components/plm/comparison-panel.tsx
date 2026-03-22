"use client";

import { cn } from "@/lib/utils";
import { ArrowRight, Plus, Minus, Equal } from "lucide-react";

interface ComparisonRowProps {
  label: string;
  oldValue: string | number;
  newValue: string | number;
  type?: "price" | "quantity" | "time" | "text";
}

export function ComparisonRow({ label, oldValue, newValue, type = "text" }: ComparisonRowProps) {
  const formatValue = (value: string | number, type: string) => {
    if (type === "price") return `$${Number(value).toFixed(2)}`;
    if (type === "time") return `${value} min`;
    return String(value);
  };

  const getChangeIndicator = () => {
    const oldNum = Number(oldValue);
    const newNum = Number(newValue);
    
    if (isNaN(oldNum) || isNaN(newNum)) {
      return oldValue === newValue ? "unchanged" : "changed";
    }
    
    if (newNum > oldNum) return "increased";
    if (newNum < oldNum) return "decreased";
    return "unchanged";
  };

  const change = getChangeIndicator();

  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
      <div className="flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
      </div>
      <div className="flex items-center gap-4">
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Current</p>
          <p className="text-sm font-medium text-muted-foreground">
            {formatValue(oldValue, type)}
          </p>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground" />
        <div className="text-left">
          <p className="text-xs text-muted-foreground">Proposed</p>
          <p
            className={cn(
              "text-sm font-medium",
              change === "increased" && "text-success",
              change === "decreased" && "text-destructive",
              change === "unchanged" && "text-muted-foreground"
            )}
          >
            {formatValue(newValue, type)}
          </p>
        </div>
        <div
          className={cn(
            "flex h-6 w-6 items-center justify-center rounded-full",
            change === "increased" && "bg-success/20 text-success",
            change === "decreased" && "bg-destructive/20 text-destructive",
            change === "unchanged" && "bg-muted text-muted-foreground"
          )}
        >
          {change === "increased" && <Plus className="h-3 w-3" />}
          {change === "decreased" && <Minus className="h-3 w-3" />}
          {change === "unchanged" && <Equal className="h-3 w-3" />}
        </div>
      </div>
    </div>
  );
}

interface ComparisonPanelProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

export function ComparisonPanel({ title, children, className }: ComparisonPanelProps) {
  return (
    <div className={cn("rounded-lg border border-border bg-card", className)}>
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      </div>
      <div className="space-y-3 p-4">{children}</div>
    </div>
  );
}
