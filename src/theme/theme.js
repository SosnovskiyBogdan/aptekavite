import { alpha, createTheme } from "@mui/material/styles";

// Цвета светлой и тёмной версий темы
const palettes = {
  light: {
    primary: {
      main: "#0d9488",
      light: "#2dd4bf",
      dark: "#0f766e",
      contrastText: "#ffffff",
    },
    secondary: { main: "#ea580c" },
    background: { default: "#eef7f5", paper: "#ffffff" },
    text: { primary: "#12302d", secondary: "#4f6b66" },
    divider: "rgba(13, 148, 136, 0.18)",
  },
  dark: {
    primary: {
      main: "#2dd4bf",
      light: "#5eead4",
      dark: "#14b8a6",
      contrastText: "#06201d",
    },
    secondary: { main: "#fb923c" },
    background: { default: "#0a1716", paper: "#10231f" },
    text: { primary: "#e6f4f1", secondary: "#9bb8b2" },
    divider: "rgba(45, 212, 191, 0.18)",
  },
};

export const getTheme = (mode) => {
  const palette = palettes[mode];

  return createTheme({
    palette: { mode, ...palette },

    shape: { borderRadius: 14 },

    typography: {
      fontFamily: '"Manrope", "Segoe UI", system-ui, sans-serif',
      h4: { fontWeight: 800, letterSpacing: "-0.02em" },
      h5: { fontWeight: 800 },
      h6: { fontWeight: 800 },
      button: { textTransform: "none", fontWeight: 700 },
    },

    // Свои стили и значения по умолчанию для конкретных компонентов MUI
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            minHeight: "100vh",
            backgroundAttachment: "fixed",
            backgroundImage: `radial-gradient(1100px 480px at 90% -10%, ${alpha(
              palette.primary.main,
              mode === "dark" ? 0.18 : 0.2,
            )}, transparent), radial-gradient(900px 420px at -10% 110%, ${alpha(
              palette.secondary.main,
              0.12,
            )}, transparent)`,
          },
        },
      },

      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 999, paddingInline: 20 },
          sizeSmall: { paddingInline: 14 },
          // Градиент у залитой основной кнопки
          containedPrimary: ({ theme }) => ({
            backgroundImage: `linear-gradient(135deg, ${theme.palette.primary.light}, ${theme.palette.primary.main} 55%, ${theme.palette.primary.dark})`,
            "&:hover": { filter: "brightness(1.07)" },
            // У заблокированной кнопки градиента нет
            "&.Mui-disabled": { backgroundImage: "none" },
          }),
        },
      },

      MuiPaper: {
        styleOverrides: {
          root: ({ theme }) => ({
            // В тёмной теме MUI подмешивает светлый градиент — отключаем
            backgroundImage: "none",
            border: `1px solid ${theme.palette.divider}`,
          }),
        },
      },

      MuiAppBar: {
        defaultProps: { position: "sticky", elevation: 0 },
        styleOverrides: {
          root: ({ theme }) => ({
            border: "none",
            borderRadius: 0,
            backgroundImage: `linear-gradient(120deg, ${theme.palette.primary.dark}, ${theme.palette.primary.main})`,
          }),
        },
      },

      MuiTextField: { defaultProps: { size: "small", fullWidth: true } },
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: 12,
            backgroundColor: alpha(theme.palette.background.paper, 0.7),
          }),
        },
      },

      MuiTableCell: {
        styleOverrides: {
          root: ({ theme }) => ({ borderColor: theme.palette.divider }),
          head: ({ theme }) => ({
            fontWeight: 800,
            color: theme.palette.text.primary,
            backgroundColor: alpha(
              theme.palette.primary.main,
              theme.palette.mode === "dark" ? 0.2 : 0.1,
            ),
            borderBottom: `2px solid ${alpha(theme.palette.primary.main, 0.4)}`,
          }),
        },
      },
      MuiTableRow: {
        styleOverrides: {
          root: ({ theme }) => ({
            "&.MuiTableRow-hover:hover": {
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
            },
            "&:last-child td, &:last-child th": { borderBottom: 0 },
          }),
        },
      },

      MuiAlert: {
        styleOverrides: { root: { borderRadius: 12, alignItems: "center" } },
      },
      MuiChip: { styleOverrides: { root: { fontWeight: 700 } } },
    },
  });
};
