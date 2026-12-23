import { createElement as h, Fragment } from "react";
import { useValidation } from "./useValidation";
import { useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import {
  Link,
  Routes,
  Route,
  Navigate,
  NavLink,
  useNavigate,
} from "react-router-dom";
import {
  Paper,
  ThemeProvider,
  createTheme,
  CssBaseline,
  Button,
  IconButton,
  CircularProgress,
  Alert,
  TextField,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import Shop, { Orders } from "./Shop";
import Settings from "@mui/icons-material/SettingsOutlined";
import Cart from "@mui/icons-material/ShoppingCartOutlined";
import Receipt from "@mui/icons-material/ReceiptLongOutlined";
import Moon from "@mui/icons-material/DarkModeOutlined";
import Sun from "@mui/icons-material/LightModeOutlined";
import Box from "@mui/icons-material/Inventory2Outlined";
import Truck from "@mui/icons-material/LocalShippingOutlined";
import Exit from "@mui/icons-material/LogoutRounded";
import { api, message } from "./store";
import { lazy, Suspense } from "react";
// Загружаем формы управления складом только при открытии страницы администратора.
const Registry = lazy(() => import("./Registry"));
function Brand() {
  return h(
    "strong",
    {
      className: "brand",
    },
    h("img", {
      width: "38",
      src: "/favicon.svg",
      alt: "",
    }),
    "Аптека",
  );
}
function Auth({ register, onSubmit, busy, error }) {
  const validation = useValidation();
  return h(
    "main",
    {
      className: "auth",
    },
    h(
      "section",
      {
        className: "art",
      },
      h(Brand, null),
      h(
        "div",
        {
          className: "orbit",
          "aria-hidden": "true",
        },
        h("i", null),
        h("i", null),
        h("i", null),
      ),
      h(
        "div",
        null,
        h("h1", null, "Аптека под", h("br", null), "контролем."),
        h("p", null, "Каталог, корзина и история заказов в одном месте."),
      ),
    ),
    h(
      "form",
      {
        className: "entry",
        noValidate: true,
        onSubmit: (e) => {
          e.preventDefault();
          if (!validation.check(e.currentTarget)) return;
          onSubmit({
            action: register ? "register" : "login",
            ...Object.fromEntries(new FormData(e.currentTarget)),
          });
        },
      },
      h("small", null, "ЛИЧНЫЙ КАБИНЕТ"),
      h("h1", null, register ? "Регистрация" : "Вход в систему"),
      register &&
        h(TextField, {
          label: "Имя",
          name: "name",
          ...validation.bind("name"),
          required: true,
          autoComplete: "name",
          slotProps: {
            htmlInput: {
              maxLength: 60,
            },
          },
        }),
      h(TextField, {
        required: true,
        name: "login",
        autoComplete: "username",
        label: "Логин",
        ...validation.bind(
          "login",
          register ? "3–32 символа, без пробелов" : "",
        ),
      }),
      h(TextField, {
        required: true,
        name: "password",
        type: "password",
        autoComplete: register ? "new-password" : "current-password",
        label: "Пароль",
        ...validation.bind("password", register ? "От 8 символов" : ""),
      }),
      error &&
        h(
          Alert,
          {
            severity: "error",
          },
          message(error),
        ),
      h(
        Button,
        {
          type: "submit",
          size: "large",
          variant: "contained",
          loading: busy,
        },
        register ? "Создать аккаунт" : "Войти",
      ),
      h(
        "center",
        null,
        register ? "Есть аккаунт?" : "Впервые здесь?",
        " ",
        h(
          Link,
          {
            to: register ? "/login" : "/register",
          },
          register ? "Войти" : "Зарегистрироваться",
        ),
      ),
    ),
  );
}
export default function App() {
  const [logoutOpen, setLogoutOpen] = useState(false);
  // При первом рендере восстанавливаем выбранную тему из браузера.
  const [dark, setDark] = useState(
    () => localStorage.getItem("mode") === "dark",
  );
  const mode = dark ? "dark" : "light";
  // createTheme задаёт общие цвета и стили Material UI. Пересоздаём тему только при смене режима.
  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main: dark ? "#74e3be" : "#007960",
          },
          background: {
            default: dark ? "#101d20" : "#f4f7f8",
            paper: dark ? "#192a2e" : "white",
          },
          text: {
            primary: dark ? "#ecf6f7" : "#162f36",
          },
        },
        typography: {
          fontFamily: "Manrope, sans-serif",
          button: {
            textTransform: "none",
            fontWeight: 800,
          },
        },
        shape: {
          borderRadius: 12,
        },
        components: {
          MuiButton: {
            defaultProps: {
              disableElevation: true,
            },
          },
        },
      }),
    [dark, mode],
  );
  // Восстанавливаем пользователя по серверной сессии, в том числе после обновления страницы.
  const { data: user, isLoading, isError, refetch } = api.useSessionQuery();
  const [auth, state] = api.useAuthMutation();
  const dispatch = useDispatch(),
    navigate = useNavigate();
  async function submit(data) {
    const result = await auth(data);
    if (!result.error) {
      // При смене аккаунта удаляем из Redux корзину, заказы и остальные данные предыдущей сессии.
      dispatch(api.util.resetApiState());
      navigate(result.data ? "/" : "/login", {
        replace: true,
      });
    }
  }
  const toggle = h(
    IconButton,
    {
      "aria-label": "Сменить тему",
      title: dark ? "Светлая тема" : "Тёмная тема",
      "aria-pressed": dark,
      onClick: () => {
        // setDark обновляет интерфейс сразу, localStorage сохраняет выбор после перезагрузки.
        localStorage.setItem("mode", dark ? "light" : "dark");
        setDark(!dark);
      },
    },
    dark ? h(Sun, null) : h(Moon, null),
  );
  // ThemeProvider передаёт тему всем вложенным компонентам, включая модальные окна.
  return h(
    ThemeProvider,
    {
      theme: theme,
    },
    // CssBaseline применяет фон и базовые стили темы ко всей странице.
    h(CssBaseline, null),
    isLoading
      ? h(CircularProgress, null)
      : isError
        ? h(
            Button,
            {
              onClick: refetch,
            },
            "Повторить подключение",
          )
        : user
          ? h(
              "div",
              {
                className: "shell",
              },
              h(
                "aside",
                null,
                h(Brand, null),
                h(
                  "nav",
                  null,
                  h(
                    NavLink,
                    {
                      to: "/",
                    },
                    h(Box, null),
                    user.admin ? "Лекарства" : "Каталог",
                  ),
                  user.admin
                    ? h(
                        NavLink,
                        {
                          to: "/suppliers",
                        },
                        h(Truck, null),
                        "Поставщики",
                      )
                    : h(
                        NavLink,
                        {
                          to: "/cart",
                        },
                        h(Cart, null),
                        "Корзина",
                      ),
                  h(
                    NavLink,
                    {
                      to: "/orders",
                    },
                    h(Receipt, null),
                    "Заказы",
                  ),
                  h(
                    NavLink,
                    {
                      to: "/settings",
                    },
                    h(Settings, null),
                    "Настройки",
                  ),
                ),
                h(
                  "footer",
                  null,
                  h(
                    Avatar,
                    {
                      sx: {
                        bgcolor: "#baf6da",
                        color: "#164e43",
                      },
                    },
                    user.name[0],
                  ),
                  h("b", null, user.name),
                ),
              ),
              h(
                Dialog,
                {
                  open: logoutOpen,
                  onClose: () => setLogoutOpen(false),
                  "aria-labelledby": "logout-title",
                },
                h(
                  DialogTitle,
                  {
                    id: "logout-title",
                  },
                  "Выйти из аккаунта?",
                ),
                h(
                  DialogContent,
                  null,
                  "Чтобы снова открыть данные аптеки, потребуется войти в аккаунт.",
                ),
                h(
                  DialogActions,
                  {
                    sx: {
                      p: 2,
                    },
                  },
                  h(
                    Button,
                    {
                      autoFocus: true,
                      onClick: () => setLogoutOpen(false),
                    },
                    "Отмена",
                  ),
                  h(
                    Button,
                    {
                      variant: "contained",
                      onClick: () => {
                        setLogoutOpen(false);
                        submit({
                          action: "logout",
                        });
                      },
                    },
                    "Выйти",
                  ),
                ),
              ),
              h(
                "main",
                {
                  className: "workspace",
                },
                h(
                  Suspense,
                  {
                    fallback: h(CircularProgress, null),
                  },
                  state.error &&
                    h(
                      Alert,
                      {
                        severity: "error",
                      },
                      message(state.error),
                    ),
                  h(
                    Routes,
                    null,
                    h(Route, {
                      path: "/",
                      // Один адрес открывает разные страницы по роли. Доступ к данным отдельно проверяет сервер.
                      element: user.admin
                        ? h(Registry, {
                            key: "m",
                            kind: "medicines",
                          })
                        : h(Shop, {
                            key: "catalog",
                          }),
                    }),
                    user.admin
                      ? h(Route, {
                          path: "/suppliers",
                          element: h(Registry, {
                            key: "s",
                            kind: "suppliers",
                          }),
                        })
                      : h(Route, {
                          path: "/cart",
                          element: h(Shop, {
                            key: "basket",
                            basket: true,
                          }),
                        }),
                    h(Route, {
                      path: "/orders",
                      element: h(Orders, {
                        admin: user.admin,
                      }),
                    }),
                    h(Route, {
                      path: "/settings",
                      element: h(
                        "section",
                        {
                          className: "appear",
                        },
                        h("small", null, "ЛИЧНЫЙ КАБИНЕТ"),
                        h("h1", null, "Настройки"),
                        h(
                          Paper,
                          {
                            variant: "outlined",
                            className: "panel",
                          },
                          h(
                            "header",
                            null,
                            h("h2", null, user.name),
                            h(
                              "span",
                              {
                                className: "badge",
                              },
                              user.admin ? "Администратор" : "Покупатель",
                            ),
                          ),
                          h("p", null, "Логин \xB7 ", user.login),
                          h(
                            "div",
                            {
                              className: "line",
                            },
                            h("b", null, "Тема оформления"),
                            h(
                              "span",
                              null,
                              dark ? "Тёмная" : "Светлая",
                              " ",
                              toggle,
                            ),
                          ),
                          h(
                            "div",
                            {
                              className: "line",
                            },
                            h(
                              Button,
                              {
                                startIcon: h(Exit, null),
                                color: "error",
                                disabled: state.isLoading,
                                onClick: () => setLogoutOpen(true),
                              },
                              "Выйти из аккаунта",
                            ),
                          ),
                        ),
                      ),
                    }),
                    h(Route, {
                      path: "*",
                      element: h(Navigate, {
                        to: "/",
                        replace: true,
                      }),
                    }),
                  ),
                ),
              ),
            )
          : h(
              Fragment,
              null,
              h(
                Routes,
                null,
                ["login", "register"].map((path) =>
                  h(Route, {
                    key: path,
                    path: "/" + path,
                    element: h(Auth, {
                      key: path,
                      register: path === "register",
                      onSubmit: submit,
                      busy: state.isLoading,
                      error: state.error,
                    }),
                  }),
                ),
                h(Route, {
                  path: "*",
                  element: h(Navigate, {
                    to: "/login",
                    replace: true,
                  }),
                }),
              ),
            ),
  );
}
