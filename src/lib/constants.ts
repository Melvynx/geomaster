import type { ModelConfig } from "./types";

export const DEFAULT_MODELS: ModelConfig[] = [
  {
    id: "anthropic/claude-sonnet-4",
    name: "Anthropic: Claude Sonnet 4",
    webSearch: false,
  },
  {
    id: "openai/gpt-5.4",
    name: "OpenAI: GPT-5.4",
    webSearch: false,
  },
  {
    id: "google/gemini-3-flash-preview",
    name: "Google: Gemini 3 Flash Preview",
    webSearch: false,
  },
];

export const POPULAR_MODEL_IDS = [
  "anthropic/claude-sonnet-4",
  "anthropic/claude-opus-4",
  "openai/gpt-5.4",
  "openai/gpt-4.1",
  "openai/o3",
  "google/gemini-3-flash-preview",
  "google/gemini-2.5-pro-preview",
  "meta-llama/llama-4-maverick",
  "deepseek/deepseek-r1",
];

export const STORAGE_KEYS = {
  API_KEY: "geo-finder-api-key",
  PROMPTS: "geo-finder-prompts",
  RUNS: "geo-finder-runs",
  DEFAULT_MODELS: "geo-finder-default-models",
} as const;
