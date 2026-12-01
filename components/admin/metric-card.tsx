"use client";

import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: {
    value: number;
    type: "increase" | "decrease" | "neutral";
  };
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
}

export function MetricCard({
  title,
  value,
  change,
  icon: Icon,
  iconColor = "text-[var(--ff-accent)]",
  iconBg = "bg-[#FEF4E2] ff-light",
}: MetricCardProps) {
  return (
    <div className="bg-white ff-light rounded-xl p-6 border border-[#CBD2E3] hover:border-[#F2A93B] hover:shadow-md transition-all">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-[var(--ff-subtle)]">{title}</p>
          <p className="text-3xl font-bold text-[#0F1E45] mt-2">{value}</p>
          {change && (
            <div className="flex items-center gap-1 mt-2">
              {change.type === "increase" && (
                <TrendingUp className="h-4 w-4 text-[var(--ff-secondary)]" />
              )}
              {change.type === "decrease" && (
                <TrendingDown className="h-4 w-4 text-red-500" />
              )}
              <span
                className={cn(
                  "text-sm font-medium",
                  change.type === "increase" && "text-[var(--ff-secondary)]",
                  change.type === "decrease" && "text-red-500",
                  change.type === "neutral" && "text-[var(--ff-subtle)]"
                )}
              >
                {change.value > 0 ? "+" : ""}
                {change.value}%
              </span>
              <span className="text-sm text-[var(--ff-subtle)]">vs last month</span>
            </div>
          )}
        </div>
        <div className={cn("p-3 rounded-xl", iconBg)}>
          <Icon className={cn("h-6 w-6", iconColor)} />
        </div>
      </div>
    </div>
  );
}
