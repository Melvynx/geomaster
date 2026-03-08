import { useMemo } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import type { AnalysisRun } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/components/ui/chart";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "hsl(30, 90%, 55%)",
  "hsl(180, 60%, 50%)",
  "hsl(330, 70%, 60%)",
];

function toKey(name: string) {
  return name.replace(/[^a-zA-Z0-9]/g, "_").replace(/_+/g, "_");
}

type EvolutionChartProps = {
  runs: AnalysisRun[];
};

export function EvolutionChart({ runs }: EvolutionChartProps) {
  const { data, items, chartConfig } = useMemo(() => {
    if (runs.length < 2)
      return { data: [], items: [], chartConfig: {} as ChartConfig };

    const sortedRuns = [...runs].sort(
      (a, b) =>
        new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
    );

    const topItemsSet = new Set<string>();
    for (const run of sortedRuns) {
      for (const item of run.rankings.slice(0, 5)) {
        topItemsSet.add(item.name);
      }
    }
    const topItems = Array.from(topItemsSet).slice(0, 8);

    const config: ChartConfig = {};
    for (let i = 0; i < topItems.length; i++) {
      config[toKey(topItems[i])] = {
        label: topItems[i],
        color: CHART_COLORS[i % CHART_COLORS.length],
      };
    }

    const chartData = sortedRuns.map((run, idx) => {
      const point: Record<string, string | number> = {
        run: `Run ${idx + 1}`,
        date: format(new Date(run.startedAt), "MMM d, HH:mm"),
      };
      for (const itemName of topItems) {
        const ranking = run.rankings.findIndex((r) => r.name === itemName);
        point[toKey(itemName)] =
          ranking >= 0 ? ranking + 1 : topItems.length + 1;
      }
      return point;
    });

    return { data: chartData, items: topItems, chartConfig: config };
  }, [runs]);

  if (runs.length < 2 || data.length === 0) return null;

  return (
    <Card className="py-0">
      <CardHeader className="px-6 pt-4 pb-2">
        <CardTitle className="text-sm font-medium">
          Rankings Evolution
        </CardTitle>
        <CardDescription>
          How recommendations changed across {runs.length} runs
        </CardDescription>
      </CardHeader>
      <CardContent className="px-2 pb-4">
        <ChartContainer config={chartConfig} className="aspect-auto h-[280px] w-full">
          <LineChart
            accessibilityLayer
            data={data}
            margin={{ top: 8, right: 16, bottom: 0, left: 0 }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
            />
            <YAxis
              reversed
              domain={[1, "auto"]}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              allowDecimals={false}
              width={32}
              tickFormatter={(v) => `#${v}`}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  className="w-[180px]"
                  labelKey="run"
                  formatter={(value, name) => {
                    const label =
                      chartConfig[String(name)]?.label ?? String(name);
                    const rank = Number(value);
                    return (
                      <>
                        <div
                          className="size-2.5 shrink-0 rounded-[2px]"
                          style={{
                            backgroundColor: `var(--color-${String(name)})`,
                          }}
                        />
                        <span className="text-muted-foreground">{label}</span>
                        <span className="ml-auto font-mono font-bold tabular-nums">
                          {rank <= items.length ? `#${rank}` : "—"}
                        </span>
                      </>
                    );
                  }}
                />
              }
            />
            <ChartLegend content={<ChartLegendContent />} />
            {items.map((itemName) => {
              const key = toKey(itemName);
              return (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={`var(--color-${key})`}
                  strokeWidth={2}
                  dot={{ r: 3, fill: `var(--color-${key})`, strokeWidth: 0 }}
                  activeDot={{ r: 5, strokeWidth: 0 }}
                  connectNulls
                />
              );
            })}
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
