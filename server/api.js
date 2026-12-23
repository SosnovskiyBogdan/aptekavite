import express from "express";
import "express-async-errors";
import { rpc } from "./supabase.js";
// Активный HTTPS-режим не открывает TCP-соединение с PostgreSQL.
const { query, transaction } = rpc ? {} : await import("./database.js");
import { randomBytes, scryptSync, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const derive = promisify(scrypt);
const seed = {
  medicines: [
    ["Парацетамол", "Жаропонижающие", 1.5, 120],
    ["Аспирин", "Анальгетики", 2, 80],
    ["Ибупрофен", "Противовоспалительные", 3.2, 50],
    ["Анальгин", "Анальгетики", 1.8, 60],
    ["Бинт", "Перевязочные материалы", 0.5, 200],
    ["Лоратадин", "Антигистаминные", 4.25, 8],
    ["Витамин С", "Витамины", 5.9, 0],
    ["Хлоргексидин", "Антисептики", 2.4, 14],
  ].map(([name, category, price, quantity]) => ({
    name,
    category,
    price,
    quantity,
  })),
  suppliers: [
    ["МедЛайн", "Анна Мельник", "Минск"],
    ["ФармСнаб", "Илья Ковалёв", "Гродно"],
    ["Вита Групп", "Ольга Новик", "Минск"],
    ["БелМед", "Иван Лис", "Брест"],
    ["Фарма Плюс", "Елена Климова", "Витебск"],
  ].map(([name, contact, city], i) => ({
    name,
    contact,
    city,
    phone: "+375 00 000 00 0" + i,
  })),
};
const insert =
  "INSERT INTO apteka.records(owner,kind,data) VALUES(?,?,?) RETURNING id";
const addAccount =
  "INSERT INTO apteka.accounts VALUES(?,?,?,?) ON CONFLICT(login) DO NOTHING";
// Первый запуск создаёт администратора и тестовые данные вместе. Повторный запуск сохраняет склад.
if (rpc) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(
    process.env.ADMIN_PASSWORD || "admin",
    salt,
    64,
  ).toString("hex");
  await rpc("init", { salt, hash, seed });
  console.info("База данных: Supabase HTTPS");
} else
  await transaction(async (run) => {
    if (
      (await run("SELECT login FROM apteka.accounts WHERE login='admin'")).rows
        .length
    )
      return;
    const salt = randomBytes(16).toString("hex");
    await run(
      addAccount,
      "admin",
      "Администратор",
      salt,
      scryptSync(process.env.ADMIN_PASSWORD || "admin", salt, 64),
    );
    for (const [kind, rows] of Object.entries(seed))
      for (const row of rows)
        await run(insert, "admin", kind, JSON.stringify(row));
  });
const api = express.Router();
api.use(express.json({ limit: "8kb" }));
api.use(async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET" && !req.is("application/json"))
    return res.sendStatus(415);
  // Роль определяем по действующей сессии. Полям роли, присланным клиентом, не доверяем.
  req.token =
    req.headers.cookie?.match(/(?:^|; *)sid=([a-f0-9]{64})(?:;|$)/)?.[1] || "";
  req.user =
    rpc && req.token
      ? await rpc("session", { token: req.token })
      : req.token
        ? (
            await query(
              "SELECT login,name FROM apteka.sessions JOIN apteka.accounts USING(login) WHERE token=? AND expires>?",
              req.token,
              Date.now(),
            )
          ).rows[0]
        : null;
  if (req.user) req.user.admin = req.user.login === "admin";
  next();
});
api.get("/session", (req, res) => res.json(req.user || null));
api.post("/logout", async (req, res) => {
  if (rpc) await rpc("logout", { token: req.token });
  else await query("DELETE FROM apteka.sessions WHERE token=?", req.token);
  res.clearCookie("sid").json(null);
});
api.post("/:action(login|register)", async (req, res, next) => {
  try {
    const login = String(req.body.login || "")
        .trim()
        .toLowerCase(),
      name = String(req.body.name || "").trim(),
      password = req.body.password;
    const register = req.params.action === "register";
    if (
      !/^[\p{L}\d_.-]{3,32}$/u.test(login) ||
      typeof password !== "string" ||
      !password.trim() ||
      (register && password.length < 8) ||
      password.length > 128 ||
      (register && (!name || name.length > 60))
    )
      return res
        .status(400)
        .send(
          "Логин — 3–32 буквы, цифры или . _ - . Пароль — 8–128 символов. Укажите имя при регистрации.",
        );
    const account = rpc
      ? await rpc("account", { login })
      : (await query("SELECT * FROM apteka.accounts WHERE login=?", login))
          .rows[0];
    const salt = account?.salt || randomBytes(16).toString("hex");
    // При регистрации сохраняем соль и результат scrypt. При входе используем соль из базы.
    const hash = await derive(password, salt, 64);
    if (register) {
      if (rpc)
        await rpc("register", {
          login,
          name,
          salt,
          hash: hash.toString("hex"),
        });
      else if (!(await query(addAccount, login, name, salt, hash)).changes)
        return res.status(409).send("Логин уже занят");
    } else if (
      !account ||
      !timingSafeEqual(
        hash,
        rpc ? Buffer.from(account.hash, "hex") : account.hash,
      )
    )
      return res.status(401).send("Неверный логин или пароль");
    // После входа заменяем старую сессию. Браузер отправляет HttpOnly cookie автоматически.
    const token = randomBytes(32).toString("hex"),
      maxAge = 86400000;
    if (rpc)
      await rpc("login", {
        login,
        token,
        expires: Date.now() + maxAge,
        old: req.token,
      });
    else {
      await query(
        "DELETE FROM apteka.sessions WHERE expires<=? OR token=?",
        Date.now(),
        req.token,
      );
      await query(
        "INSERT INTO apteka.sessions VALUES(?,?,?)",
        token,
        login,
        Date.now() + maxAge,
      );
    }
    res
      .cookie("sid", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: req.secure,
        maxAge,
      })
      .json({
        login,
        admin: login === "admin",
        name: register ? name : account.name,
      });
  } catch (e) {
    next(e);
  }
});
api.use((req, res, next) =>
  req.user ? next() : res.status(401).send("Сессия истекла"),
);
const stock =
  "SELECT data FROM apteka.records WHERE kind='medicines' AND owner='admin' AND id=?";
