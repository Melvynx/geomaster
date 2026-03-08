export type ModelConfig = {
  id: string;
  name: string;
  webSearch: boolean;
};

export type PromptConfig = {
  id: string;
  query: string;
  models: ModelConfig[];
  runsPerModel: number;
  createdAt: string;
  updatedAt: string;
};

export type Recommendation = {
  rank: number;
  name: string;
  description: string;
};

export type ModelCallResult = {
  modelId: string;
  modelName: string;
  webSearch: boolean;
  iteration: number;
  recommendations: Recommendation[];
  rawResponse: string;
};

export type RankedItem = {
  name: string;
  score: number;
  mentions: number;
  bestRank: number;
  modelBreakdown: Record<string, number[]>;
};

export type AnalysisRun = {
  id: string;
  promptId: string;
  status: "running" | "completed" | "failed";
  startedAt: string;
  completedAt?: string;
  results: ModelCallResult[];
  rankings: RankedItem[];
  totalCalls: number;
  completedCalls: number;
  query: string;
};

export type OpenRouterModel = {
  id: string;
  name: string;
  description?: string;
  pricing?: {
    prompt: string;
    completion: string;
  };
  context_length?: number;
};
