"use client";

import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";
import { Check, X, ChevronRight } from "lucide-react";

interface StageProgressProps {
  currentStage: "New" | "Approval" | "Done" | "Rejected";
  className?: string;
  showFullLifecycle?: boolean;
}

export function StageProgress({ currentStage, className, showFullLifecycle = false }: StageProgressProps) {
  const isRejected = currentStage === "Rejected";

  if (showFullLifecycle) {
    return <FullLifecycleView className={className} />;
  }

  // --- Linear View (ECO detail pages) ---
  const stages = ["New", "Approval", "Done"];
  const currentIndex = isRejected ? 1 : stages.indexOf(currentStage);

  return (
    <div className={cn("flex items-center w-full max-w-2xl px-4", className)}>
      {stages.map((stage, index) => {
        const isCompleted = index < currentIndex && !isRejected;
        const isCurrent = index === currentIndex || (isRejected && index === 1);
        const isPast = index <= currentIndex;

        return (
          <div key={stage} className="flex-1 flex items-center group relative">
            {index > 0 && (
              <div className="flex-1 h-1 bg-border/30 rounded-full mx-2 relative overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: isPast ? "100%" : 0 }}
                  transition={{ duration: 0.8, ease: "easeInOut", delay: index * 0.2 }}
                  className={cn(
                    "h-full rounded-full",
                    isCompleted ? "bg-success" : isRejected && index === 1 ? "bg-destructive" : "bg-primary"
                  )}
                />
              </div>
            )}

            <div className="flex flex-col items-center gap-2 relative z-10">
              <motion.div
                initial={false}
                animate={{
                  scale: isCurrent ? 1.2 : 1,
                  backgroundColor: isCompleted ? "var(--success)" : isCurrent ? (isRejected ? "var(--destructive)" : "var(--primary)") : "transparent",
                  borderColor: isCompleted ? "var(--success)" : isCurrent ? (isRejected ? "var(--destructive)" : "var(--primary)") : "var(--border)",
                  boxShadow: isCurrent ? `0 0 20px -2px ${isRejected ? "var(--destructive)" : "var(--primary)"}40` : "none",
                }}
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-500",
                  isCompleted ? "text-success-foreground" : isCurrent ? "text-primary-foreground" : "text-muted-foreground"
                )}
              >
                <AnimatePresence mode="wait">
                  {isCompleted ? (
                    <motion.div key="check" initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
                      <Check className="h-5 w-5 stroke-[3]" />
                    </motion.div>
                  ) : isRejected && isCurrent && index === 1 ? (
                    <motion.div key="rejected" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <X className="h-5 w-5 stroke-[3] text-white" />
                    </motion.div>
                  ) : (
                    <motion.span key="number" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      {index + 1}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>

              <motion.span
                animate={{ opacity: isPast ? 1 : 0.5, y: isCurrent ? 0 : 2 }}
                className={cn(
                  "text-[10px] font-black uppercase tracking-widest whitespace-nowrap",
                  isCurrent ? (isRejected ? "text-destructive" : "text-primary") : "text-muted-foreground"
                )}
              >
                {stage === "Approval" && isRejected ? "Rejected" : stage}
              </motion.span>
            </div>
          </div>
        );
      })}
    </div>
  );
}


// --- Full Lifecycle (Dashboard) ---

