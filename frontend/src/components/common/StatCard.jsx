import { Link } from "react-router-dom";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const tones = {
  default: "",
  warning: "text-amber-600 dark:text-amber-400",
  danger: "text-red-600 dark:text-red-400",
};

export default function StatCard({ title, value, hint, icon: Icon, tone = "default", isLoading, to }) {
  const card = (
    <Card className={cn("h-full", to && "transition-colors hover:bg-muted/50")}>
      <CardContent>
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {Icon && <Icon className="size-4 text-muted-foreground" />}
        </div>
        <div className="mt-2">
          {isLoading ? (
            <Skeleton className="h-8 w-24" />
          ) : (
            <p className={cn("text-2xl font-bold", tones[tone])}>{value}</p>
          )}
        </div>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );

  return to ? <Link to={to}>{card}</Link> : card;
}