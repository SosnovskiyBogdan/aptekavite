import {
  createSlice,
  createAsyncThunk,
  createSelector,
} from "@reduxjs/toolkit";
import { medicineService } from "../services/MedicineService";
import { delay } from "../utils/delay";

// Каждый thunk создаёт pending / fulfilled / rejected — к ним привязаны спиннеры
export const fetchMedicines = createAsyncThunk(
  "medicines/fetch",
  async () => {
    await delay(900);
    // В Redux кладём простые объекты, а не экземпляры класса
    return medicineService.all().map((item) => ({ ...item }));
  },
  {
    // Не запускать второй запрос, пока идёт первый (StrictMode вызывает useEffect дважды)
    condition: (_, { getState }) => getState().medicines.status !== "loading",
  },
);

export const addMedicine = createAsyncThunk(
  "medicines/add",
  async (data, { rejectWithValue }) => {
    await delay(500);
    if (!data.name || !data.name.trim()) {
      return rejectWithValue("Введите название лекарства");
    }
    if (data.price < 0 || data.quantity < 0) {
      return rejectWithValue("Цена и количество не могут быть отрицательными");
    }
    const created = medicineService.add({ ...data, name: data.name.trim() });
    return { ...created };
  },
);

export const deleteMedicine = createAsyncThunk(
  "medicines/delete",
  async (id, { rejectWithValue }) => {
    await delay(500);
    const removed = medicineService.delete(id);
    if (!removed) {
      return rejectWithValue("Лекарство не найдено");
    }
    return id;
  },
);

const medicinesSlice = createSlice({
  name: "medicines",
  initialState: {
    items: [],
    status: "idle",
    error: null,
    isAdding: false,
    deletingIds: [],
    operationError: null,
  },

  reducers: {},

  // reducers пустой: вся логика в extraReducers, один addCase на каждое состояние thunk'а
  extraReducers: (builder) => {
    builder
      .addCase(fetchMedicines.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchMedicines.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchMedicines.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? action.error.message;
      })

      .addCase(addMedicine.pending, (state) => {
        state.isAdding = true;
        state.operationError = null;
      })
      .addCase(addMedicine.fulfilled, (state, action) => {
        state.isAdding = false;
        state.items.push(action.payload);
      })
      .addCase(addMedicine.rejected, (state, action) => {
        state.isAdding = false;
        state.operationError = action.payload ?? action.error.message;
      })

      // action.meta.arg — аргумент thunk'а (id записи): по нему спиннер крутится на нужной кнопке
      .addCase(deleteMedicine.pending, (state, action) => {
        state.deletingIds.push(action.meta.arg);
        state.operationError = null;
      })
      .addCase(deleteMedicine.fulfilled, (state, action) => {
        state.deletingIds = state.deletingIds.filter(
          (id) => id !== action.meta.arg,
        );
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteMedicine.rejected, (state, action) => {
        state.deletingIds = state.deletingIds.filter(
          (id) => id !== action.meta.arg,
        );
        state.operationError = action.payload ?? action.error.message;
      });
  },
});

export default medicinesSlice.reducer;

export const selectMedicines = (state) => state.medicines.items;
export const selectMedicinesStatus = (state) => state.medicines.status;
export const selectMedicinesError = (state) => state.medicines.error;
export const selectIsAddingMedicine = (state) => state.medicines.isAdding;
export const selectDeletingMedicineIds = (state) => state.medicines.deletingIds;
export const selectMedicinesOperationError = (state) =>
  state.medicines.operationError;

export const LOW_STOCK_LIMIT = 60;

// Мемоизированный селектор: пересчитывается только при изменении items
export const selectMedicinesStats = createSelector(
  [selectMedicines],
  (items) => {
    let totalQuantity = 0;
    let totalValue = 0;
    let lowStock = 0;
    for (const item of items) {
      totalQuantity += item.quantity;
      totalValue += item.price * item.quantity;
      if (item.quantity < LOW_STOCK_LIMIT) lowStock += 1;
    }
    return {
      count: items.length,
      totalQuantity,
      totalValue: Math.round(totalValue * 100) / 100,
      lowStock,
    };
  },
);

// Мемоизированный селектор с параметром id
export const selectIsMedicineDeleting = createSelector(
  [selectDeletingMedicineIds, (state, id) => id],
  (deletingIds, id) => deletingIds.includes(id),
);
