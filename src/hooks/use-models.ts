import { useState, useEffect, useCallback } from "react";
import type { OpenRouterModel } from "@/lib/types";
import { getApiKey } from "@/lib/store";

export function useModels() {
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchModels = useCallback(async () => {
    const apiKey = getApiKey();
    if (!apiKey) {
      setError("No API key configured");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("https://openrouter.ai/api/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });

      if (!res.ok) throw new Error(`Failed to fetch models: ${res.status}`);

      const data = (await res.json()) as { data: OpenRouterModel[] };
      setModels(
        data.data
          .filter((m) => m.name && m.id)
          .sort((a, b) => a.name.localeCompare(b.name))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch models");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchModels();
  }, [fetchModels]);

  return { models, loading, error, refetch: fetchModels };
}
