import type { PromptConfig, AnalysisRun, ModelConfig } from "./types";
import { STORAGE_KEYS, DEFAULT_MODELS } from "./constants";

function getJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function setJSON(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getApiKey(): string | null {
  return localStorage.getItem(STORAGE_KEYS.API_KEY);
}

export function setApiKey(key: string): void {
  localStorage.setItem(STORAGE_KEYS.API_KEY, key);
}

export function getPrompts(): PromptConfig[] {
  return getJSON<PromptConfig[]>(STORAGE_KEYS.PROMPTS, []);
}

export function getPrompt(id: string): PromptConfig | undefined {
  return getPrompts().find((p) => p.id === id);
}

export function savePrompt(prompt: PromptConfig): void {
  const prompts = getPrompts();
  const idx = prompts.findIndex((p) => p.id === prompt.id);
  if (idx >= 0) {
    prompts[idx] = prompt;
  } else {
    prompts.push(prompt);
  }
  setJSON(STORAGE_KEYS.PROMPTS, prompts);
}

export function deletePrompt(id: string): void {
  setJSON(
    STORAGE_KEYS.PROMPTS,
    getPrompts().filter((p) => p.id !== id)
  );
  setJSON(
    STORAGE_KEYS.RUNS,
    getRuns().filter((r) => r.promptId !== id)
  );
}

export function getRuns(): AnalysisRun[] {
  return getJSON<AnalysisRun[]>(STORAGE_KEYS.RUNS, []);
}

export function getRunsForPrompt(promptId: string): AnalysisRun[] {
  return getRuns()
    .filter((r) => r.promptId === promptId)
    .sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    );
}

export function getRun(id: string): AnalysisRun | undefined {
  return getRuns().find((r) => r.id === id);
}

export function saveRun(run: AnalysisRun): void {
  const runs = getRuns();
  const idx = runs.findIndex((r) => r.id === run.id);
  if (idx >= 0) {
    runs[idx] = run;
  } else {
    runs.push(run);
  }
  setJSON(STORAGE_KEYS.RUNS, runs);
}

export function getDefaultModels(): ModelConfig[] {
  return getJSON<ModelConfig[]>(STORAGE_KEYS.DEFAULT_MODELS, DEFAULT_MODELS);
}

export function setDefaultModels(models: ModelConfig[]): void {
  setJSON(STORAGE_KEYS.DEFAULT_MODELS, models);
}

export function clearAllData(): void {
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
}
