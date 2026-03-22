"use client";

import { useEffect, useRef } from "react";
import { CountUp } from "countup.js";

interface CountUpProps {
  end: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}

export function CountUpComponent({ 
  end, 
  duration = 2, 
  decimals = 0,
  prefix = "",
  suffix = ""
}: CountUpProps) {
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (countRef.current) {
      const demo = new CountUp(countRef.current, end, {
        duration,
        decimalPlaces: decimals,
        prefix,
        suffix,
        useEasing: true,
        useGrouping: true,
      });

      if (!demo.error) {
        demo.start();
      } else {
        console.error(demo.error);
      }
    }
  }, [end, duration, decimals, prefix, suffix]);

  return <span ref={countRef}>{prefix}{0}{suffix}</span>;
}
