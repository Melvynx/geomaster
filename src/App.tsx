import { BrowserRouter, Routes, Route } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppLayout } from "@/components/layout";
import { SetupPage } from "@/pages/setup";
import { PromptsPage } from "@/pages/prompts";
import { PromptFormPage } from "@/pages/prompt-form";
import { PromptDetailPage } from "@/pages/prompt-detail";
import { RunResultPage } from "@/pages/run-result";
import { HistoryPage } from "@/pages/history";
import { SettingsPage } from "@/pages/settings";

export default function App() {
  return (
    <BrowserRouter>
      <TooltipProvider>
        <Routes>
          <Route path="/setup" element={<SetupPage />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<PromptsPage />} />
            <Route path="/prompts/new" element={<PromptFormPage />} />
            <Route path="/prompts/:id" element={<PromptDetailPage />} />
            <Route path="/prompts/:id/edit" element={<PromptFormPage />} />
            <Route
              path="/prompts/:id/run/:runId"
              element={<RunResultPage />}
            />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Routes>
      </TooltipProvider>
    </BrowserRouter>
  );
}
