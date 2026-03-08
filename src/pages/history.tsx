import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { getRuns, getPrompt } from "@/lib/store";
import { formatDistanceToNow } from "date-fns";
import type { AnalysisRun } from "@/lib/types";

export function HistoryPage() {
  const navigate = useNavigate();
  const [allRuns, setAllRuns] = useState<AnalysisRun[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    setAllRuns(
      getRuns().sort(
        (a, b) =>
          new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
      )
    );
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return allRuns;
    const q = search.toLowerCase();
    return allRuns.filter(
      (run) =>
        run.query.toLowerCase().includes(q) ||
        run.rankings.some((r) => r.name.toLowerCase().includes(q))
    );
  }, [allRuns, search]);

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <header className="border-b px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-lg font-semibold">History</h1>
          <div className="relative w-64">
            <Search className="text-muted-foreground pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2" />
            <Input
              placeholder="Search runs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-auto">
        {filtered.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-12">
            <div className="bg-muted flex size-12 items-center justify-center rounded-lg">
              <Clock className="text-muted-foreground size-6" />
            </div>
            <div className="text-center">
              <h2 className="font-medium">
                {allRuns.length === 0 ? "No runs yet" : "No matching runs"}
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                {allRuns.length === 0
                  ? "Run an analysis on a prompt to see results here."
                  : "Try a different search term."}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col">
            {filtered.map((run) => (
              <HistoryRow
                key={run.id}
                run={run}
                onClick={() =>
                  navigate(`/prompts/${run.promptId}/run/${run.id}`)
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function HistoryRow({
  run,
  onClick,
}: {
  run: AnalysisRun;
  onClick: () => void;
}) {
  const promptData = getPrompt(run.promptId);

  return (
    <button
      onClick={onClick}
      className="hover:bg-muted/50 flex items-center gap-4 border-b px-6 py-3 text-left transition-colors"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {promptData?.query ?? run.query}
        </p>
        <div className="text-muted-foreground mt-1 flex items-center gap-2 text-xs">
          <span>
            {formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
          </span>
          <span>·</span>
          <span>
            {run.completedCalls}/{run.totalCalls} responses
          </span>
          {run.rankings[0] && (
            <>
              <span>·</span>
              <span>#1 {run.rankings[0].name}</span>
            </>
          )}
        </div>
      </div>
      <Badge
        variant={run.status === "completed" ? "secondary" : "destructive"}
        className="shrink-0 text-xs"
      >
        {run.status}
      </Badge>
    </button>
  );
}
