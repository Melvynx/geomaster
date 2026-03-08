import { useState, useMemo } from "react";
import { Check, ChevronsUpDown, X, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useModels } from "@/hooks/use-models";
import { POPULAR_MODEL_IDS } from "@/lib/constants";
import type { ModelConfig, OpenRouterModel } from "@/lib/types";

type ModelComboboxProps = {
  selected: ModelConfig[];
  onChange: (models: ModelConfig[]) => void;
};

export function ModelCombobox({ selected, onChange }: ModelComboboxProps) {
  const [open, setOpen] = useState(false);
  const { models, loading } = useModels();

  const selectedIds = useMemo(
    () => new Set(selected.map((m) => m.id)),
    [selected]
  );

  const { popular, others } = useMemo(() => {
    const popularSet = new Set(POPULAR_MODEL_IDS);
    const pop: OpenRouterModel[] = [];
    const oth: OpenRouterModel[] = [];
    for (const m of models) {
      if (popularSet.has(m.id)) pop.push(m);
      else oth.push(m);
    }
    pop.sort(
      (a, b) =>
        POPULAR_MODEL_IDS.indexOf(a.id) - POPULAR_MODEL_IDS.indexOf(b.id)
    );
    return { popular: pop, others: oth };
  }, [models]);

  function toggleModel(model: OpenRouterModel) {
    if (selectedIds.has(model.id)) {
      onChange(selected.filter((m) => m.id !== model.id));
    } else {
      onChange([
        ...selected,
        { id: model.id, name: model.name, webSearch: false },
      ]);
    }
  }

  function removeModel(id: string) {
    onChange(selected.filter((m) => m.id !== id));
  }

  function toggleWebSearch(id: string) {
    onChange(
      selected.map((m) =>
        m.id === id ? { ...m, webSearch: !m.webSearch } : m
      )
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="justify-between"
          >
            {selected.length > 0
              ? `${selected.length} model${selected.length > 1 ? "s" : ""} selected`
              : "Select models..."}
            <ChevronsUpDown className="opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          <Command>
            <CommandInput
              placeholder={loading ? "Loading models..." : "Search models..."}
            />
            <CommandList>
              <CommandEmpty>
                {loading ? "Loading..." : "No models found."}
              </CommandEmpty>
              {popular.length > 0 && (
                <CommandGroup heading="Popular">
                  {popular.map((model) => (
                    <CommandItem
                      key={model.id}
                      value={model.id}
                      onSelect={() => toggleModel(model)}
                    >
                      <Check
                        className={cn(
                          "mr-2",
                          selectedIds.has(model.id)
                            ? "opacity-100"
                            : "opacity-0"
                        )}
                      />
                      <span className="truncate">{model.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {others.length > 0 && (
                <CommandGroup heading="All Models">
                  {others.map((model) => (
                    <CommandItem
                      key={model.id}
                      value={`${model.id} ${model.name}`}
                      onSelect={() => toggleModel(model)}
                    >
                      <Check
                        className={cn(
                          "mr-2",
                          selectedIds.has(model.id)
                            ? "opacity-100"
                            : "opacity-0"
                        )}
                      />
                      <span className="truncate">{model.name}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selected.map((model) => (
            <Badge
              key={model.id}
              variant="secondary"
              className="flex items-center gap-1.5 pr-1"
            >
              <span className="max-w-[200px] truncate text-xs">
                {model.name}
              </span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={() => toggleWebSearch(model.id)}
                    className={cn(
                      "rounded p-0.5 transition-colors",
                      model.webSearch
                        ? "bg-primary/20 text-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Globe className="size-3" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {model.webSearch
                    ? "Web search enabled"
                    : "Enable web search"}
                </TooltipContent>
              </Tooltip>
              <button
                type="button"
                onClick={() => removeModel(model.id)}
                className="text-muted-foreground hover:text-foreground rounded p-0.5 transition-colors"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
