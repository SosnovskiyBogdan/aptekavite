// Сервер-заглушка: данные хранятся в памяти и сбрасываются при перезапуске. Сайт к нему не подключён.
import express from "express";
import cors from "cors";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// "База данных" — обычный массив
let medicines = [
  {
    id: 1,
    name: "Парацетамол",
    category: "Жаропонижающее",
    price: 45,
    quantity: 120,
  },
  {
    id: 2,
    name: "Аспирин",
    category: "Обезболивающее",
    price: 60,
    quantity: 80,
  },
  {
    id: 3,
    name: "Ибупрофен",
    category: "Противовоспалительное",
    price: 95,
    quantity: 50,
  },
];

app.get("/", (req, res) => {
  res.send("Сервер-заглушка аптеки работает. Используйте /api/medicines");
});

app.get("/api/medicines", (req, res) => {
  res.json(medicines);
});

app.post("/api/medicines", (req, res) => {
  const { name, category, price, quantity } = req.body || {};

  if (!name) {
    return res.status(400).json({ error: 'Поле "name" обязательно' });
  }

  // id генерируется по времени — достаточно для заглушки
  const newMedicine = {
    id: Date.now(),
    name,
    category: category || "Без категории",
    price: Number(price) || 0,
    quantity: Number(quantity) || 0,
  };

  medicines.push(newMedicine);
  res.status(201).json(newMedicine);
});

app.delete("/api/medicines/:id", (req, res) => {
  const id = Number(req.params.id);
  const existed = medicines.some((item) => item.id === id);

  medicines = medicines.filter((item) => item.id !== id);

  if (!existed) {
    return res.status(404).json({ error: "Лекарство с таким id не найдено" });
  }

  res.status(204).send();
});

app.listen(PORT, () => {
  console.log(`Сервер-заглушка запущен: http://localhost:${PORT}`);
});
