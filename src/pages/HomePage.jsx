import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import {
  fetchMedicines,
  selectMedicines,
  selectMedicinesStatus,
  selectMedicinesError,
  selectMedicinesOperationError,
  selectMedicinesStats,
  LOW_STOCK_LIMIT,
} from "../store/medicinesSlice";
import MedicineTable from "../components/MedicineTable";
import AddMedicineForm from "../components/AddMedicineForm";
import AsyncContent from "../components/AsyncContent";
import ErrorMessage from "../components/ErrorMessage";
import StatsBar from "../components/StatsBar";

export default function HomePage() {
  const dispatch = useDispatch();
  const medicines = useSelector(selectMedicines);
  const status = useSelector(selectMedicinesStatus);
  const error = useSelector(selectMedicinesError);
  const operationError = useSelector(selectMedicinesOperationError);
  const stats = useSelector(selectMedicinesStats);

  // Загружаем список при первом открытии страницы
  useEffect(() => {
    if (status === "idle") {
      dispatch(fetchMedicines());
    }
  }, [status, dispatch]);

  return (
    <section>
      <Typography variant="h4" component="h1" gutterBottom>
        Лекарства
      </Typography>

      <ErrorMessage message={operationError} />

      <AsyncContent
        status={status}
        error={error}
        onRetry={() => dispatch(fetchMedicines())}
      >
        <StatsBar
          items={[
            { label: "Позиций", value: stats.count },
            { label: "Единиц на складе", value: stats.totalQuantity },
            {
              label: "Стоимость склада, BYN",
              value: stats.totalValue.toFixed(2),
            },
            {
              label: `Заканчивается (< ${LOW_STOCK_LIMIT})`,
              value: stats.lowStock,
            },
          ]}
        />

        <Paper>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Название</TableCell>
                  <TableCell>Цена, BYN</TableCell>
                  <TableCell>Количество</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                <MedicineTable medicines={medicines} />
                <AddMedicineForm />
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </AsyncContent>
    </section>
  );
}
