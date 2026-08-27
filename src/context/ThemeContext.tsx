import React, { createContext, useContext, useEffect, useState } from "react";

export type AppearanceMode = "system" | "light" | "dark";
export type MotionMode = "system" | "reduced";

interface ThemeContextType {
  appearance: AppearanceMode;
  setAppearance: (mode: AppearanceMode) => void;
  motion: MotionMode;
  setMotion: (motion: MotionMode) => void;
  resolvedTheme: "light" | "dark";
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [appearance, setAppearance] = useState<AppearanceMode>(() => {
    const saved = localStorage.getItem("opsflow_appearance");
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
    return "light"; // Default to Option 2: Stripe / GitHub Clean Refined Light Mode
  });

  const [motion, setMotion] = useState<MotionMode>(() => {
    const saved = localStorage.getItem("opsflow_motion");
    if (saved === "system" || saved === "reduced") {
      return saved;
    }
    return "system";
  });

  const [systemDark, setSystemDark] = useState<boolean>(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  // Listen to system theme changes
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  const resolvedTheme: "light" | "dark" =
    appearance === "system" ? (systemDark ? "dark" : "light") : appearance;

  // Apply dark class to documentElement
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("opsflow_appearance", appearance);
  }, [appearance, resolvedTheme]);

  // Apply reduced motion
  useEffect(() => {
    const root = document.documentElement;
    if (motion === "reduced") {
      root.classList.add("reduce-motion");
    } else {
      root.classList.remove("reduce-motion");
    }
    localStorage.setItem("opsflow_motion", motion);
  }, [motion]);

  return (
    <ThemeContext.Provider
      value={{
        appearance,
        setAppearance,
        motion,
        setMotion,
        resolvedTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
