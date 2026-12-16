import Medicine from "../models/Medicine";

export default class MedicineService {
  // Приватное поле: снаружи класса недоступно
  #medicines;

  constructor(initial = []) {
    this.#medicines = initial;
  }

  all() {
    return this.#medicines;
  }

  get(id) {
    return this.#medicines.find((item) => item.id === id);
  }

  add({ name, price, quantity }) {
    const newMedicine = new Medicine(this.#nextId(), name, price, quantity);
    this.#medicines = [...this.#medicines, newMedicine];
    return newMedicine;
  }

  delete(id) {
    const lengthBefore = this.#medicines.length;
    this.#medicines = this.#medicines.filter((item) => item.id !== id);
    return this.#medicines.length !== lengthBefore;
  }

  #nextId() {
    const lastId = this.#medicines.reduce(
      (maxId, item) => Math.max(maxId, item.id),
      0,
    );
    return lastId + 1;
  }
}

// Единственный экземпляр с начальными данными
export const medicineService = new MedicineService([
  new Medicine(1, "Парацетамол", 1.5, 120),
  new Medicine(2, "Аспирин", 2.0, 80),
  new Medicine(3, "Ибупрофен", 3.2, 50),
  new Medicine(4, "Анальгин", 1.8, 60),
  new Medicine(5, "Бинт", 0.5, 200),
]);