function FullLifecycleView({ className }: { className?: string }) {
  const stages = [
    { key: "new", label: "New", sub: "Engineer drafts ECO", color: "blue" },
    { key: "approval", label: "Approval", sub: "Manager reviews changes", color: "amber" },
  ];
  const outcomes = [
    { key: "done", label: "Approved", sub: "Changes applied to product", color: "emerald", icon: Check },
    { key: "rejected", label: "Rejected", sub: "Returned with comments", color: "red", icon: X },
  ];

  const colors: Record<string, { ring: string; bg: string; text: string; glow: string; line: string }> = {
    blue:    { ring: "ring-slate-400/30",    bg: "bg-slate-500/10",    text: "text-slate-300",    glow: "",  line: "from-slate-500/30" },
    amber:   { ring: "ring-zinc-400/30",     bg: "bg-zinc-500/10",     text: "text-zinc-300",     glow: "",  line: "from-zinc-500/30" },
    emerald: { ring: "ring-green-600/30",    bg: "bg-green-600/10",    text: "text-green-500",    glow: "",  line: "to-green-600/30" },
    red:     { ring: "ring-red-600/30",      bg: "bg-red-600/10",      text: "text-red-500",      glow: "",  line: "to-red-600/30" },
  };

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-center gap-0">
        {/* Linear stages: New → Approval */}
        {stages.map((stage, i) => (
          <div key={stage.key} className="flex items-center">
            {/* Connector before this node */}
            {i > 0 && (
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.6, delay: 0.2 + i * 0.25 }}
                className={cn("h-[2px] w-16 md:w-24 origin-left bg-gradient-to-r", colors[stages[i-1].color].line, colors[stage.color].line.replace("from-", "to-"))}
              />
            )}

            {/* Node */}
            <motion.div
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: i * 0.25, type: "spring", stiffness: 300 }}
              className="flex flex-col items-center"
            >
              <div className={cn(
                "h-12 w-12 rounded-full flex items-center justify-center ring-2 transition-all",
                colors[stage.color].ring, colors[stage.color].bg, colors[stage.color].glow
              )}>
                <span className={cn("text-sm font-black", colors[stage.color].text)}>{i + 1}</span>
              </div>
              <span className={cn("mt-2 text-[10px] font-black uppercase tracking-[0.15em]", colors[stage.color].text)}>
                {stage.label}
              </span>
              <span className="text-[8px] text-muted-foreground/40 mt-0.5 max-w-[90px] text-center leading-tight">
                {stage.sub}
              </span>
            </motion.div>
          </div>
        ))}

        {/* Branch connector: two parallel lines from Approval */}
        <div className="flex flex-col gap-5 mx-1">
          {outcomes.map((outcome, i) => (
            <motion.div
              key={outcome.key}
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.7 + i * 0.15 }}
              className={cn(
                "h-[2px] w-12 md:w-20 origin-left",
                outcome.key === "rejected" ? "opacity-50" : "bg-gradient-to-r from-zinc-500/30 to-zinc-400/30"
              )}
              style={outcome.key === "rejected" ? { backgroundImage: "repeating-linear-gradient(90deg, transparent, transparent 4px, rgba(161,161,170,0.3) 4px, rgba(161,161,170,0.3) 10px)" } : {}}
            />
          ))}
        </div>

        {/* Outcome nodes: Done and Rejected stacked */}
        <div className="flex flex-col gap-1">
          {outcomes.map((outcome, i) => {
            const Icon = outcome.icon;
            return (
              <motion.div
                key={outcome.key}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.9 + i * 0.2 }}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-xl border transition-all",
                  outcome.key === "done"
                    ? "border-green-600/20 bg-green-600/5"
                    : "border-red-600/20 bg-red-600/5 border-dashed"
                )}
              >
                <div className={cn(
                  "h-8 w-8 rounded-full flex items-center justify-center ring-1 shrink-0",
                  colors[outcome.color].ring, colors[outcome.color].bg
                )}>
                  <Icon className={cn("h-3.5 w-3.5 stroke-[3]", colors[outcome.color].text)} />
                </div>
                <div className="flex flex-col">
                  <span className={cn("text-[10px] font-black uppercase tracking-wider leading-none", colors[outcome.color].text)}>
                    {outcome.label}
                  </span>
                  <span className="text-[8px] text-muted-foreground/40 mt-0.5 leading-tight">
                    {outcome.sub}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4 }}
        className="mt-5 flex items-center justify-center gap-6"
      >
        <div className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.15em] text-muted-foreground/40">
          <div className="h-[2px] w-4 bg-zinc-500/30 rounded-full" />
          Approval flow
        </div>
        <div className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.15em] text-muted-foreground/40">
          <div className="h-[2px] w-4 rounded-full" style={{ backgroundImage: "repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(161,161,170,0.3) 2px, rgba(161,161,170,0.3) 5px)" }} />
          Rejection flow
        </div>
      </motion.div>
    </div>
  );
}
