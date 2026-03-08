import { useState, useEffect, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Play,
  Pencil,
  Trash2,
  ChevronRight,
  Globe,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { EvolutionChart } from "@/components/evolution-chart";
import {
  getPrompt,
  getRunsForPrompt,
  saveRun,
  deletePrompt,
  getApiKey,
} from "@/lib/store";
import { runAnalysis } from "@/lib/analysis";
import { formatDistanceToNow, format } from "date-fns";
import type { PromptConfig, AnalysisRun, ModelCallResult } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function PromptDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState<PromptConfig | null>(null);
  const [runs, setRuns] = useState<AnalysisRun[]>([]);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ completed: 0, total: 0 });

  const loadData = useCallback(() => {
    if (!id) return;
    const p = getPrompt(id);
    if (!p) {
      navigate("/");
      return;
    }
    setPrompt(p);
    setRuns(getRunsForPrompt(id));
  }, [id, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleRun() {
    if (!prompt) return;
    const apiKey = getApiKey();
    if (!apiKey) return;

    setRunning(true);
    setProgress({ completed: 0, total: prompt.models.length * prompt.runsPerModel });

    try {
      const result = await runAnalysis(
        prompt,
        apiKey,
        (completed: number, total: number, _results: ModelCallResult[]) => {
          setProgress({ completed, total });
        }
      );
      saveRun(result);
      loadData();
    } finally {
      setRunning(false);
    }
  }

  function handleDelete() {
    if (!id) return;
    deletePrompt(id);
    navigate("/");
  }

  if (!prompt) return null;

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <header className="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-10 border-b px-6 py-4 backdrop-blur">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="shrink-0" onClick={() => navigate("/")}>
            <ArrowLeft />
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="line-clamp-2 text-lg font-semibold leading-tight">{prompt.query}</h1>
            <div className="text-muted-foreground mt-1 flex items-center gap-2 text-xs">
              <span>{prompt.models.length} models</span>
              <span>·</span>
              <span>{prompt.runsPerModel} runs each</span>
              <span>·</span>
              <span>{runs.length} total runs</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(`/prompts/${id}/edit`)}
            >
              <Pencil />
            </Button>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Trash2 />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete prompt?</DialogTitle>
                  <DialogDescription>
                    This will permanently delete this prompt and all its runs.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="destructive" onClick={handleDelete}>
                    Delete
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button onClick={handleRun} disabled={running}>
              {running ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Play data-icon="inline-start" />
              )}
              {running ? "Running..." : "Run Now"}
            </Button>
          </div>
        </div>
      </header>

      <div className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        {running && (
          <div className="border-b p-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">
                  Querying models...
                </span>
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
          <div className="flex flex-wrap gap-2">
            {prompt.models.map((m) => (
              <Badge key={m.id} variant="secondary" className="text-xs">
                {m.name}
                {m.webSearch && (
                  <Globe className="ml-1 size-3 text-primary" />
                )}
              </Badge>
            ))}
          </div>

          {runs.length >= 2 && <EvolutionChart runs={runs} />}

          <Separator />

          <section>
            <h2 className="mb-3 text-sm font-medium">Runs</h2>
            {runs.length === 0 && !running ? (
              <p className="text-muted-foreground text-sm">
                No runs yet. Click "Run Now" to start your first analysis.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {runs.map((run) => (
                  <RunCard
                    key={run.id}
                    run={run}
                    promptId={prompt.id}
                    onClick={() =>
                      navigate(`/prompts/${prompt.id}/run/${run.id}`)
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function RunCard({
  run,
  onClick,
}: {
  run: AnalysisRun;
  promptId: string;
  onClick: () => void;
}) {
  const top3 = run.rankings.slice(0, 3);

  return (
    <button
      onClick={onClick}
      className="hover:bg-muted/50 flex items-center gap-4 rounded-md border p-4 text-left transition-colors"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">
            {format(new Date(run.startedAt), "MMM d, yyyy · HH:mm")}
          </span>
          <Badge
            variant={run.status === "completed" ? "secondary" : "destructive"}
            className="text-xs"
          >
            {run.status}
          </Badge>
        </div>
        {top3.length > 0 && (
          <div className="text-muted-foreground mt-1 flex items-center gap-2 text-xs">
            {top3.map((item, i) => (
              <span key={item.name}>
                #{i + 1} {item.name}
              </span>
            ))}
          </div>
        )}
        <p className="text-muted-foreground mt-1 text-xs">
          {run.completedCalls}/{run.totalCalls} responses ·{" "}
          {formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
        </p>
      </div>
      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
    </button>
  );
}
