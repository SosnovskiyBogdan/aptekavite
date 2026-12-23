import { createElement as h, useState } from "react";
import {
  Paper,
  TextField,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  TableContainer,
  TableSortLabel,
  TablePagination,
  CircularProgress,
  InputAdornment,
  MenuItem,
} from "@mui/material";
import Search from "@mui/icons-material/Search";
import Pill from "@mui/icons-material/MedicationOutlined";
import Truck from "@mui/icons-material/LocalShippingOutlined";

// Описание колонок также используется в форме администратора.
export const fields = {
  medicines: {
    name: "Название",
    category: "Категория",
    price: "Цена, BYN",
    quantity: "Остаток, шт.",
  },
  suppliers: {
    name: "Компания",
    contact: "Контактное лицо",
    city: "Город",
    phone: "Телефон",
  },
};
const status = (n) =>
  n === 0 ? "Нет в наличии" : n < 10 ? "Мало" : "В наличии";
export const money = (n) =>
  n.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// Родитель передаёт действия для строки. Покупатель получает только управление корзиной.
export default function RecordsTable({
  kind,
  rows,
  renderActions,
  loading = false,
  catalog = false,
}) {
  const med = kind === "medicines",
    columns = Object.entries(fields[kind]);
  const [category, setCategory] = useState("");
  const [query, search] = useState(""),
    [filter, setFilter] = useState(""),
    [page, setPage] = useState(0),
    [size, setSize] = useState(8);
  const [[key, dir], sort] = useState(["id", "desc"]);
  const group = (r) => (med ? status(r.quantity) : r.city);
  // filter создаёт новый массив, поэтому сортировка не меняет кэш Redux.
  const list = rows
    .filter(
      (r) =>
        (!filter || group(r) === filter) &&
        (!category || r.category === category) &&
        columns.some(([k]) =>
          String(r[k]).toLowerCase().includes(query.trim().toLowerCase()),
        ),
    )
    .sort((a, b) => {
      // Числа сравниваем по величине, названия — по правилам русского языка.
      const diff =
        typeof a[key] === "number"
          ? a[key] - b[key]
          : String(a[key]).localeCompare(String(b[key]), "ru", {
              numeric: true,
            });
      return dir === "asc" ? diff : -diff;
    });
  // При удалении последней строки страница может исчезнуть.
  const current = Math.min(
    page,
    Math.max(0, Math.ceil(list.length / size) - 1),
  );

  return h(
    Paper,
    {
      variant: "outlined",
      sx: {
        overflow: "hidden",
        mt: catalog ? 3 : 0,
      },
    },
    h(
      "div",
      {
        className: "tools",
      },
      h(TextField, {
        size: "small",
        placeholder: med ? "Поиск по лекарствам" : "Поиск по поставщикам",
        value: query,
        onChange: (e) => {
          search(e.target.value);
          setPage(0);
        },
        slotProps: {
          input: {
            startAdornment: h(
              InputAdornment,
              {
                position: "start",
              },
              h(Search, null),
            ),
          },
          htmlInput: {
            "aria-label": "Поиск",
          },
        },
      }),
      catalog &&
        h(
          TextField,
          {
            size: "small",
            label: "Категория",
            select: true,
            value: category,
            sx: { minWidth: 180 },
            onChange: (e) => {
              setCategory(e.target.value);
              setPage(0);
            },
          },
          h(MenuItem, { value: "" }, "Все категории"),
          [...new Set(rows.map((r) => r.category))]
            .sort()
            .map((c) => h(MenuItem, { key: c, value: c }, c)),
        ),
      h(
        TextField,
        {
          size: "small",
          select: true,
          label: med ? "Наличие" : "Город",
          sx: {
            minWidth: 165,
          },
          value: filter,
          onChange: (e) => {
            setFilter(e.target.value);
            setPage(0);
          },
        },
        h(
          MenuItem,
          {
            value: "",
          },
          "Все",
        ),
        [...new Set(rows.map(group))].map((s) =>
          h(
            MenuItem,
            {
              key: s,
              value: s,
            },
            s,
          ),
        ),
      ),
    ),
    loading
      ? h(
          "center",
          {
            style: {
              padding: 60,
            },
          },
          h(CircularProgress, null),
        )
      : h(
          TableContainer,
          null,
          h(
            Table,
            {
              sx: {
                whiteSpace: "nowrap",
                "& td:last-child": catalog ? { width: 160 } : {},
              },
            },
            h(
              TableHead,
              null,
              h(
                TableRow,
                null,
                columns.map(([k, label]) =>
                  h(
                    TableCell,
                    {
                      key: k,
                    },
                    h(
                      TableSortLabel,
                      {
                        active: key === k,
                        direction: key === k ? dir : "asc",
                        onClick: () => {
                          sort([
                            k,
                            key === k && dir === "asc" ? "desc" : "asc",
                          ]);
                          setPage(0);
                        },
                      },
                      label,
                    ),
                  ),
                ),
                med && h(TableCell, null, "Наличие"),
                h(
                  TableCell,
                  {
                    align: "right",
                  },
                  "Действия",
                ),
              ),
            ),
            h(
              TableBody,
              null,
              list.slice(current * size, (current + 1) * size).map((r) =>
                h(
                  TableRow,
                  {
                    hover: true,
                    key: r.id,
                  },
                  columns.map(([k]) =>
                    h(
                      TableCell,
                      {
                        key: k,
                        "data-label": fields[kind][k],
                      },
                      k === "name"
                        ? h(
                            "b",
                            {
                              className: "item",
                            },
                            med ? h(Pill, null) : h(Truck, null),
                            r.name,
                          )
                        : k === "price"
                          ? money(r[k])
                          : r[k],
                    ),
                  ),
                  med &&
                    h(
                      TableCell,
                      null,
                      h(
                        "span",
                        {
                          className:
                            "badge " +
                            (r.quantity === 0
                              ? "red"
                              : r.quantity < 10
                                ? "amber"
                                : ""),
                        },
                        group(r),
                      ),
                    ),
                  h(
                    TableCell,
                    {
                      align: "right",
                    },
                    renderActions(r),
                  ),
                ),
              ),
            ),
          ),
        ),
    !list.length &&
      !loading &&
      h(
        "center",
        {
          style: {
            padding: 32,
          },
        },
        "Записей не найдено",
      ),
    h(TablePagination, {
      component: "div",
      count: list.length,
      page: current,
      rowsPerPage: size,
      rowsPerPageOptions: [5, 8, 20],
      labelRowsPerPage: "Строк",
      labelDisplayedRows: ({ from, to, count }) =>
        from + "–" + to + " из " + count,
      onPageChange: (_, p) => setPage(p),
      onRowsPerPageChange: (e) => {
        setSize(+e.target.value);
        setPage(0);
      },
    }),
  );
}