// LEFT JOIN сохраняет удалённые со склада позиции в корзине, чтобы пользователь мог их убрать.
async function readCart(login, run = query) {
  const { rows } = await run(
    "SELECT c.product AS id,c.count,r.data FROM apteka.cart c LEFT JOIN apteka.records r ON r.id=c.product WHERE c.login=? ORDER BY c.product",
    login,
  );
  return rows.map(({ id, count, data }) => ({
    id,
    count,
    ...(data
      ? JSON.parse(data)
      : { name: "Товар удалён", quantity: 0, price: 0 }),
  }));
}
// Покупателю возвращаем только его заказы. Для администратора выборка охватывает все аккаунты.
api.get("/orders", async (req, res) => {
  const { rows } = rpc
    ? { rows: await rpc("orders", { login: req.user.login }) }
    : req.user.admin
      ? await query("SELECT * FROM apteka.orders ORDER BY id DESC")
      : await query(
          "SELECT * FROM apteka.orders WHERE login=? ORDER BY id DESC",
          req.user.login,
        );
  res.json(
    rows.map((r) => ({
      ...r,
      created: Number(r.created),
      total: Number(r.total),
      items: JSON.parse(r.items),
    })),
  );
});
api.use(["/cart", "/checkout"], (req, res, next) =>
  req.user.admin ? res.sendStatus(403) : next(),
);
function conflict(message) {
  throw Object.assign(new Error(message), { status: 409 });
}
api.get("/cart", async (req, res) =>
  res.json(
    rpc
      ? await rpc("cart", { login: req.user.login })
      : await readCart(req.user.login),
  ),
);
api.put("/cart", async (req, res) => {
  const { id, count } = req.body,
    login = req.user.login;
  if (
    !Number.isSafeInteger(id) ||
    !Number.isSafeInteger(count) ||
    id < 1 ||
    id > 2147483647 ||
    count > 1e7 ||
    count < 0
  )
    return res.status(400).send("Укажите целое количество");
  if (rpc) return res.json(await rpc("set_cart", { login, id, count }));
  const cart = await transaction(async (run) => {
    if (!count)
      await run(
        "DELETE FROM apteka.cart WHERE login=? AND product=?",
        login,
        id,
      );
    else {
      const row = (await run(stock, id)).rows[0];
      if (!row || JSON.parse(row.data).quantity < count)
        conflict("Недостаточно товара на складе");
      await run(
        "INSERT INTO apteka.cart VALUES(?,?,?) ON CONFLICT(login,product) DO UPDATE SET count=excluded.count",
        login,
        id,
        count,
      );
    }
    return readCart(login, run);
  });
  res.json(cart);
});
api.post("/checkout", async (req, res) => {
  const { login } = req.user;
  // Списание, создание заказа и очистка корзины должны пройти вместе. Ошибка откатывает все три действия.
  if (rpc)
    return res
      .status(201)
      .json(await rpc("checkout", { login, items: req.body.items }));
  const order = await transaction(async (run) => {
    const items = await readCart(login, run);
    if (!items.length) return conflict("Корзина пуста");
    // За основу берём актуальные цены из базы. При расхождении покупатель должен подтвердить новый состав.
    const snapshot = items.map(({ id, count, price, name }) => ({
      id,
      count,
      price,
      name,
    }));
    if (JSON.stringify(snapshot) !== JSON.stringify(req.body.items))
      return conflict(
        "Состав корзины или цены изменились. Проверьте заказ ещё раз.",
      );
    if (items.some((r) => r.count > r.quantity))
      return conflict("Изменились остатки. Проверьте количество в корзине.");
    let total = 0;
    for (const { id, count, ...row } of items) {
      total += Math.round(row.price * 100) * count;
      if (!Number.isSafeInteger(total))
        return conflict("Слишком большая сумма заказа");
      row.quantity -= count;
      await run(
        "UPDATE apteka.records SET data=? WHERE id=?",
        JSON.stringify(row),
        id,
      );
    }
    const { rows } = await run(
      "INSERT INTO apteka.orders(login,items,total,created) VALUES(?,?,?,?) RETURNING id",
      login,
      JSON.stringify(snapshot),
      total,
      Date.now(),
    );
    await run("DELETE FROM apteka.cart WHERE login=?", login);
    return { id: rows[0].id, total };
  });
  res.status(201).json(order);
});
// Ниже идут маршруты склада и поставщиков. Покупателю разрешено только чтение лекарств.
api.use((req, res, next) => {
  if (req.user.admin || (req.method === "GET" && req.path === "/medicines"))
    return next();
  res.status(403).send("Доступ только для администратора");
});

