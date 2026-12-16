import {
  createSlice,
  createAsyncThunk,
  createSelector,
} from "@reduxjs/toolkit";
import { delay } from "../utils/delay";

// Публичное тестовое API
const SUPPLIERS_URL = "https://jsonplaceholder.typicode.com/users";

export const fetchSuppliers = createAsyncThunk(
  "suppliers/fetch",
  async (_, { rejectWithValue, signal }) => {
    try {
      const response = await fetch(SUPPLIERS_URL, { signal });
      if (!response.ok) {
        // fetch не бросает исключение при 404/500 — проверяем response.ok вручную
        return rejectWithValue(`Ошибка сервера: ${response.status}`);
      }
      const users = await response.json();
      return users.map((user) => ({
        id: user.id,
        name: user.company.name,
        contact: user.name,
        city: user.address.city,
        phone: user.phone,
      }));
    } catch {
      return rejectWithValue(
        "Не удалось загрузить поставщиков. Проверьте подключение к интернету.",
      );
    }
  },
  {
    // Не запускать второй запрос, пока идёт первый
    condition: (_, { getState }) => getState().suppliers.status !== "loading",
  },
);

export const addSupplier = createAsyncThunk(
  "suppliers/add",
  async (data, { getState, rejectWithValue }) => {
    await delay(500);
    const name = data.name.trim();
    const city = data.city.trim();
    if (!name) return rejectWithValue("Введите название компании");
    if (!city) return rejectWithValue("Введите город");

    const lastId = getState().suppliers.items.reduce(
      (maxId, item) => Math.max(maxId, item.id),
      0,
    );
    return {
      id: lastId + 1,
      name,
      contact: data.contact.trim() || "—",
      city,
      phone: data.phone.trim() || "—",
    };
  },
);

export const deleteSupplier = createAsyncThunk(
  "suppliers/delete",
  async (id, { getState, rejectWithValue }) => {
    await delay(500);
    const exists = getState().suppliers.items.some((item) => item.id === id);
    if (!exists) return rejectWithValue("Поставщик не найден");
    return id;
  },
);

const suppliersSlice = createSlice({
  name: "suppliers",
  initialState: {
    items: [],
    status: "idle",
    error: null,
    isAdding: false,
    deletingIds: [],
    operationError: null,
  },

  reducers: {},

  extraReducers: (builder) => {
    builder
      .addCase(fetchSuppliers.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(fetchSuppliers.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.items = action.payload;
      })
      .addCase(fetchSuppliers.rejected, (state, action) => {
        state.status = "failed";
        state.error = action.payload ?? action.error.message;
      })

      .addCase(addSupplier.pending, (state) => {
        state.isAdding = true;
        state.operationError = null;
      })
      .addCase(addSupplier.fulfilled, (state, action) => {
        state.isAdding = false;
        state.items.push(action.payload);
      })
      .addCase(addSupplier.rejected, (state, action) => {
        state.isAdding = false;
        state.operationError = action.payload ?? action.error.message;
      })

      // action.meta.arg — id удаляемого поставщика
      .addCase(deleteSupplier.pending, (state, action) => {
        state.deletingIds.push(action.meta.arg);
        state.operationError = null;
      })
      .addCase(deleteSupplier.fulfilled, (state, action) => {
        state.deletingIds = state.deletingIds.filter(
          (id) => id !== action.meta.arg,
        );
        state.items = state.items.filter((item) => item.id !== action.payload);
      })
      .addCase(deleteSupplier.rejected, (state, action) => {
        state.deletingIds = state.deletingIds.filter(
          (id) => id !== action.meta.arg,
        );
        state.operationError = action.payload ?? action.error.message;
      });
  },
});

export default suppliersSlice.reducer;

export const selectSuppliers = (state) => state.suppliers.items;
export const selectSuppliersStatus = (state) => state.suppliers.status;
export const selectSuppliersError = (state) => state.suppliers.error;
export const selectIsAddingSupplier = (state) => state.suppliers.isAdding;
export const selectDeletingSupplierIds = (state) => state.suppliers.deletingIds;
export const selectSuppliersOperationError = (state) =>
  state.suppliers.operationError;

// Мемоизированный селектор: пересчитывается только при изменении items
export const selectSuppliersStats = createSelector(
  [selectSuppliers],
  (items) => ({
    count: items.length,
    cities: new Set(items.map((item) => item.city)).size,
  }),
);

export const selectIsSupplierDeleting = createSelector(
  [selectDeletingSupplierIds, (state, id) => id],
  (deletingIds, id) => deletingIds.includes(id),
);
