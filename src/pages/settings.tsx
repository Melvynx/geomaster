import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ModelCombobox } from "@/components/model-combobox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  getApiKey,
  setApiKey,
  getDefaultModels,
  setDefaultModels,
  clearAllData,
} from "@/lib/store";
import type { ModelConfig } from "@/lib/types";
import { toast } from "sonner";

export function SettingsPage() {
  const navigate = useNavigate();
  const [apiKey, setApiKeyState] = useState("");
  const [models, setModels] = useState<ModelConfig[]>([]);

  useEffect(() => {
    setApiKeyState(getApiKey() ?? "");
    setModels(getDefaultModels());
  }, []);

  function handleSaveKey() {
    if (!apiKey.trim()) return;
    setApiKey(apiKey.trim());
    toast.success("API key updated");
  }

  function handleSaveModels() {
    setDefaultModels(models);
    toast.success("Default models updated");
  }

  function handleClearAll() {
    clearAllData();
    navigate("/setup");
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
      <header className="border-b px-6 py-4">
        <h1 className="text-lg font-semibold">Settings</h1>
      </header>

      <div className="mx-auto w-full max-w-2xl flex-1 overflow-auto p-6">
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">OpenRouter API Key</h2>
            <div className="flex items-end gap-3">
              <div className="flex flex-1 flex-col gap-2">
                <Label htmlFor="api-key" className="sr-only">
                  API Key
                </Label>
                <Input
                  id="api-key"
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKeyState(e.target.value)}
                  placeholder="sk-or-..."
                />
              </div>
              <Button onClick={handleSaveKey} disabled={!apiKey.trim()}>
                <Save data-icon="inline-start" />
                Save
              </Button>
            </div>
          </section>

          <Separator />

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">Default Models</h2>
            <p className="text-muted-foreground text-xs">
              These models will be pre-selected when creating new prompts.
            </p>
            <ModelCombobox selected={models} onChange={setModels} />
            <div className="flex justify-end">
              <Button
                variant="secondary"
                onClick={handleSaveModels}
                disabled={models.length === 0}
              >
                <Save data-icon="inline-start" />
                Save Defaults
              </Button>
            </div>
          </section>

          <Separator />

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium">Danger Zone</h2>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="destructive" className="w-fit">
                  <Trash2 data-icon="inline-start" />
                  Clear All Data
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Clear all data?</DialogTitle>
                  <DialogDescription>
                    This will delete your API key, all prompts, runs, and
                    settings. This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="destructive" onClick={handleClearAll}>
                    Clear Everything
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </section>
        </div>
      </div>
    </div>
  );
}
