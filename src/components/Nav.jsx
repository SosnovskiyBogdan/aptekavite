import { Link, NavLink } from "react-router-dom";
import AppBar from "@mui/material/AppBar";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import Button from "@mui/material/Button";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Chip from "@mui/material/Chip";
import Box from "@mui/material/Box";
import { alpha, styled } from "@mui/material/styles";
import LocalPharmacyIcon from "@mui/icons-material/LocalPharmacy";
import LogoutIcon from "@mui/icons-material/Logout";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import LightModeIcon from "@mui/icons-material/LightMode";
import { useColorMode } from "../theme/colorMode";

// Кнопка MUI с подсветкой активной ссылки (класс active ставит NavLink)
const NavButton = styled(Button)(({ theme }) => ({
  color: "inherit",
  "&.active": {
    backgroundColor: alpha(theme.palette.common.white, 0.22),
  },
}));

export default function Nav({ currentUser, onLogout }) {
  const { mode, toggle } = useColorMode();

  return (
    <AppBar>
      <Toolbar sx={{ gap: 1 }}>
        <Typography
          variant="h6"
          component={Link}
          to="/"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            color: "inherit",
            textDecoration: "none",
            mr: 2,
          }}
        >
          <LocalPharmacyIcon />
          Аптека
        </Typography>

        {currentUser && (
          <>
            <NavButton component={NavLink} to="/" end>
              Лекарства
            </NavButton>
            <NavButton component={NavLink} to="/suppliers">
              Поставщики
            </NavButton>
          </>
        )}

        <Box sx={{ flexGrow: 1 }} />

        <Tooltip title={mode === "dark" ? "Светлая тема" : "Тёмная тема"}>
          <IconButton
            color="inherit"
            onClick={toggle}
            aria-label="Переключить тему"
          >
            {mode === "dark" ? <LightModeIcon /> : <DarkModeIcon />}
          </IconButton>
        </Tooltip>

        {currentUser ? (
          <>
            <Chip
              label={`Здравствуйте, ${currentUser.name}`}
              sx={{
                color: "inherit",
                bgcolor: (theme) => alpha(theme.palette.common.white, 0.2),
                display: { xs: "none", sm: "inline-flex" },
              }}
            />
            <Button
              color="inherit"
              variant="outlined"
              startIcon={<LogoutIcon />}
              onClick={onLogout}
            >
              Выйти
            </Button>
          </>
        ) : (
          <>
            <NavButton component={NavLink} to="/login">
              Войти
            </NavButton>
            <Button
              color="inherit"
              variant="outlined"
              component={NavLink}
              to="/register"
            >
              Регистрация
            </Button>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}
