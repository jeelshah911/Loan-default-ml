import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { ToastProvider } from "./components/ui/toast";
import { Landing } from "./pages/Landing";
import { PredictForm } from "./pages/PredictForm";
import { Result } from "./pages/Result";
import { History } from "./pages/History";
import { ModelPage } from "./pages/ModelPage";

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <div className="min-h-screen flex flex-col">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/predict" element={<PredictForm />} />
              <Route path="/result" element={<Result />} />
              <Route path="/history" element={<History />} />
              <Route path="/model" element={<ModelPage />} />
            </Routes>
          </main>
          <footer className="border-t border-ink/10 dark:border-paper/10 py-6">
            <div className="mx-auto max-w-6xl px-6 text-xs text-ink-mute flex flex-wrap items-center justify-between gap-2">
              <span>Ledger &middot; AI Loan Default Predictor</span>
              <span className="font-mono">For portfolio &amp; demonstration purposes only -- not a credit decision.</span>
            </div>
          </footer>
        </div>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