api.get("/:kind(medicines|suppliers)", async (req, res) => {
  if (rpc) return res.json(await rpc("list", { kind: req.params.kind }));
  const { rows } = await query(
    "SELECT id,data FROM apteka.records WHERE owner=? AND kind=? ORDER BY id DESC",
    "admin",
    req.params.kind,
  );
  res.json(rows.map(({ id, data }) => ({ id, ...JSON.parse(data) })));
});
api.all("/:kind(medicines|suppliers)/:id?", async (req, res) => {
  const { kind, id } = req.params,
    owner = req.user.login,
    keys = [owner, kind, id];
  if (id && !/^\d{1,9}$/.test(id)) return res.sendStatus(400);
  if (id && req.method === "DELETE") {
    if (rpc) return res.sendStatus(await rpc("delete", { kind, id }));
    const result = await transaction((run) =>
      run(
        "DELETE FROM apteka.records WHERE owner=? AND kind=? AND id=?",
        ...keys,
      ),
    );
    return res.sendStatus(result.changes ? 204 : 404);
  }
  const medicine = kind === "medicines",
    row = {};
  for (const key of medicine
    ? ["name", "category"]
    : ["name", "city", "contact", "phone"]) {
    const v = req.body[key];
    if (
      typeof v !== "string" ||
      !v.trim() ||
      v.length > 90 ||
      (key === "phone" &&
        (v.replace(/\D/g, "").length < 6 || !/^\+?[\d ()-]{6,25}$/.test(v)))
    )
      return res.status(400).send("Проверьте поля и формат телефона");
    row[key] = v.trim();
  }
  if (medicine) {
    const { price, quantity } = req.body;
    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 1e7 ||
      Number(price.toFixed(2)) !== price ||
      !Number.isSafeInteger(quantity) ||
      quantity < 0 ||
      quantity > 1e7
    )
      return res.status(400).send("Проверьте цену и остаток");
    Object.assign(row, { price, quantity });
  }
  const data = JSON.stringify(row);
  if (!id && req.method === "POST") {
    if (rpc)
      return res
        .status(201)
        .json({ ...row, ...(await rpc("insert", { kind, row })) });
    const result = await query(insert, owner, kind, data);
    return res.status(201).json({ ...row, id: result.rows[0].id });
  }
  if (id && req.method === "PUT") {
    if (rpc)
      return res.sendStatus(
        await rpc("update", {
          kind,
          id,
          row,
          previousQuantity: req.body.previousQuantity,
        }),
      );
    const status = await transaction(async (run) => {
      if (medicine) {
        const current = (await run(stock, id)).rows[0];
        if (!current) return 404;
        // Блокировка на время транзакции защищает промежуток между проверкой и записью.
        if (JSON.parse(current.data).quantity !== req.body.previousQuantity)
          conflict("Остаток изменился. Откройте запись заново.");
      }
      const result = await run(
        "UPDATE apteka.records SET data=? WHERE owner=? AND kind=? AND id=?",
        data,
        ...keys,
      );
      return result.changes ? 204 : 404;
    });
    return res.sendStatus(status);
  }
  res.sendStatus(405);
});
api.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.status === 409) return res.status(409).send(err.message);
  res.status(err.status || 500).send("Ошибка обработки запроса");
});
export default api;
