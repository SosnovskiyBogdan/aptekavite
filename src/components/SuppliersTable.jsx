import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import SearchIcon from "@mui/icons-material/Search";
import { DataGrid } from "@mui/x-data-grid";
import { ruRU } from "@mui/x-data-grid/locales";
import { DeleteSupplierButton } from "./DeleteButtons";

// Колонки вне компонента: массив создаётся один раз, ссылка не меняется между рендерами
const columns = [
  { field: "id", headerName: "ID", width: 70 },
  { field: "name", headerName: "Компания", flex: 1, minWidth: 160 },
  { field: "contact", headerName: "Контакт", flex: 1, minWidth: 140 },
  { field: "city", headerName: "Город", flex: 1, minWidth: 120 },
  { field: "phone", headerName: "Телефон", flex: 1, minWidth: 170 },
  {
    field: "actions",
    headerName: "",
    width: 140,
    align: "right",
    sortable: false,
    filterable: false,
    disableColumnMenu: true,
    renderCell: ({ row }) => <DeleteSupplierButton id={row.id} />,
  },
];

const localeText = ruRU.components.MuiDataGrid.defaultProps.localeText;
const initialState = { pagination: { paginationModel: { pageSize: 5 } } };

// Сортировку, страницы и фильтрацию считает сам DataGrid; поиск — быстрый фильтр по всем колонкам
export default function SuppliersTable({ data }) {
  const [query, setQuery] = useState("");

  // Несколько слов в поиске — строка должна содержать каждое из них
  const filterModel = useMemo(
    () => ({
      items: [],
      quickFilterValues: query.split(/\s+/).filter(Boolean),
    }),
    [query],
  );

  return (
    <Paper>
      <Box sx={{ p: 2, maxWidth: 380 }}>
        <TextField
          placeholder="Поиск по таблице..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>
      <DataGrid
        rows={data}
        columns={columns}
        autoHeight
        initialState={initialState}
        pageSizeOptions={[5, 10, 20]}
        filterModel={filterModel}
        disableColumnFilter
        disableRowSelectionOnClick
        localeText={localeText}
        sx={{ border: 0 }}
      />
    </Paper>
  );
}
