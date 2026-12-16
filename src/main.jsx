import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/700.css";
import "@fontsource/manrope/800.css";
import { store } from "./store/index.js";
import ColorModeProvider from "./theme/ColorModeProvider.jsx";
import App from "./App.jsx";

// Redux (Provider), роутер (BrowserRouter) и тема MUI (ColorModeProvider) оборачивают всё приложение
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <ColorModeProvider>
          <App />
        </ColorModeProvider>
      </BrowserRouter>
    </Provider>
  </StrictMode>,
);
