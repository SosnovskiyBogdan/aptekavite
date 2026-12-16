import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import Box from "@mui/material/Box";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import {
  registerUser,
  clearAuthError,
  selectAuthError,
} from "../store/authSlice";
import ErrorMessage from "../components/ErrorMessage";
import { LoadingButton } from "../components/Loading";

export default function RegisterPage() {
  const [name, setName] = useState("");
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

    dispatch(registerUser({ login, password, name }))
      .unwrap()
      .then(() => navigate("/login"))
      .catch(() => {});
  };

  return (
    <Paper sx={{ maxWidth: 420, mx: "auto", mt: 4, p: 4 }}>
      <Typography variant="h5" component="h1" gutterBottom>
        Регистрация
      </Typography>
      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          <TextField
            label="Имя"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
          />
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
            autoComplete="new-password"
            required
          />
          <ErrorMessage message={error} />
          <LoadingButton
            type="submit"
            variant="contained"
            size="large"
            startIcon={<PersonAddIcon />}
          >
            Зарегистрироваться
          </LoadingButton>
          <Typography variant="body2" align="center" color="text.secondary">
            Уже есть аккаунт?{" "}
            <Link component={RouterLink} to="/login">
              Войти
            </Link>
          </Typography>
        </Stack>
      </Box>
    </Paper>
  );
}
