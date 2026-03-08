import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, ArrowRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setApiKey } from "@/lib/store";

export function SetupPage() {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");
  const [validating, setValidating] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = key.trim();
    if (!trimmed) {
      setError("API key is required");
      return;
    }

    setValidating(true);
    setError("");

    try {
      const res = await fetch("https://openrouter.ai/api/v1/models", {
        headers: { Authorization: `Bearer ${trimmed}` },
      });
      if (!res.ok) throw new Error("Invalid API key");

      setApiKey(trimmed);
      navigate("/");
    } catch {
      setError("Could not validate API key. Check it and try again.");
    } finally {
      setValidating(false);
    }
  }

  return (
    <div className="bg-background flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-4">
          <div className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-lg">
            <Globe className="size-6" />
          </div>
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight">GEO Finder</h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Analyze what AI models recommend for any topic
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="api-key">OpenRouter API Key</Label>
            <Input
              id="api-key"
              type="password"
              placeholder="sk-or-..."
              value={key}
              onChange={(e) => setKey(e.target.value)}
              autoFocus
            />
            {error && <p className="text-destructive text-sm">{error}</p>}
          </div>

          <Button type="submit" disabled={validating}>
            {validating ? "Validating..." : "Get Started"}
            {!validating && <ArrowRight data-icon="inline-end" />}
          </Button>

          <p className="text-muted-foreground text-center text-xs">
            Need a key?{" "}
            <a
              href="https://openrouter.ai/keys"
              target="_blank"
              rel="noopener noreferrer"
              className="text-foreground underline underline-offset-4 transition-colors hover:text-primary"
            >
              Get one at OpenRouter
              <ExternalLink className="mb-0.5 ml-1 inline size-3" />
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}
