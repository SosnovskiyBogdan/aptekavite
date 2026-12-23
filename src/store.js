import { configureStore } from "@reduxjs/toolkit";
import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
export const api = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: "/api/",
    responseHandler: "content-type",
  }),
  // Теги связывают чтение с изменениями. RTK Query обновляет активные запросы с затронутыми тегами.
  tagTypes: ["Rows", "Cart", "Orders"],
  endpoints: (b) => ({
    session: b.query({ query: () => "session" }),
    auth: b.mutation({
      query: ({ action, ...body }) => ({ url: action, method: "POST", body }),
    }),
    cart: b.query({ query: () => "cart", providesTags: ["Cart"] }),
    orders: b.query({ query: () => "orders", providesTags: ["Orders"] }),
    // Добавление в корзину не резервирует товар. При конфликте повторно запрашиваем и остатки.
    change: b.mutation({
      query: (body) => ({ url: "cart", method: "PUT", body }),
      invalidatesTags: (_, err) => (err ? ["Cart", "Rows"] : ["Cart"]),
    }),
    // После покупки меняются склад, корзина и история заказов.
    checkout: b.mutation({
      query: (items) => ({ url: "checkout", method: "POST", body: { items } }),
      invalidatesTags: ["Cart", "Rows", "Orders"],
    }),
    rows: b.query({ query: (kind) => kind, providesTags: ["Rows"] }),
    save: b.mutation({
      query: ({ kind, id, remove, body }) => ({
        url: kind + (id ? "/" + id : ""),
        method: remove ? "DELETE" : id ? "PUT" : "POST",
        body,
      }),
      invalidatesTags: ["Rows"],
    }),
  }),
});
export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer },
  // Middleware RTK Query управляет сроком жизни кэша и периодическим обновлением данных.
  middleware: (get) => get().concat(api.middleware),
});
export const message = (e) =>
  typeof e?.data === "string" && e.data.length < 150
    ? e.data
    : "Не удалось выполнить запрос. Проверьте подключение.";
