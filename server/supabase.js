import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

// В этом режиме Express обращается к Data API по HTTPS. Ключ остаётся на сервере.
const path = new URL("./.env.local", import.meta.url);
const enabled =
  process.env.DB_FILE !== ":memory:" &&
  (existsSync(path) || !!process.env.SUPABASE_SECRET_KEY);
function connect() {
  const file = existsSync(path) ? parseEnv(readFileSync(path, "utf8")) : {};
  const url = (process.env.SUPABASE_URL || file.SUPABASE_URL || "")
    .trim()
    .replace(/\/$/, "");
  const key = (
    process.env.SUPABASE_SECRET_KEY ||
    file.SUPABASE_SECRET_KEY ||
    ""
  ).trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url))
    throw new Error(
      "Проверьте SUPABASE_URL в server/.env.local. Нужен адрес https://<project-ref>.supabase.co",
    );
  if (!/^sb_secret_[a-zA-Z0-9_-]{12,}$/.test(key))
    throw new Error(
      "В server/.env.local нужен полный SUPABASE_SECRET_KEY (sb_secret_…).",
    );
  if (file.ADMIN_PASSWORD && !process.env.ADMIN_PASSWORD)
    process.env.ADMIN_PASSWORD = file.ADMIN_PASSWORD;
  return async function rpc(op, payload = {}) {
    let response;
    try {
      response = await fetch(url + "/rest/v1/rpc/apteka_shop", {
        method: "POST",
        headers: { apikey: key, "Content-Type": "application/json" },
        body: JSON.stringify({ op, payload }),
        redirect: "error",
        signal: AbortSignal.timeout(15000),
      });
    } catch (err) {
      throw new Error(
        "Supabase HTTPS недоступен. Проверьте адрес и сеть. " +
          (err.cause?.code || err.name),
        { cause: err },
      );
    }
    const data = await response.json().catch(() => undefined);
    if (!response.ok || data === undefined) {
      const tip =
        response.status === 401
          ? "Проверьте секретный ключ и адрес проекта."
          : response.status === 404
            ? "Выполните server/setup.sql в SQL Editor и проверьте, что Data API включён."
            : response.status === 403
              ? "Проверьте права service_role и повторите server/setup.sql."
              : "Проверьте журнал API Supabase.";
      throw new Error(
        "Supabase HTTP " +
          response.status +
          " " +
          (data?.code || "") +
          " — " +
          tip,
      );
    }
    if (data?.conflict)
      throw Object.assign(new Error(data.conflict), { status: 409 });
    return data;
  };
}
export const rpc = enabled ? connect() : null;
if (process.argv.includes("--check-api")) {
  if (!rpc)
    throw new Error(
      "Создайте server/.env.local по образцу server/.env.example",
    );
  if ((await rpc("ping"))?.ok !== true)
    throw new Error("Проверьте версию server/setup.sql");
  console.info("Supabase HTTPS: ключ принят, функция доступна.");
}
