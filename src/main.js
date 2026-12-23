import { createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import { store } from "./store";
import App from "./App";
import "@fontsource/manrope/cyrillic-500.css";
import "@fontsource/manrope/cyrillic-800.css";
import "@fontsource/manrope/latin-500.css";
import "@fontsource/manrope/latin-800.css";
import "./style.css";
// Provider открывает компонентам доступ к Redux, BrowserRouter связывает страницы с адресной строкой.
createRoot(document.getElementById("root")).render(
  h(
    Provider,
    {
      store: store,
    },
    h(BrowserRouter, null, h(App, null)),
  ),
);
