"use client";

import {
  Bar,
  BarChart,
  Line,
  LineChart,
  Area,
  AreaChart,
  Pie,
  PieChart,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Sector
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { motion } from "framer-motion";
import { useState } from "react";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];

interface ChartProps {
  data: any[];
  title: string;
  description?: string;
  height?: number;
  className?: string;
}

export function ActivityAreaChart({ data, title, description, height = 300 }: ChartProps) {
  return (
    <Card className="premium-shadow overflow-hidden rounded-[24px] border border-white/5 bg-white/3 backdrop-blur-md transition-all duration-500 hover:border-primary/10">
      <CardHeader>
        <CardTitle className="text-sm font-black uppercase tracking-widest text-primary/70">{title}</CardTitle>
        {description && <CardDescription className="text-[10px] text-muted-foreground/50">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="p-6">
        <div style={{ width: "100%", height }}>
          <ResponsiveContainer>
            <AreaChart data={data}>
              <defs>
                <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
              <XAxis 
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: "rgba(255,255,255,0.4)" }} 
                dy={10}
              />
              <YAxis 
                axisLine={false} 
                tickLine={false} 
                tick={{ fontSize: 10, fill: "rgba(255,255,255,0.4)" }} 
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "rgba(10, 10, 10, 0.9)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "12px",
                  backdropFilter: "blur(4px)",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.5)"
                }}
                itemStyle={{ fontSize: "12px", fontWeight: "bold" }}
                labelStyle={{ fontSize: "10px", color: "rgba(255,255,255,0.5)", marginBottom: "4px" }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#3b82f6"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorValue)"
                animationDuration={2000}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

export function EcoStageBarChart({ data, title, description, height = 300 }: ChartProps) {
  return (
    <Card className="premium-shadow overflow-hidden rounded-[24px] border border-white/5 bg-white/3 backdrop-blur-md transition-all duration-500 hover:border-primary/10">
      <CardHeader>
        <CardTitle className="text-sm font-black uppercase tracking-widest text-primary/70">{title}</CardTitle>
        {description && <CardDescription className="text-[10px] text-muted-foreground/50">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="p-6">
        <div style={{ width: "100%", height }}>
          <ResponsiveContainer>
            <BarChart data={data} layout="vertical" margin={{ left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" hide />
              <YAxis 
                dataKey="name" 
                type="category" 
                axisLine={false} 
                tickLine={false}
                tick={{ fontSize: 10, fontWeight: "bold", fill: "rgba(255,255,255,0.6)" }}
              />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                contentStyle={{
                  backgroundColor: "rgba(10, 10, 10, 0.9)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: "12px",
                  backdropFilter: "blur(4px)"
                }}
              />
              <Bar 
                dataKey="value" 
                radius={[0, 10, 10, 0]} 
                animationBegin={500}
                animationDuration={1500}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} fillOpacity={0.8} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}

const renderActiveShape = (props: any) => {
  const RADIAN = Math.PI / 180;
  const { cx, cy, midAngle, innerRadius, outerRadius, startAngle, endAngle, fill, payload, percent, value } = props;
  const sin = Math.sin(-midAngle * RADIAN);
  const cos = Math.cos(-midAngle * RADIAN);
  const sx = cx + (outerRadius + 10) * cos;
  const sy = cy + (outerRadius + 10) * sin;
  const mx = cx + (outerRadius + 30) * cos;
  const my = cy + (outerRadius + 30) * sin;
  const ex = mx + (cos >= 0 ? 1 : -1) * 22;
  const ey = my;
  const textAnchor = cos >= 0 ? 'start' : 'end';

  return (
    <g>
      <text x={cx} y={cy} dy={8} textAnchor="middle" fill={fill} className="text-[10px] font-black uppercase tracking-tighter">
        {payload.name}
      </text>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 6}
        outerRadius={outerRadius + 10}
        fill={fill}
      />
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} textAnchor={textAnchor} fill="rgba(255,255,255,0.8)" className="text-[10px] font-bold">
        {`${value}`}
      </text>
      <text x={ex + (cos >= 0 ? 1 : -1) * 12} y={ey} dy={14} textAnchor={textAnchor} fill="rgba(255,255,255,0.4)" className="text-[9px]">
        {`(${(percent * 100).toFixed(0)}%)`}
      </text>
    </g>
  );
};

export function DistributionPieChart({ data, title, description, height = 300 }: ChartProps) {
  const [activeIndex, setActiveIndex] = (require("react") as any).useState(0);
  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };

  return (
    <Card className="premium-shadow overflow-hidden rounded-[24px] border border-white/5 bg-white/3 backdrop-blur-md transition-all duration-500 hover:border-primary/10">
      <CardHeader>
        <CardTitle className="text-sm font-black uppercase tracking-widest text-primary/70">{title}</CardTitle>
        {description && <CardDescription className="text-[10px] text-muted-foreground/50">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="p-0">
        <div style={{ width: "100%", height }}>
          <ResponsiveContainer>
            <PieChart>
              <Pie
                activeIndex={activeIndex}
                activeShape={renderActiveShape}
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
                onMouseEnter={onPieEnter}
                animationDuration={2000}
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} fillOpacity={0.7} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
