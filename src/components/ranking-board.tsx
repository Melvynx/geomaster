import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { RankedItem } from "@/lib/types";

const MEDAL_STYLES: Record<number, string> = {
  0: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  1: "bg-zinc-400/15 text-zinc-300 border-zinc-400/30",
  2: "bg-amber-700/15 text-amber-500 border-amber-700/30",
};

type RankingBoardProps = {
  rankings: RankedItem[];
  maxItems?: number;
  colorMap?: Map<string, string>;
};

export function RankingBoard({ rankings, maxItems, colorMap }: RankingBoardProps) {
  const items = maxItems ? rankings.slice(0, maxItems) : rankings;
  const maxScore = items[0]?.score ?? 1;

  return (
    <div className="flex flex-col gap-2.5">
      {items.map((item, index) => {
        const barWidth = Math.max((item.score / maxScore) * 100, 6);
        const medalClass = MEDAL_STYLES[index];
        const itemColor = colorMap?.get(item.name);

        return (
          <div key={item.name} className="flex items-center gap-3">
            <div
              className={cn(
                "flex size-7 shrink-0 items-center justify-center rounded border text-xs font-bold",
                medalClass ?? "border-border text-muted-foreground"
              )}
            >
              {index + 1}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-center gap-2">
                {itemColor && (
                  <div
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: itemColor }}
                  />
                )}
                <span className="truncate text-sm font-medium">
                  {item.name}
                </span>
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {item.mentions} mention{item.mentions !== 1 ? "s" : ""}
                  </span>
                  <Badge variant="secondary" className="text-xs tabular-nums">
                    {item.score} pts
                  </Badge>
                </div>
              </div>
              <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${barWidth}%`,
                    backgroundColor: itemColor ?? "hsl(0, 0%, 45%)",
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
