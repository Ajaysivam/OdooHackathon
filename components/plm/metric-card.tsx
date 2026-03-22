"use client";

import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { 
  Area, 
  AreaChart, 
  ResponsiveContainer 
} from "recharts";

interface MetricCardProps {
  label: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  chartData?: any[];
  chartColor?: string;
  className?: string;
  delay?: number;
}

export function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  trend,
  chartData,
  chartColor = "var(--primary)",
  className,
  delay = 0,
}: MetricCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ scale: 1.02 }}
      className={cn(
        "premium-shadow group relative overflow-hidden rounded-[24px] border border-white/5 bg-white/3 p-6 backdrop-blur-md transition-all duration-500 hover:border-primary/20 hover:bg-white/5",
        className
      )}
    >
      <div className="absolute -right-4 -top-4 opacity-[0.03] transition-opacity duration-1000 group-hover:opacity-[0.08]">
        <Icon size={120} />
      </div>

      <div className="relative z-10 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60 transition-colors group-hover:text-primary/70">
              {label}
            </span>
            <div className="flex items-baseline gap-2">
              <h3 className="text-3xl font-black tracking-tighter text-foreground">
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 1, delay: delay + 0.2 }}
                >
                  {value}
                </motion.span>
              </h3>
              {trend && (
                <span className={cn(
                  "text-xs font-bold",
                  trend.isPositive ? "text-success" : "text-destructive"
                )}>
                  {trend.isPositive ? "+" : ""}{trend.value}%
                </span>
              )}
            </div>
            {description && (
              <p className="text-[10px] text-muted-foreground/50 font-medium">
                {description}
              </p>
            )}
          </div>
          <div className={cn(
            "flex h-12 w-12 items-center justify-center rounded-2xl border border-white/5 bg-white/5 transition-all duration-500 group-hover:border-primary/20 group-hover:bg-primary/10 group-hover:text-primary shadow-lg",
            "text-muted-foreground"
          )}>
            <Icon className="h-5 w-5" />
          </div>
        </div>

        {chartData && (
          <div className="h-16 w-full opacity-60 transition-opacity duration-500 group-hover:opacity-100">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id={`gradient-${label.replace(/\s+/g, '-')}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={chartColor} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={chartColor} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={chartColor}
                  strokeWidth={2}
                  fill={`url(#gradient-${label.replace(/\s+/g, '-')})`}
                  animationDuration={2000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </motion.div>
  );
}
