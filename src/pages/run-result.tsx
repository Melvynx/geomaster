import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  RotateCcw,
  Globe,
  Loader2,
} from "lucide-react";
import Markdown from "react-markdown";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { RankingBoard } from "@/components/ranking-board";
import {
  getPrompt,
  getRun,
  getApiKey,
  saveRun,
} from "@/lib/store";
import { runAnalysis } from "@/lib/analysis";
import { buildColorMap } from "@/lib/colors";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import type {
  PromptConfig,
  AnalysisRun,
  ModelCallResult,
} from "@/lib/types";

export function RunResultPage() {
  const { id: promptId, runId } = useParams();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState<PromptConfig | null>(null);
  const [run, setRun] = useState<AnalysisRun | null>(null);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });

  const loadData = useCallback(() => {
    if (!promptId || !runId) return;
    setPrompt(getPrompt(promptId) ?? null);
    setRun(getRun(runId) ?? null);
  }, [promptId, runId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const colorMap = useMemo(() => {
    if (!run) return new Map<string, string>();
    return buildColorMap(run.rankings.map((r) => r.name));
  }, [run]);

  async function handleRerun() {
    if (!prompt) return;
    const apiKey = getApiKey();
    if (!apiKey) return;

    setRunning(true);
    setProgress({
      completed: 0,
      total: prompt.models.length * prompt.runsPerModel,
    });

    try {
      const result = await runAnalysis(
        prompt,
        apiKey,
        (completed: number, total: number, _results: ModelCallResult[]) => {
          setProgress({ completed, total });
        }
      );
      saveRun(result);
      navigate(`/prompts/${promptId}/run/${result.id}`);
    } finally {
      setRunning(false);
    }
  }

  if (!run || !prompt) return null;

  const totalMentions = run.rankings.reduce((s, r) => s + r.mentions, 0);
  const consensusRatio =
    totalMentions > 0
      ? (run.rankings[0]?.mentions ?? 0) / totalMentions
      : 0;
  const consensusLabel =
    consensusRatio > 0.3 ? "High" : consensusRatio > 0.15 ? "Medium" : "Low";

  const modelIds = [
    ...new Set(run.results.map((r) => (r.webSearch ? `${r.modelId}:online` : r.modelId))),
  ];

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <header className="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10 border-b px-6 py-4 backdrop-blur">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="shrink-0"
            onClick={() => navigate(`/prompts/${promptId}`)}
          >
            <ArrowLeft />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="line-clamp-2 text-lg font-semibold leading-tight">
              {prompt.query}
            </h1>
            <p className="text-muted-foreground mt-1 text-xs">
              {format(new Date(run.startedAt), "MMM d, yyyy · HH:mm")} ·{" "}
              {run.completedCalls}/{run.totalCalls} responses
            </p>
          </div>
          <Button onClick={handleRerun} disabled={running} variant="secondary" className="shrink-0">
            {running ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RotateCcw data-icon="inline-start" />
            )}
            Re-run
          </Button>
        </div>
      </header>

      <div className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        {running && (
          <div className="border-b p-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Re-running...</span>
                <span className="tabular-nums">
                  {progress.completed}/{progress.total}
                </span>
              </div>
              <Progress
                value={(progress.completed / progress.total) * 100}
              />
            </div>
          </div>
        )}

        <div className="flex flex-col gap-6 p-6">
          <div className="text-muted-foreground flex items-center gap-4 text-sm">
            <span>
              <strong className="text-foreground">{run.rankings.length}</strong>{" "}
              unique items
            </span>
            <span>
              <strong className="text-foreground">{totalMentions}</strong>{" "}
              total mentions
            </span>
            <Badge variant="secondary">Consensus: {consensusLabel}</Badge>
          </div>

          <section>
            <h2 className="mb-3 text-sm font-medium">Overall Ranking</h2>
            <RankingBoard rankings={run.rankings} colorMap={colorMap} />
          </section>

          <Separator />

          <section>
            <h2 className="mb-3 text-sm font-medium">Per-Model Breakdown</h2>
            <div className="flex flex-col gap-4">
              {modelIds.map((modelKey) => (
                <ModelBreakdown
                  key={modelKey}
                  modelKey={modelKey}
                  results={run.results}
                  colorMap={colorMap}
                />
              ))}
            </div>
          </section>

          <Separator />

          <section>
            <h2 className="mb-3 text-sm font-medium">Model Responses</h2>
            <ResponseViewer results={run.results} />
          </section>
        </div>
      </div>
    </div>
  );
}

