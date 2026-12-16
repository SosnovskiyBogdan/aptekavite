import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AddIcon from "@mui/icons-material/Add";
import {
  fetchSuppliers,
  selectSuppliers,
  selectSuppliersStatus,
  selectSuppliersError,
  selectSuppliersOperationError,
  selectSuppliersStats,
} from "../store/suppliersSlice";
import AddSupplierDialog from "../components/AddSupplierDialog";
import AsyncContent from "../components/AsyncContent";
import ErrorMessage from "../components/ErrorMessage";
import StatsBar from "../components/StatsBar";
import SuppliersTable from "../components/SuppliersTable";

// Вторая форма. Операции в трёх компонентах:
// загрузка — здесь, добавление — AddSupplierDialog, удаление — DeleteSupplierButton
export default function SuppliersPage() {
  const dispatch = useDispatch();
  const suppliers = useSelector(selectSuppliers);
  const status = useSelector(selectSuppliersStatus);
  const error = useSelector(selectSuppliersError);
  const operationError = useSelector(selectSuppliersOperationError);
  const stats = useSelector(selectSuppliersStats);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Загружаем список при первом открытии страницы
  useEffect(() => {
    if (status === "idle") {
      dispatch(fetchSuppliers());
    }
  }, [status, dispatch]);

  return (
    <section>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between", mb: 2 }}
      >
        <Typography variant="h4" component="h1">
          Поставщики
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => setDialogOpen(true)}
        >
          Добавить поставщика
        </Button>
      </Stack>

      {/* Ошибка удаления — выше таблицы, спиннеры её не перекрывают */}
      <ErrorMessage message={operationError} />

      <AsyncContent
        status={status}
        error={error}
        onRetry={() => dispatch(fetchSuppliers())}
      >
        <StatsBar
          items={[
            { label: "Поставщиков", value: stats.count },
            { label: "Городов", value: stats.cities },
          ]}
        />
        <SuppliersTable data={suppliers} />
      </AsyncContent>

      <AddSupplierDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
      />
    </section>
  );
}
