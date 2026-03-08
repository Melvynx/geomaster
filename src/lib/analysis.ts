import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateText, generateObject } from "ai";
import { z } from "zod";
import type {
  PromptConfig,
  AnalysisRun,
  ModelCallResult,
  RankedItem,
} from "./types";
import { getRunsForPrompt } from "./store";

const PARSER_MODEL = "google/gemini-3.1-flash-lite-preview";

const recommendationSchema = z.object({
  recommendations: z.array(
    z.object({
      rank: z.number(),
      name: z.string(),
      description: z.string(),
    })
  ),
});

const deduplicationSchema = z.object({
  mapping: z.array(
    z.object({
      original: z.string(),
      canonical: z.string(),
    })
  ),
});

function collectKnownNames(promptId: string): string[] {
  const previousRuns = getRunsForPrompt(promptId);
  const names = new Set<string>();
  for (const run of previousRuns) {
    for (const item of run.rankings) {
      names.add(item.name);
    }
  }
  return Array.from(names);
}

/**
 * Deterministic dedup: strips parenthetical suffixes, merges substring
 * matches, and picks the shortest canonical form.
 * Runs AFTER the LLM dedup as a hard safety net.
 */
function deterministicDedup(results: ModelCallResult[]): void {
  const allNames = [
    ...new Set(
      results.flatMap((r) => r.recommendations.map((rec) => rec.name))
    ),
  ];

  // Build canonical map
  // Key: normalized form → canonical display name (shortest variant)
  const normalizedGroups = new Map<string, string>();

  function normalize(name: string): string {
    return name
      .replace(/\s*\(.*?\)/g, "") // strip parentheticals
      .replace(/\s+/g, " ")
      .trim()
      .toLowerCase();
  }

  // Sort shortest first so the canonical is always the cleanest/shortest
  const sorted = [...allNames].sort((a, b) => a.length - b.length);

  for (const name of sorted) {
    const norm = normalize(name);

    // Check if this normalized form matches any existing group
    let foundGroup: string | null = null;
    for (const [groupNorm, _groupCanonical] of normalizedGroups) {
      if (
        norm === groupNorm ||
        norm.includes(groupNorm) ||
        groupNorm.includes(norm)
      ) {
        foundGroup = groupNorm;
        break;
      }
    }

    if (foundGroup) {
      // Already have a shorter canonical — keep it
    } else {
      // New group
      normalizedGroups.set(norm, name);
    }
  }

  // Build final mapping: original name → canonical
  const nameMap = new Map<string, string>();
  for (const name of allNames) {
    const norm = normalize(name);
    for (const [groupNorm, canonical] of normalizedGroups) {
      if (
        norm === groupNorm ||
        norm.includes(groupNorm) ||
        groupNorm.includes(norm)
      ) {
        nameMap.set(name, canonical);
        break;
      }
    }
  }

  for (const result of results) {
    for (const rec of result.recommendations) {
      rec.name = nameMap.get(rec.name) ?? rec.name;
    }
  }
}

