"use client";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const toggle = () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("sf-theme", next); } catch {}
  };
  return (
    <button type="button" onClick={toggle} aria-label="Switch between light and dark theme" className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface">
      <Sun size={18} className="hidden dark:block" />
      <Moon size={18} className="dark:hidden" />
    </button>
  );
}
