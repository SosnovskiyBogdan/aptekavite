import express from "express";
import api from "./api.js";
const app = express();
app.use("/api", api);
app.use(express.static("dist"));
// При открытии вложенной страницы напрямую отдаём React-приложение. Маршрут выберет BrowserRouter.
app.get("*", (req, res) => res.sendFile("index.html", { root: "dist" }));
app.listen(process.env.PORT || 3001, "127.0.0.1", () =>
  console.log("http://127.0.0.1:3001"),
);
