import { createElement as h, Fragment } from "react";
import { useValidation } from "./useValidation";
import { useState } from "react";
import {
  Button,
  IconButton,
  Dialog,
  DialogContent,
  DialogActions,
  DialogTitle,
  TextField,
  Paper,
  Alert,
  Snackbar,
} from "@mui/material";
import Add from "@mui/icons-material/Add";
import Edit from "@mui/icons-material/EditOutlined";
import Delete from "@mui/icons-material/DeleteOutline";
import { api, message } from "./store";
import RecordsTable, { fields, money } from "./RecordsTable";
export default function Registry({ kind }) {
  const med = kind === "medicines",
    columns = Object.entries(fields[kind]);
  // Раз в 15 секунд сверяем склад с сервером. При фоновом обновлении таблица остаётся на экране.
  const {
    data: rows = [],
    error,
    isLoading: isFetching,
    refetch,
  } = api.useRowsQuery(kind, { pollingInterval: med ? 15000 : 0 });
  const [save, mutation] = api.useSaveMutation();
  const [dialog, open] = useState(null),
    [notice, notify] = useState("");
  // После сохранения сбрасываем фильтры таблицы, чтобы запись была видна.
  const [revision, setRevision] = useState(0);
  const stats = med
    ? [
        ["Наименований", rows.length],
        [
          "Стоимость запасов",
          money(rows.reduce((a, r) => a + r.price * r.quantity, 0)) + " BYN",
        ],
        ["Остаток менее 10 шт.", rows.filter((r) => r.quantity < 10).length],
      ]
    : [
        ["Поставщиков", rows.length],
        ["Городов", new Set(rows.map((row) => row.city)).size],
      ];
  const validation = useValidation();
  // Один диалог обслуживает добавление, правку и удаление. Ошибки предыдущей операции сбрасываем.
  function edit(row = {}, remove = false) {
    validation.reset();
    mutation.reset();
    open({
      row,
      remove,
    });
  }
  function close() {
    if (!mutation.isLoading) open(null);
  }
  async function submit(e) {
    e.preventDefault();
    if (!validation.check(e.currentTarget)) return;
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (med && !dialog.remove) {
      body.price = Number(body.price);
      body.quantity = Number(body.quantity);
      // Сервер сверит исходный остаток с текущим, чтобы правка не отменила чужую покупку.
      if (dialog.row.id) body.previousQuantity = dialog.row.quantity;
    }
    const result = await save({
      kind,
      id: dialog.row.id,
      remove: dialog.remove,
      body,
    });
    if (!result.error) {
      notify(dialog.remove ? "Запись удалена" : "Данные сохранены");
      open(null);
      setRevision((n) => n + 1);
    }
  }
  return h(
    "div",
    {
      className: "appear",
    },
    h("small", null, "УПРАВЛЕНИЕ АПТЕКОЙ"),
    h(
      "header",
      null,
      h("h1", null, med ? "Лекарства" : "Поставщики"),
      h(
        Button,
        {
          variant: "contained",
          startIcon: h(Add, null),
          onClick: () => edit(),
        },
        "Добавить ",
        med ? "лекарство" : "поставщика",
      ),
    ),
    error
      ? h(
          Alert,
          {
            severity: "error",
            action: h(
              Button,
              {
                onClick: () =>
                  error.status === 401 ? location.reload() : refetch(),
              },
              error.status === 401 ? "Войти" : "Повторить",
            ),
          },
          message(error),
        )
      : h(
          Fragment,
          null,
          h(
            "section",
            {
              className: "stats",
            },
            stats.map(([label, value]) =>
              h(
                Paper,
                {
                  variant: "outlined",
                  key: label,
                },
                label,
                h("strong", null, value),
              ),
            ),
          ),
          h(RecordsTable, {
            key: revision,
            kind,
            rows,
            loading: isFetching,
            renderActions: (r) =>
              h(
                Fragment,
                null,
                h(
                  IconButton,
                  {
                    "aria-label": "Изменить " + r.name,
                    onClick: () => edit(r),
                  },
                  h(Edit, {
                    fontSize: "small",
                  }),
                ),
                h(
                  IconButton,
                  {
                    "aria-label": "Удалить " + r.name,
                    onClick: () => edit(r, true),
                  },
                  h(Delete, {
                    fontSize: "small",
                  }),
                ),
              ),
          }),
        ),
    h(
      Dialog,
      {
        open: !!dialog,
        onClose: close,
        fullWidth: true,
        maxWidth: "xs",
      },
      dialog &&
        h(
          "form",
          {
            noValidate: true,
            onSubmit: submit,
          },
          h(
            DialogTitle,
            null,
            dialog.remove
              ? "Удалить запись?"
              : dialog.row.id
                ? "Редактирование"
                : med
                  ? "Новое лекарство"
                  : "Новый поставщик",
          ),
          h(
            DialogContent,
            {
              sx: {
                display: "grid",
                gap: 2,
                "&&": {
                  pt: 1,
                },
              },
            },
            dialog.remove
              ? "«" +
                  dialog.row.name +
                  "» будет удалено без возможности восстановления."
              : columns.map(([k, label]) =>
                  h(TextField, {
                    key: k,
                    required: true,
                    label: label,
                    name: k,
                    ...validation.bind(k),
                    autoFocus: k === "name",
                    defaultValue: dialog.row[k] ?? "",
                    type: ["price", "quantity"].includes(k)
                      ? "number"
                      : k === "phone"
                        ? "tel"
                        : "text",
                    slotProps: {
                      htmlInput: {
                        maxLength: 90,
                        min: k === "price" ? 0.01 : 0,
                        max: 10000000,
                        step: k === "price" ? 0.01 : 1,
                      },
                    },
                  }),
                ),
            mutation.error &&
              h(
                Alert,
                {
                  severity: "error",
                },
                message(mutation.error),
              ),
          ),
          h(
            DialogActions,
            {
              sx: {
                p: 2,
              },
            },
            h(
              Button,
              {
                onClick: close,
              },
              "Отмена",
            ),
            h(
              Button,
              {
                loading: mutation.isLoading,
                type: "submit",
                variant: "contained",
                color: dialog.remove ? "error" : "primary",
              },
              dialog.remove ? "Удалить" : "Сохранить",
            ),
          ),
        ),
    ),
    h(Snackbar, {
      open: !!notice,
      message: notice,
      autoHideDuration: 2600,
      onClose: () => notify(""),
    }),
  );
}
