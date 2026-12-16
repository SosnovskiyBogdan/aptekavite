import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import LoginIcon from "@mui/icons-material/Login";
import { loginUser, clearAuthError, selectAuthError } from "../store/authSlice";
import ErrorMessage from "../components/ErrorMessage";
import { LoadingButton } from "../components/Loading";

export default function LoginPage() {
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");

  const dispatch = useDispatch();
  const error = useSelector(selectAuthError);
  const navigate = useNavigate();

  // Сбрасываем ошибку, оставшуюся от другой страницы
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleSubmit = (event) => {
    event.preventDefault();

    // unwrap превращает результат thunk'а в Promise: успех — переход, ошибка уже лежит в state
    dispatch(loginUser({ login, password }))
      .unwrap()
      .then(() => navigate("/"))
      .catch(() => {});
  };

  return (
    <Paper sx={{ maxWidth: 420, mx: "auto", mt: 4, p: 4 }}>
      <Typography variant="h5" component="h1" gutterBottom>
        Авторизация
      </Typography>
      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            label="Логин"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            autoComplete="username"
            required
          />
          <TextField
            label="Пароль"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
          <ErrorMessage message={error} />
          <LoadingButton
            type="submit"
            variant="contained"
            size="large"
            startIcon={<LoginIcon />}
          >
            Войти
          </LoadingButton>
          <Typography variant="body2" align="center" color="text.secondary">
            Нет аккаунта?{" "}
            <Link component={RouterLink} to="/register">
              Зарегистрироваться
            </Link>
          </Typography>
        </Stack>
      </Box>
    </Paper>
  );
}
