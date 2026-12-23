import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// В разработке и при предпросмотре подключаем тот же Express API, что и в готовой сборке.
async function mount(server) {
  // Загружаем API через Node из корня проекта, вне временной сборки конфигурации Vite.
  const entry = pathToFileURL(resolve(server.config.root, "server/api.js"));
  const { default: api } = await import(entry.href);
  const { default: express } = await import("express");
  server.middlewares.use(express().use("/api", api));
}
export default defineConfig({
  plugins: [
    react(),
    { name: "pharmacy", configureServer: mount, configurePreviewServer: mount },
  ],
  server: {
    fs: {
      // Не отдаём браузеру серверные файлы, локальную базу и секреты.
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/*.sqlite*",
        "**/server/**",
      ],
    },
    watch: { ignored: ["**/*.sqlite*"] },
  },
});
