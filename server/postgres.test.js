// Проверяем SQL на PostgreSQL в памяти, не затрагивая облачные данные.
process.env.TEST_POSTGRES = "1";
await import("./api.test.js");
