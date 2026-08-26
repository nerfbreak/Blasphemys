import * as React from "react";
import { cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export interface MetricCardDelta {
  value: string | number;
  trend?: "up" | "down" | "neutral";
  label?: string;
}

export interface MetricCardProps {
  title: string;
  value: string | number;
  description?: string;
  icon?: React.ComponentType<{ className?: string }> | React.ReactNode;
  badge?: React.ReactNode;
  delta?: MetricCardDelta;
  variant?: "default" | "success" | "warning" | "destructive" | "purple" | "cyan";
  className?: string;
  subValue?: string;
}

export function MetricCard({
  title,
  value,
  description,
  icon,
  badge,
  delta,
  variant = "default",
  className,
  subValue,
}: MetricCardProps) {
  const borderAccent = {
    default: "hover:border-border",
    success: "border-emerald-500/30 hover:border-emerald-500/50",
    warning: "border-amber-500/30 hover:border-amber-500/50",
    destructive: "border-rose-500/30 hover:border-rose-500/50",
    purple: "border-indigo-500/30 hover:border-indigo-500/50",
    cyan: "border-cyan-500/30 hover:border-cyan-500/50",
  }[variant];

  const iconAccent = {
    default: "text-muted-foreground group-hover:text-foreground",
    success: "text-emerald-500",
    warning: "text-amber-500",
    destructive: "text-rose-500",
    purple: "text-indigo-400",
    cyan: "text-cyan-400",
  }[variant];

  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) {
      return icon;
    }
    const IconComponent = icon as React.ComponentType<{ className?: string }>;
    return <IconComponent className="size-4" />;
  };

  return (
    <Card
      className={cn(
        "group relative overflow-hidden transition-all duration-200 shadow-xs",
        borderAccent,
        className
      )}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs md:text-sm font-medium text-muted-foreground truncate">
          {title}
        </CardTitle>
        {icon && (
          <div
            className={cn(
              "size-8 rounded-md bg-muted/50 flex items-center justify-center transition-colors shrink-0",
              iconAccent
            )}
          >
            {renderIcon()}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2 truncate">
            <div className="text-2xl font-bold tracking-tight text-foreground font-mono">
              {value}
            </div>
            {subValue && (
              <span className="text-xs font-mono text-muted-foreground">
                {subValue}
              </span>
            )}
          </div>
          {badge}
        </div>

        {delta && (
          <div className="flex items-center gap-1.5 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-0.5 font-medium font-mono text-[11px]",
                delta.trend === "up" && "text-emerald-500",
                delta.trend === "down" && "text-rose-500",
                (!delta.trend || delta.trend === "neutral") && "text-muted-foreground"
              )}
            >
              {delta.trend === "up" && <TrendingUp className="size-3" />}
              {delta.trend === "down" && <TrendingDown className="size-3" />}
              {delta.trend === "neutral" && <Minus className="size-3" />}
              {delta.value}
            </span>
            {delta.label && (
              <span className="text-muted-foreground text-[11px]">{delta.label}</span>
            )}
          </div>
        )}

        {description && (
          <p className="text-xs text-muted-foreground mt-1 truncate">
            {description}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

