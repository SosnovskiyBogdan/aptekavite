import { useCallback, useMemo, useState } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import useMediaQuery from "@mui/material/useMediaQuery";
import { getTheme } from "./theme";
import { ColorModeContext } from "./colorMode";

const STORAGE_KEY = "apteka-color-mode";

// localStorage может быть недоступен — поэтому try/catch
const readSavedMode = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "light" || saved === "dark" ? saved : null;
  } catch {
    return null;
  }
};

export default function ColorModeProvider({ children }) {
  const prefersDark = useMediaQuery("(prefers-color-scheme: dark)");
  const [savedMode, setSavedMode] = useState(readSavedMode);

  // Пока пользователь не выбирал, следуем за системной темой
  const mode = savedMode ?? (prefersDark ? "dark" : "light");

  const toggle = useCallback(() => {
    const next = mode === "dark" ? "light" : "dark";
    setSavedMode(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      return;
    }
  }, [mode]);

  const theme = useMemo(() => getTheme(mode), [mode]);
  const value = useMemo(() => ({ mode, toggle }), [mode, toggle]);

  return (
    <ColorModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}
