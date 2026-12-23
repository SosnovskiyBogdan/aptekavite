import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
process.env.DB_FILE = ":memory:";
const { default: api } = await import("./api.js");
test("Сессии, валидация и изоляция данных", async (t) => {
  const server = express().use("/api", api).listen(0, "127.0.0.1");
  t.after(() => server.close());
  await new Promise((r) => server.once("listening", r));
  const call = (path, cookie = "", method = "GET", body) =>
    fetch("http://127.0.0.1:" + server.address().port + "/api/" + path, {
      method,
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  async function register(login) {
    const r = await call("register", "", "POST", {
      login,
      name: login,
      password: "test-password",
    });
    assert.equal(r.status, 200);
    return r.headers.get("set-cookie").split(";")[0];
  }
  const a = await register("first"),
    b = await register("second");
  const auth = await call("login", "", "POST", {
    login: "admin",
    password: "admin",
  });
  assert.equal(auth.status, 200);
  const admin = auth.headers.get("set-cookie").split(";")[0];
  assert.equal(
    (
      await call("register", "", "POST", {
        login: "ADMIN",
        name: "test",
        password: "test12345",
      })
    ).status,
    409,
  );
  assert.equal((await call("suppliers", a)).status, 403);
  assert.equal((await call("suppliers", admin)).status, 200);
  assert.equal((await call("cart", admin)).status, 403);
  const read = async (path, cookie) => (await call(path, cookie)).json();
  const [row] = await read("medicines", a);
  const { id, name, price, quantity } = row;
  // Проверяем права через HTTP напрямую, даже если интерфейс скрывает кнопки администратора.
  for (const method of ["POST", "PUT", "DELETE"]) {
    assert.equal(
      (
        await call(
          "medicines" + (method === "POST" ? "" : "/" + id),
          a,
          method,
          row,
        )
      ).status,
      403,
    );
  }
  const set = (user, count) => call("cart", user, "PUT", { id, count });
  for (const count of [-1, 0.5, quantity + 1])
    assert.ok((await set(a, count)).status >= 400);
  await set(a, quantity);
  assert.deepEqual(await read("cart", b), []);
  await set(b, 1);
  const buy = (user, count, amount = price) =>
    call("checkout", user, "POST", {
      items: [{ id, count, price: amount, name }],
    });
  assert.equal((await buy(a, quantity, 0)).status, 409);
  assert.equal((await read("medicines", admin))[0].quantity, quantity);
  // Два одновременных подтверждения должны создать только один заказ.
  const responses = await Promise.all([buy(a, quantity), buy(a, quantity)]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [201, 409]);
  assert.equal((await buy(b, 1)).status, 409);
  assert.equal((await read("medicines", admin))[0].quantity, 0);
  assert.deepEqual(await read("cart", a), []);
  assert.deepEqual(await read("orders", b), []);
  assert.equal((await read("orders", admin)).length, 1);
  assert.equal(
    (await read("orders", a))[0].total,
    Math.round(price * 100) * quantity,
  );
  assert.equal(
    (
      await call("medicines/" + id, admin, "PUT", {
        ...row,
        previousQuantity: quantity,
      })
    ).status,
    409,
  );
  await call("logout", a, "POST", {});
  assert.equal((await call("medicines", a)).status, 401);
});
