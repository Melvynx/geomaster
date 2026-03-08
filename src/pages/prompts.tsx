import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ChevronRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { getPrompts, getRunsForPrompt } from "@/lib/store";
import { formatDistanceToNow } from "date-fns";
import type { PromptConfig, AnalysisRun } from "@/lib/types";

export function PromptsPage() {
  const navigate = useNavigate();
  const [prompts, setPrompts] = useState<PromptConfig[]>([]);

  useEffect(() => {
    setPrompts(
      getPrompts().sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      )
    );
  }, []);

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <header className="border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold">Prompts</h1>
          <Button size="sm" onClick={() => navigate("/prompts/new")}>
            <Plus data-icon="inline-start" />
            New Prompt
          </Button>
        </div>
      </header>

      <div className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden">
        {prompts.length === 0 ? (
          <EmptyState onNew={() => navigate("/prompts/new")} />
        ) : (
          <div className="flex flex-col">
            {prompts.map((prompt) => (
              <PromptRow
                key={prompt.id}
                prompt={prompt}
                onClick={() => navigate(`/prompts/${prompt.id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyState({ onNew }: { onNew: () => void }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-12">
      <div className="bg-muted flex size-12 items-center justify-center rounded-lg">
        <Sparkles className="text-muted-foreground size-6" />
      </div>
      <div className="text-center">
        <h2 className="font-medium">No prompts yet</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          Create your first prompt to start analyzing AI recommendations
        </p>
      </div>
      <Button onClick={onNew}>
        <Plus data-icon="inline-start" />
        Create Prompt
      </Button>
    </div>
  );
}

function PromptRow({
  prompt,
  onClick,
}: {
  prompt: PromptConfig;
  onClick: () => void;
}) {
  const [lastRun, setLastRun] = useState<AnalysisRun | null>(null);

  useEffect(() => {
    const runs = getRunsForPrompt(prompt.id);
    if (runs.length > 0) setLastRun(runs[0]);
  }, [prompt.id]);

  return (
    <button
      onClick={onClick}
      className="hover:bg-muted/50 flex min-w-0 items-center gap-4 overflow-hidden border-b px-6 py-3 text-left transition-colors"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{prompt.query}</p>
        <div className="text-muted-foreground mt-1 flex items-center gap-3 text-xs">
          <span>{prompt.models.length} models</span>
          {lastRun && (
            <>
              <span>·</span>
              <span>
                Last run{" "}
                {formatDistanceToNow(new Date(lastRun.startedAt), {
                  addSuffix: true,
                })}
              </span>
            </>
          )}
        </div>
      </div>
      {lastRun && lastRun.rankings.length > 0 && (
        <Badge variant="secondary" className="max-w-[160px] shrink-0 truncate text-xs">
          #1 {lastRun.rankings[0].name}
        </Badge>
      )}
      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
    </button>
  );
}
