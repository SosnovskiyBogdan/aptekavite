import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { DatabaseSync } from "node:sqlite";
import { Pool } from "pg";

// Считаем путь от файла модуля, даже если Node запущен из другой папки.
const serverDir = dirname(fileURLToPath(import.meta.url));
const root = dirname(serverDir);
const testing = process.env.DB_FILE === ":memory:";
const emulate = testing && process.env.TEST_POSTGRES === "1";

function settings() {
  const paths = [join(serverDir, ".env"), join(root, ".env")];
  // Если в server/.env остался пустой шаблон, проверяем и файл в корне.
  const hasSettings = (path) => {
    if (!existsSync(path)) return false;
    const values = parseEnv(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
    return [
      values.SUPABASE_DB_HOST,
      values.SUPABASE_DB_URL,
      values.DB_MODE,
    ].some((v) => v?.trim());
  };
  const file = paths.find(hasSettings) || paths.find((p) => existsSync(p));
  const text = file ? readFileSync(file, "utf8") : "";
  const env = parseEnv(text.replace(/^\uFEFF/, ""));
  console.info(
    "[БД] Файл настроек:",
    file || "не найден. Ожидается " + paths[0],
  );
  if (paths.every((p) => existsSync(p)))
    console.info(
      "[БД] Найдены два файла .env. Используется только указанный выше.",
    );
  if (!file && paths.some((p) => existsSync(p + ".txt")))
    throw new Error(
      "Найден .env.txt. Переименуйте файл в .env без расширения .txt.",
    );
  if (text.includes("\0")) throw new Error("Сохраните .env в кодировке UTF-8.");
  // Непустые переменные процесса имеют приоритет. Пустая переменная не скрывает значение из файла.
  const get = (key) => process.env[key] || env[key] || "";
  if (get("ADMIN_PASSWORD")) process.env.ADMIN_PASSWORD = get("ADMIN_PASSWORD");
  const mode = get("DB_MODE").trim().toLowerCase() || "supabase";
  if (mode === "sqlite") return null;
  if (mode !== "supabase")
    throw new Error("Допустимы DB_MODE=supabase или DB_MODE=sqlite.");
  const host = get("SUPABASE_DB_HOST").trim();
  const password = get("SUPABASE_DB_PASSWORD");
  const user = get("SUPABASE_DB_USER").trim() || "postgres";
  const uri = get("SUPABASE_DB_URL").trim();
  // Показываем только наличие параметров, чтобы пароль не попал в журнал.
  console.info(
    "[БД] HOST:",
    host ? "задан" : "пусто",
    "| PASSWORD:",
    password ? "задан" : "пусто",
    "| URL:",
    uri ? "задан" : "пусто",
  );
  let config;
  if (host) {
    if (!/^[a-z0-9.-]+$/i.test(host))
      throw new Error(
        "В SUPABASE_DB_HOST укажите только имя сервера без протокола и порта.",
      );
    if (!password)
      throw new Error(
        "Не задан SUPABASE_DB_PASSWORD. Нужен пароль базы PostgreSQL.",
      );
    config = { host, user, password, port: 5432, database: "postgres" };
    console.info(
      "[БД] Используются отдельные параметры подключения, порт 5432.",
    );
  } else if (uri) {
    // Принимаем и прежний формат. Не выводим URI в ошибках, он содержит пароль.
    try {
      const u = new URL(uri);
      if (
        !["postgres:", "postgresql:"].includes(u.protocol) ||
        !u.hostname ||
        !u.password ||
        !u.username ||
        u.hash ||
        u.search ||
        u.pathname !== "/postgres" ||
        /\[YOUR[^\]]*\]/i.test(decodeURIComponent(u.password))
      )
        throw new Error();
      config = {
        host: u.hostname,
        user: decodeURIComponent(u.username),
        password: decodeURIComponent(u.password),
        database: "postgres",
        port: Number(u.port || 5432),
      };
    } catch {
      throw new Error(
        "Проверьте SUPABASE_DB_URL или задайте отдельно SUPABASE_DB_HOST, SUPABASE_DB_USER и SUPABASE_DB_PASSWORD.",
      );
    }
    console.info("[БД] Используется SUPABASE_DB_URL.");
  } else
    throw new Error(
      file
        ? "В настройках нет SUPABASE_DB_HOST или SUPABASE_DB_URL. Проверьте имена и значения в " +
            file
        : "Создайте файл " +
            paths[0] +
            " в текущем рабочем окружении. Файл .env.example не загружается.",
    );
  const cert = get("SUPABASE_CA_FILE").trim();
  const ca = cert ? readFileSync(resolve(root, cert), "utf8") : undefined;
  return {
    ...config,
    max: 4,
    connectionTimeoutMillis: 10000,
    ssl: { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
  };
}

function explain(error) {
  const code = error.code || error.errors?.[0]?.code;
  const tips = {
    "28P01": "Проверьте логин и пароль базы данных в Supabase.",
    42501: "Недостаточно прав для создания схемы apteka или таблиц.",
    ENOTFOUND:
      "Проверьте имя хоста и DNS. Для Direct проверьте доступность IPv6.",
    ENETUNREACH: "Сеть недоступна. Для сети IPv4 используйте Session pooler.",
    EHOSTUNREACH:
      "Нет маршрута до сервера. Проверьте IPv6 или используйте Session pooler.",
    ECONNREFUSED:
      "Сервер отклонил соединение. Проверьте адрес, порт и статус проекта.",
    ETIMEDOUT:
      "Превышено время ожидания. Проверьте сеть и доступность порта 5432.",
  };
  const hint =
    tips[code] ||
    (/CERT|SELF_SIGNED|VERIFY/.test(code)
      ? "Проверьте сертификат проекта и SUPABASE_CA_FILE."
      : /timeout/i.test(error.message)
        ? "Истекло время подключения. Проверьте сеть и порт."
        : "Проверьте адрес, пользователя, пароль и статус проекта Supabase.");
  return new Error(
    "[БД] PostgreSQL (" +
      (code || "подключение") +
      "). " +
      hint +
      " Переход на SQLite отключён.",
  );
}

// Тесты изолированы от реальных баз и файлов .env.
const config = testing ? null : settings();
const postgres = !!config || emulate;
let pool, local;
if (config) {
  pool = new Pool(config);
  pool.on("error", (err) => console.error(explain(err).message));
} else if (emulate) {
  const { PGlite } = await import("@electric-sql/pglite");
  local = new PGlite();
} else
  local = new DatabaseSync(
    process.env.DB_FILE || join(serverDir, "shop.sqlite"),
  );

// Диагностика проверяет вход и SELECT, не создавая таблиц и тестовых записей.
const check = process.argv.includes("--check-db");
if (check) {
  if (!pool)
    throw new Error(
      "Выбран локальный режим. Установите DB_MODE=supabase и уберите DB_FILE=:memory: из окружения.",
    );
  try {
    await pool.query("SELECT 1");
    console.info("[БД] Подключение к PostgreSQL успешно. SELECT 1 выполнен.");
  } catch (err) {
    throw explain(err);
  } finally {
    await pool.end();
  }
}
// SQLite и тестовый PostgreSQL используют одно соединение. Запросы не должны пересекать границы транзакции.
let queue = Promise.resolve();
function connection(work) {
  if (pool)
    return pool.connect().then(async (client) => {
      try {
        return await work(client);
      } finally {
        client.release();
      }
    });
  const result = queue.then(() => work(local));
  queue = result.catch(() => {});
  return result;
}
function queries(client) {
  return async function query(text, ...values) {
    if (postgres) {
      // Драйвер pg ожидает параметры $1, $2 и далее. Значения всегда передаются отдельно от текста SQL.
      let index = 0;
      const result = await client.query(
        text.replaceAll("?", () => "$" + ++index),
        values,
      );
      return {
        rows: result.rows,
        changes: result.rowCount ?? result.affectedRows,
      };
    }
    const stmt = client.prepare(text.replaceAll("apteka.", ""));
    return stmt.columns().length
      ? { rows: stmt.all(...values) }
      : stmt.run(...values);
  };
}
export const query = (...args) =>
  connection((client) => queries(client)(...args));
export const transaction = (work) =>
  connection(async (client) => {
    const exec = (text) => (postgres ? client.query(text) : client.exec(text));
    await exec(postgres ? "BEGIN" : "BEGIN IMMEDIATE");
    try {
      // Оформление заказа и ручное изменение остатков выполняются по очереди.
      if (postgres) await exec("SELECT pg_advisory_xact_lock(18742653)");
      const result = await work(queries(client));
      await exec("COMMIT");
      return result;
    } catch (error) {
      await exec("ROLLBACK");
      throw error;
    }
  });

// В PostgreSQL таблицы отделены схемой apteka, в SQLite используются имена без схемы.
const schema = postgres ? "apteka." : "";
const id = postgres
  ? "SERIAL PRIMARY KEY"
  : "INTEGER PRIMARY KEY AUTOINCREMENT";
if (!check) {
  try {
    await connection(async (client) => {
      const statements = [
        ...(postgres
          ? [
              "CREATE SCHEMA IF NOT EXISTS apteka",
              "REVOKE ALL ON SCHEMA apteka FROM PUBLIC",
            ]
          : []),
        `CREATE TABLE IF NOT EXISTS ${schema}accounts(login TEXT PRIMARY KEY,name TEXT,salt TEXT,hash ${postgres ? "BYTEA" : "BLOB"})`,
        `CREATE TABLE IF NOT EXISTS ${schema}sessions(token TEXT PRIMARY KEY, login TEXT,expires BIGINT)`,
        `CREATE TABLE IF NOT EXISTS ${schema}records(id ${id},owner TEXT,kind TEXT,data TEXT)`,
        `CREATE TABLE IF NOT EXISTS ${schema}cart(login TEXT,product INTEGER,count INTEGER,PRIMARY KEY(login,product))`,
        `CREATE TABLE IF NOT EXISTS ${schema}orders(id ${id}, login TEXT,items TEXT,total BIGINT,created BIGINT)`,
      ];
      for (const text of statements)
        await (postgres ? client.query(text) : client.exec(text));
    });
  } catch (err) {
    if (!pool) throw err;
    await pool.end();
    throw explain(err);
  }
  console.info(
    "База данных:",
    config ? "Supabase PostgreSQL" : emulate ? "PGlite" : "SQLite",
  );
}