function ModelBreakdown({
  modelKey,
  results,
  colorMap,
}: {
  modelKey: string;
  results: ModelCallResult[];
  colorMap: Map<string, string>;
}) {
  const isOnline = modelKey.endsWith(":online");
  const baseModelId = isOnline ? modelKey.replace(/:online$/, "") : modelKey;
  const modelResults = results.filter(
    (r) => r.modelId === baseModelId && r.webSearch === isOnline
  );

  const { modelName, chartData, chartConfig, maxScore } = useMemo(() => {
    if (modelResults.length === 0)
      return {
        modelName: "",
        chartData: [] as { name: string; score: number; mentions: number; fill: string }[],
        chartConfig: {} as ChartConfig,
        maxScore: 0,
      };

    const name = modelResults[0].modelName;
    const scoreMap = new Map<string, { score: number; mentions: number }>();

    for (const r of modelResults) {
      for (const rec of r.recommendations) {
        const existing = scoreMap.get(rec.name) || { score: 0, mentions: 0 };
        existing.score += 6 - rec.rank;
        existing.mentions += 1;
        scoreMap.set(rec.name, existing);
      }
    }

    const sorted = Array.from(scoreMap.entries())
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, 5);

    const data = sorted.map(([itemName, { score, mentions }]) => ({
      name: itemName,
      score,
      mentions,
      fill: colorMap.get(itemName) ?? "oklch(0.6 0 0)",
    }));

    const config: ChartConfig = {
      score: { label: "Score", color: "oklch(0.6 0 0)" },
    };

    return {
      modelName: name,
      chartData: data,
      chartConfig: config,
      maxScore: sorted[0]?.[1].score ?? 0,
    };
  }, [modelResults, colorMap]);

  if (modelResults.length === 0) return null;

  return (
    <Card className="py-0">
      <CardHeader className="flex flex-row items-center gap-2 px-4 pt-3 pb-0">
        <CardTitle className="text-sm font-medium">{modelName}</CardTitle>
        {isOnline && (
          <Badge variant="secondary" className="text-xs">
            <Globe className="mr-1 size-3" />
            web
          </Badge>
        )}
        <span className="text-muted-foreground text-xs">
          {modelResults.length} runs
        </span>
      </CardHeader>
      <CardContent className="px-2 pt-2 pb-3">
        {chartData.length > 0 && (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-[160px] w-full"
          >
            <BarChart
              accessibilityLayer
              data={chartData}
              layout="vertical"
              margin={{ left: 0, right: 16, top: 0, bottom: 0 }}
            >
              <CartesianGrid horizontal={false} />
              <YAxis
                dataKey="name"
                type="category"
                tickLine={false}
                axisLine={false}
                width={120}
                tick={({ x, y, payload }) => (
                  <text
                    x={x}
                    y={y}
                    dy={4}
                    textAnchor="end"
                    className="fill-muted-foreground text-xs"
                  >
                    {String(payload.value).length > 18
                      ? `${String(payload.value).slice(0, 18)}…`
                      : String(payload.value)}
                  </text>
                )}
              />
              <XAxis type="number" domain={[0, maxScore + 2]} hide />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    className="w-[180px]"
                    hideIndicator
                    formatter={(value, _name, item) => (
                      <>
                        <div
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.payload.fill }}
                        />
                        <span className="text-muted-foreground">
                          {item.payload.name}
                        </span>
                        <span className="ml-auto font-mono font-bold tabular-nums">
                          {String(value)} pts
                        </span>
                      </>
                    )}
                  />
                }
              />
              <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={20}>
                {chartData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

function ResponseViewer({ results }: { results: ModelCallResult[] }) {
  const models = useMemo(() => {
    const map = new Map<
      string,
      { name: string; webSearch: boolean; runs: ModelCallResult[] }
    >();
    for (const r of results) {
      const key = r.webSearch ? `${r.modelId}:online` : r.modelId;
      const existing = map.get(key) || {
        name: r.modelName,
        webSearch: r.webSearch,
        runs: [],
      };
      existing.runs.push(r);
      map.set(key, existing);
    }
    for (const v of map.values()) {
      v.runs.sort((a, b) => a.iteration - b.iteration);
    }
    return Array.from(map.entries());
  }, [results]);

  const [activeModel, setActiveModel] = useState(models[0]?.[0] ?? "");
  const activeModelData = models.find(([k]) => k === activeModel)?.[1];
  const [activeRun, setActiveRun] = useState(1);

  const currentResponse = activeModelData?.runs.find(
    (r) => r.iteration === activeRun
  );

  useEffect(() => {
    if (activeModelData && !activeModelData.runs.some((r) => r.iteration === activeRun)) {
      setActiveRun(activeModelData.runs[0]?.iteration ?? 1);
    }
  }, [activeModel, activeModelData, activeRun]);

  if (models.length === 0) return null;

  return (
    <Card className="overflow-hidden py-0">
      <div className="flex min-h-[420px]">
        {/* Left sidebar — model list */}
        <div className="flex w-[200px] shrink-0 flex-col border-r">
          <div className="px-3 pt-3 pb-2">
            <span className="text-muted-foreground text-[10px] font-semibold uppercase tracking-wider">
              Models
            </span>
          </div>
          <ScrollArea className="flex-1">
            <div className="flex flex-col gap-0.5 px-1.5 pb-2">
              {models.map(([key, { name, webSearch }]) => (
                <button
                  key={key}
                  onClick={() => setActiveModel(key)}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors",
                    activeModel === key
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <div
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      activeModel === key ? "bg-primary" : "bg-muted-foreground/40"
                    )}
                  />
                  <span className="truncate">{name}</span>
                  {webSearch && (
                    <Globe className="ml-auto size-3 shrink-0 text-primary" />
                  )}
                </button>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Right content */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Run iteration tabs */}
          {activeModelData && activeModelData.runs.length > 1 && (
            <div className="flex items-center gap-1 border-b px-4 py-2">
              {activeModelData.runs.map((r) => (
                <button
                  key={r.iteration}
                  onClick={() => setActiveRun(r.iteration)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    activeRun === r.iteration
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  Run #{r.iteration}
                </button>
              ))}
            </div>
          )}

          {/* Response body */}
          <ScrollArea className="flex-1">
            <div className="p-5">
              {currentResponse ? (
                currentResponse.rawResponse.startsWith("Error:") ? (
                  <p className="text-destructive text-sm">
                    {currentResponse.rawResponse}
                  </p>
                ) : (
                  <div className="prose max-w-none">
                    <Markdown>{currentResponse.rawResponse}</Markdown>
                  </div>
                )
              ) : (
                <p className="text-muted-foreground text-sm">
                  No response available.
                </p>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </Card>
  );
}