export async function runAnalysis(
  prompt: PromptConfig,
  apiKey: string,
  onProgress: (
    completed: number,
    total: number,
    results: ModelCallResult[]
  ) => void
): Promise<AnalysisRun> {
  const openrouter = createOpenRouter({ apiKey });
  const totalCalls = prompt.models.length * prompt.runsPerModel;
  let completed = 0;
  const results: ModelCallResult[] = [];
  const startedAt = new Date().toISOString();

  const knownNames = collectKnownNames(prompt.id);

  const calls = prompt.models.flatMap((model) =>
    Array.from({ length: prompt.runsPerModel }, (_, i) => ({
      model,
      iteration: i + 1,
    }))
  );

  const queryPrompt = `For the following query, provide your top 5 recommendations ranked from best (#1) to good (#5). Be specific - use actual product, service, tool, or brand names. For each recommendation, explain briefly why you recommend it.

Query: ${prompt.query}`;

  const knownNamesHint =
    knownNames.length > 0
      ? `\n\nIMPORTANT: These are known canonical names from previous analyses. If any extracted item refers to the same product/service, you MUST reuse the exact name from this list instead of creating a variant:\n${knownNames.map((n) => `- ${n}`).join("\n")}`
      : "";

  // Step 1 + 2: Query each model, then parse with Flash Lite
  await Promise.allSettled(
    calls.map(async ({ model, iteration }) => {
      const modelId = model.webSearch ? `${model.id}:online` : model.id;
      try {
        const { text: rawResponse } = await generateText({
          model: openrouter(modelId),
          prompt: queryPrompt,
        });

        const parsed = await generateObject({
          model: openrouter(PARSER_MODEL),
          schema: recommendationSchema,
          prompt: `Extract the top 5 ranked recommendations from this text. For each, extract the rank (1-5), the name of the product/service/tool (use the shortest common brand name, e.g. "SendGrid" not "SendGrid (Twilio)", "AWS SES" not "Amazon SES (Simple Email Service)"), and a short description.${knownNamesHint}

Text to parse:
${rawResponse}`,
        });

        results.push({
          modelId: model.id,
          modelName: model.name,
          webSearch: model.webSearch,
          iteration,
          recommendations: parsed.object.recommendations.slice(0, 5),
          rawResponse,
        });
      } catch (err) {
        results.push({
          modelId: model.id,
          modelName: model.name,
          webSearch: model.webSearch,
          iteration,
          recommendations: [],
          rawResponse: `Error: ${err instanceof Error ? err.message : String(err)}`,
        });
      }
      completed++;
      onProgress(completed, totalCalls, [...results]);
    })
  );

  // Step 3: LLM dedup pass
  const allNames = [
    ...new Set(
      results.flatMap((r) => r.recommendations.map((rec) => rec.name))
    ),
  ];

  if (allNames.length > 1) {
    try {
      const dedup = await generateObject({
        model: openrouter(PARSER_MODEL),
        schema: deduplicationSchema,
        prompt: `You are given a list of product/service/tool names extracted from multiple AI model responses. Many of these refer to the SAME product but with slightly different names (e.g. "SendGrid" vs "SendGrid (Twilio)", "AWS SES" vs "Amazon SES", "Mailchimp" vs "Mailchimp (Intuit)").

For EACH name in the list, provide a mapping to its canonical (shortest, most recognized) form. If two names refer to the same product, they MUST map to the same canonical name. If a name is already canonical, map it to itself.

${knownNames.length > 0 ? `Previously established canonical names (prefer these when applicable):\n${knownNames.map((n) => `- ${n}`).join("\n")}\n\n` : ""}Names to deduplicate:
${allNames.map((n) => `- ${n}`).join("\n")}`,
      });

      const nameMap = new Map<string, string>();
      for (const { original, canonical } of dedup.object.mapping) {
        nameMap.set(original, canonical);
      }

      for (const result of results) {
        for (const rec of result.recommendations) {
          rec.name = nameMap.get(rec.name) ?? rec.name;
        }
      }
    } catch {
      // LLM dedup failed — deterministic pass below will still catch obvious dupes
    }
  }

  // Step 4: Deterministic dedup — hard safety net
  deterministicDedup(results);

  const rankings = calculateRankings(results);

  return {
    id: crypto.randomUUID(),
    promptId: prompt.id,
    status: "completed",
    startedAt,
    completedAt: new Date().toISOString(),
    results,
    rankings,
    totalCalls,
    completedCalls: completed,
    query: prompt.query,
  };
}

function calculateRankings(results: ModelCallResult[]): RankedItem[] {
  const scoreMap = new Map<
    string,
    {
      score: number;
      mentions: number;
      bestRank: number;
      modelBreakdown: Record<string, number[]>;
    }
  >();

  for (const result of results) {
    for (const rec of result.recommendations) {
      const name = rec.name.trim();
      if (!name) continue;

      const existing = scoreMap.get(name) || {
        score: 0,
        mentions: 0,
        bestRank: 6,
        modelBreakdown: {},
      };

      const points = 6 - rec.rank;
      existing.score += points;
      existing.mentions += 1;
      existing.bestRank = Math.min(existing.bestRank, rec.rank);

      const modelKey = result.webSearch
        ? `${result.modelId}:online`
        : result.modelId;
      if (!existing.modelBreakdown[modelKey]) {
        existing.modelBreakdown[modelKey] = [];
      }
      existing.modelBreakdown[modelKey].push(rec.rank);
      scoreMap.set(name, existing);
    }
  }

  return Array.from(scoreMap.entries())
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.score - a.score);
}
