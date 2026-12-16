import { useSelector } from "react-redux";
import Backdrop from "@mui/material/Backdrop";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { selectIsAuthLoading } from "../store/authSlice";

// Большой спиннер с подписью; small — маленький кружок для кнопки
export function Spinner({ small = false }) {
  if (small) {
    return <CircularProgress size={16} color="inherit" aria-label="Загрузка" />;
  }

  return (
    <>
      <CircularProgress size={48} />
      <Typography variant="body2" color="inherit">
        Загрузка...
      </Typography>
    </>
  );
}

// Пока loading — спиннер вместо иконки, кнопка заблокирована от повторных нажатий
export function LoadingButton({
  loading = false,
  disabled,
  startIcon,
  children,
  ...rest
}) {
  return (
    <Button
      disabled={loading || disabled}
      aria-busy={loading}
      startIcon={loading ? <Spinner small /> : startIcon}
      {...rest}
    >
      {children}
    </Button>
  );
}

// Спиннер поверх блока; без children — просто блок со спиннером
export function LoadingBlock({ loading, children }) {
  return (
    <Box sx={{ position: "relative", minHeight: 160 }} aria-busy={loading}>
      {children}
      {loading && (
        <Box
          role="status"
          sx={(theme) => ({
            position: "absolute",
            inset: 0,
            zIndex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 1.5,
            borderRadius: `${theme.shape.borderRadius}px`,
            backgroundColor: alpha(theme.palette.background.paper, 0.75),
            color: "text.primary",
          })}
        >
          <Spinner />
        </Box>
      )}
    </Box>
  );
}

// Окно загрузки на весь экран (вход и регистрация).
// Ошибок не читает: pending сбрасывает error, rejected выключает спиннер — конфликта нет
export function LoadingOverlay() {
  const isLoading = useSelector(selectIsAuthLoading);

  return (
    <Backdrop
      open={isLoading}
      role="status"
      aria-live="polite"
      sx={(theme) => ({
        zIndex: theme.zIndex.modal + 1,
        color: "#fff",
        flexDirection: "column",
        gap: 2,
        backdropFilter: "blur(2px)",
      })}
    >
      <Spinner />
    </Backdrop>
  );
}
