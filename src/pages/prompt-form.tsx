import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { ModelCombobox } from "@/components/model-combobox";
import { getPrompt, savePrompt, getDefaultModels, setDefaultModels } from "@/lib/store";
import type { ModelConfig } from "@/lib/types";

export function PromptFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(id);

  const [query, setQuery] = useState("");
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [runsPerModel, setRunsPerModel] = useState(3);

  useEffect(() => {
    if (id) {
      const existing = getPrompt(id);
      if (existing) {
        setQuery(existing.query);
        setModels(existing.models);
        setRunsPerModel(existing.runsPerModel);
      } else {
        navigate("/");
      }
    } else {
      setModels(getDefaultModels());
    }
  }, [id, navigate]);

  function handleSave() {
    if (!query.trim() || models.length === 0) return;

    const now = new Date().toISOString();
    const prompt = {
      id: id ?? crypto.randomUUID(),
      query: query.trim(),
      models,
      runsPerModel,
      createdAt: isEditing ? (getPrompt(id!)?.createdAt ?? now) : now,
      updatedAt: now,
    };

    savePrompt(prompt);
    setDefaultModels(models);
    navigate(`/prompts/${prompt.id}`);
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <header className="border-b px-6 py-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(id ? `/prompts/${id}` : "/")}
          >
            <ArrowLeft />
          </Button>
          <h1 className="text-lg font-semibold">
            {isEditing ? "Edit Prompt" : "New Prompt"}
          </h1>
        </div>
      </header>

      <div className="mx-auto w-full max-w-2xl flex-1 overflow-auto p-6">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Label htmlFor="query">Query</Label>
            <Textarea
              id="query"
              placeholder="e.g. Best email marketing tools for startups"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              rows={3}
              autoFocus
            />
            <p className="text-muted-foreground text-xs">
              What do you want AI models to recommend?
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Models</Label>
            <ModelCombobox selected={models} onChange={setModels} />
            <p className="text-muted-foreground text-xs">
              Select which AI models to query. Toggle the globe icon to enable
              web search per model.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <Label>Runs per model</Label>
              <span className="text-muted-foreground text-sm tabular-nums">
                {runsPerModel}
              </span>
            </div>
            <Slider
              value={[runsPerModel]}
              onValueChange={([v]) => setRunsPerModel(v)}
              min={1}
              max={5}
              step={1}
            />
            <p className="text-muted-foreground text-xs">
              Number of times each model is queried. More runs = more reliable
              rankings.
            </p>
          </div>

          <div className="flex justify-end gap-3 border-t pt-4">
            <Button
              variant="ghost"
              onClick={() => navigate(id ? `/prompts/${id}` : "/")}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!query.trim() || models.length === 0}
            >
              <Save data-icon="inline-start" />
              {isEditing ? "Update" : "Create"} Prompt
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
