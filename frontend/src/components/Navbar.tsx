import { Link, useLocation } from "react-router-dom";
import { Moon, Sun, ScrollText } from "lucide-react";
import { useTheme } from "../hooks/useTheme";
import { cn } from "../lib/utils";

const NAV_LINKS = [
  { to: "/predict", label: "New assessment" },
  { to: "/history", label: "History" },
  { to: "/model", label: "Model" },
];

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 dark:border-paper/10 bg-paper/85 dark:bg-ink/85 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <ScrollText className="h-5 w-5 text-ledger" />
          <span className="font-display text-lg font-medium tracking-tight">
            Ledger<span className="text-ledger">.</span>
          </span>
        </Link>

        <nav className="hidden sm:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={cn(
                "px-3.5 py-2 rounded-full text-sm font-medium transition-colors",
                location.pathname === link.to
                  ? "bg-ink text-paper dark:bg-paper dark:text-ink"
                  : "text-ink-mute hover:text-ink dark:hover:text-paper"
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <button
          onClick={toggleTheme}
          aria-label="Toggle dark mode"
          className="h-10 w-10 grid place-items-center rounded-full border border-ink/15 dark:border-paper/15 text-ink dark:text-paper hover:bg-ink/5 dark:hover:bg-paper/10 transition-colors"
        >
          {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  );
}
