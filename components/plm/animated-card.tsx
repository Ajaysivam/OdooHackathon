"use client";

import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface AnimatedCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

export function AnimatedCard({ children, className, delay = 0 }: AnimatedCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ 
        duration: 0.4, 
        delay,
        ease: [0.23, 1, 0.32, 1] 
      }}
      whileHover={{ 
        y: -4,
        boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
      }}
      className="h-full"
    >
      <Card className={cn(
        "border-border bg-card/50 backdrop-blur-sm hover:border-primary/20 transition-colors duration-300 h-full",
        className
      )}>
        {children}
      </Card>
    </motion.div>
  );
}
