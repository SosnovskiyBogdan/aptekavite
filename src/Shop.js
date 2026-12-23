import { createElement as h } from "react";
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Paper,
  Button,
  IconButton,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Chip,
} from "@mui/material";
import Add from "@mui/icons-material/Add";
import Remove from "@mui/icons-material/Remove";
import Delete from "@mui/icons-material/DeleteOutline";
import Cart from "@mui/icons-material/ShoppingCartOutlined";
import RecordsTable from "./RecordsTable";
import { api, message } from "./store";
const money = (cents) =>
  (cents / 100).toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }) + " BYN";
// Переводим цену единицы в копейки до умножения, чтобы избежать ошибок сложения дробей.
const cost = (r) => Math.round(r.price * 100) * (r.count ?? 1);
function Failure({ query }) {
  return h(
    Alert,
    {
      severity: "error",
      action: h(
        Button,
        {
          onClick: () =>
            query.error.status === 401 ? location.reload() : query.refetch(),
        },
        "Обновить",
      ),
    },
    message(query.error),
  );
}
export function Orders({ admin }) {
  const query = api.useOrdersQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  if (query.error)
    return h(Failure, {
      query: query,
    });
  if (!query.data) return h(CircularProgress, null);
  return h(
    "section",
    {
      className: "appear",
    },
    h("small", null, admin ? "УПРАВЛЕНИЕ АПТЕКОЙ" : "ЛИЧНЫЙ КАБИНЕТ"),
    h("h1", null, admin ? "Все заказы" : "Мои заказы"),
    !query.data.length && h("p", null, "Здесь появятся оформленные заказы."),
    query.data.map((o) =>
      h(
        Paper,
        {
          variant: "outlined",
          className: "panel",
          key: o.id,
        },
        h(
          "header",
          null,
          h("b", null, "Заказ \u2116", o.id, " ", admin && " · " + o.login),
          h(Chip, {
            size: "small",
            label: "Оформлен",
            color: "success",
            variant: "outlined",
          }),
        ),
        h("p", null, new Date(o.created).toLocaleString("ru-RU")),
        o.items.map((r) =>
          h(
            "div",
            {
              key: r.id,
              className: "line",
            },
            h("span", null, r.name, " \xD7 ", r.count),
            money(cost(r)),
          ),
        ),
        h(
          "div",
          {
            className: "line",
          },
          h("b", null, "Итого"),
          h("b", null, money(o.total)),
        ),
      ),
    ),
  );
}
// Счётчик меняет только корзину. При нуле сервер удаляет позицию.
function Stepper({ row, count, busy, change }) {
  return h(
    "div",
    {
      className: "step",
    },
    h(
      IconButton,
      {
        "aria-label": "Уменьшить " + row.name,
        disabled: busy,
        onClick: () =>
          change({
            id: row.id,
            count: Math.min(count - 1, row.quantity),
          }),
      },
      h(Remove, null),
    ),
    h("b", null, count),
    h(
      IconButton,
      {
        "aria-label": "Увеличить " + row.name,
        disabled: busy || count >= row.quantity,
        onClick: () =>
          change({
            id: row.id,
            count: count + 1,
          }),
      },
      h(Add, null),
    ),
  );
}
export default function Shop({ basket = false }) {
  const [confirm, open] = useState(null),
    [receipt, finish] = useState(null);
  const catalog = api.useRowsQuery("medicines", {
    skip: basket,
    refetchOnMountOrArgChange: true,
  });
  const cart = api.useCartQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [change, editing] = api.useChangeMutation();
  const [checkout, payment] = api.useCheckoutMutation();
  if (cart.error || catalog.error)
    return h(Failure, {
      query: cart.error ? cart : catalog,
    });
  if (!cart.data || (!basket && !catalog.data))
    return h(CircularProgress, null);
  const items = cart.data,
    rows = catalog.data || [];
  // Не отправляем следующее количество, пока не получили обновлённую корзину.
  const busy = editing.isLoading || payment.isLoading || cart.isFetching;
  const total = items.reduce((a, r) => a + cost(r), 0);
  const controls = {
    busy,
    change: (args) => {
      payment.reset();
      change(args);
    },
  };
  // По идентификатору связываем строку каталога с количеством в личной корзине.
  const counts = new Map(items.map((item) => [item.id, item.count]));
  function cartAction(row) {
    const count = counts.get(row.id) || 0;
    if (count) return h(Stepper, { row, count, ...controls });
    return h(
      Button,
      {
        variant: "contained",
        size: "small",
        disabled: busy || !row.quantity,
        startIcon: h(Cart),
        onClick: () => controls.change({ id: row.id, count: 1 }),
      },
      "В корзину",
    );
  }
  async function buy() {
    const response = await checkout(confirm.items);
    open(null);
    if (response.data) finish(response.data);
  }
  return h(
    "div",
    {
      className: "appear",
    },
    h("small", null, "ОНЛАЙН-АПТЕКА"),
    h(
      "header",
      null,
      h("h1", null, basket ? "Корзина" : "Каталог лекарств"),
      h(
        Button,
        {
          variant: "outlined",
          component: Link,
          to: basket ? "/" : "/cart",
        },
        basket ? "К каталогу" : "Корзина · " + money(total),
      ),
    ),
    (editing.error || payment.error) &&
      h(
        Alert,
        {
          severity: "error",
        },
        message(editing.error || payment.error),
      ),
    basket
      ? h(
          "section",
          null,
          receipt &&
            h(
              Alert,
              {
                severity: "success",
                action: h(
                  Button,
                  {
                    component: Link,
                    to: "/orders",
                  },
                  "Мои заказы",
                ),
              },
              "Заказ \u2116",
              receipt.id,
              " оформлен на ",
              money(receipt.total),
            ),
          !items.length
            ? h(
                Paper,
                {
                  variant: "outlined",
                  className: "panel empty",
                },
                h(Cart, {
                  sx: {
                    fontSize: 52,
                  },
                  color: "primary",
                }),
                h("h2", null, "Корзина пуста"),
                h(
                  Button,
                  {
                    variant: "contained",
                    component: Link,
                    to: "/",
                  },
                  "Перейти в каталог",
                ),
              )
            : h(
                "div",
                {
                  className: "basket",
                },
                h(
                  Paper,
                  {
                    variant: "outlined",
                    className: "panel",
                  },
                  items.map((r) =>
                    h(
                      "div",
                      {
                        className: "line",
                        key: r.id,
                      },
                      h(
                        "div",
                        {
                          className: "product",
                        },
                        h("b", null, r.name),
                        h(
                          "div",
                          null,
                          money(Math.round(r.price * 100)),
                          " за шт.",
                        ),
                        r.quantity < r.count &&
                          h(
                            Alert,
                            {
                              severity: "warning",
                            },
                            "Доступно ",
                            r.quantity,
                            " шт.",
                          ),
                      ),
                      h(Stepper, {
                        row: r,
                        count: r.count,
                        ...controls,
                      }),
                      h("b", null, money(cost(r))),
                      h(
                        IconButton,
                        {
                          "aria-label": "Убрать " + r.name,
                          disabled: busy,
                          onClick: () =>
                            controls.change({
                              id: r.id,
                              count: 0,
                            }),
                        },
                        h(Delete, null),
                      ),
                    ),
                  ),
                ),
                h(
                  Paper,
                  {
                    variant: "outlined",
                    className: "panel",
                  },
                  h("b", null, "Ваш заказ"),
                  h(
                    "div",
                    {
                      className: "line",
                    },
                    h("span", null, "Товаров"),
                    items.reduce((a, r) => a + r.count, 0),
                    " шт.",
                  ),
                  h("h2", null, money(total)),
                  h(
                    Button,
                    {
                      fullWidth: true,
                      variant: "contained",
                      size: "large",
                      disabled: busy || items.some((r) => r.quantity < r.count),
                      onClick: () =>
                        // Фиксируем цены и количество на момент открытия диалога. Сервер сверит их при подтверждении.
                        open({
                          total,
                          items: items.map(({ id, count, price, name }) => ({
                            id,
                            count,
                            price,
                            name,
                          })),
                        }),
                    },
                    "Купить",
                  ),
                  h("p", null, "Учебная покупка без списания денег."),
                ),
              ),
          h(
            Dialog,
            {
              open: !!confirm,
              onClose: () => !payment.isLoading && open(null),
            },
            h(DialogTitle, null, "Подтвердить покупку?"),
            h(
              DialogContent,
              null,
              "Итого ",
              money(confirm?.total || 0),
              ". После подтверждения товары будут списаны со склада.",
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
                  disabled: payment.isLoading,
                  onClick: () => open(null),
                },
                "Отмена",
              ),
              h(
                Button,
                {
                  loading: payment.isLoading,
                  variant: "contained",
                  onClick: buy,
                },
                "Подтвердить",
              ),
            ),
          ),
        )
      : h(RecordsTable, {
          kind: "medicines",
          rows,
          catalog: true,
          renderActions: cartAction,
        }),
  );
}
