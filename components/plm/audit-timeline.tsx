"use client";

import { AuditLogEntry } from "@/lib/plm-data";
import { cn } from "@/lib/utils";
import { Clock, FileText, Package, Layers, CheckCircle, Archive, PlusCircle, Info, Maximize2 } from "lucide-react";
import { useState } from "react";
import { ChangeDetailsModal } from "./change-details-modal";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface AuditTimelineProps {
  entries: AuditLogEntry[];
  className?: string;
}

export function AuditTimeline({ entries, className }: AuditTimelineProps) {
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);
  const getActionIcon = (action: string) => {
    if (action.includes("Created")) return PlusCircle;
    if (action.includes("Approved")) return CheckCircle;
    if (action.includes("Archived")) return Archive;
    if (action.includes("ECO")) return FileText;
    if (action.includes("BoM")) return Layers;
    if (action.includes("Product")) return Package;
    return Clock;
  };

  const getActionColor = (action: string) => {
    if (action.includes("Created")) return "text-info";
    if (action.includes("Approved") || action.includes("Applied")) return "text-success";
    if (action.includes("Archived") || action.includes("Rejected")) return "text-muted-foreground";
    if (action.includes("Submitted")) return "text-warning";
    return "text-muted-foreground";
  };

  return (
    <div className={cn("space-y-4", className)}>
      {entries.map((entry, index) => {
        const Icon = getActionIcon(entry.action);
        const colorClass = getActionColor(entry.action);
        
        return (
          <div 
            key={entry.id} 
            className={cn(
              "flex gap-4 p-4 rounded-xl transition-all duration-300 group border border-transparent",
              "hover:bg-accent/40 hover:border-border cursor-pointer relative overflow-hidden"
            )}
            onClick={() => setSelectedEntry(entry)}
          >
            <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
               <Maximize2 className="h-3 w-3 text-muted-foreground" />
            </div>

            <div className="relative flex flex-col items-center">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full bg-muted transition-all duration-300 shadow-sm",
                      "group-hover:scale-110 group-hover:bg-primary/20 hover:ring-2 hover:ring-primary/40",
                      colorClass
                    )}>
                      <Icon className="h-5 w-5" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="bg-popover text-popover-foreground border-border shadow-xl">
                    <p className="text-xs font-bold">Show Details</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              {index < entries.length - 1 && (
                <div className="absolute top-10 h-[calc(100%+24px)] w-[2px] bg-border/40 group-hover:bg-primary/30 transition-colors" />
              )}
            </div>
            
            <div className="flex-1 pb-4 pt-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors tracking-tight">{entry.action}</p>
                  <div className={cn(
                    "h-1.5 w-1.5 rounded-full transition-all duration-300",
                    entry.data ? "bg-info animate-pulse" : "bg-muted-foreground/30"
                  )} />
                </div>
                <time className="text-[10px] font-mono text-muted-foreground bg-secondary/50 px-2 py-1 rounded border border-border/50">
                  {entry.timestamp}
                </time>
              </div>
              <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed group-hover:text-foreground/80 transition-colors">{entry.details}</p>
              <div className="mt-4 flex items-center gap-2">
                <div className="flex -space-x-2">
                   <div className="h-5 w-5 rounded-full border-2 border-background bg-success/20 flex items-center justify-center text-[8px] font-bold text-success">
                     {entry.user?.[0] || 'S'}
                   </div>
                </div>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-black opacity-60 group-hover:opacity-100 transition-opacity">
                  by {entry.user}
                </p>
              </div>
            </div>
          </div>
        );
      })}

      <ChangeDetailsModal 
        isOpen={!!selectedEntry}
        onClose={() => setSelectedEntry(null)}
        title={selectedEntry?.action || "Action Details"}
        data={selectedEntry?.data}
        bomId={selectedEntry?.bomId}
      />
    </div>
  );
}
