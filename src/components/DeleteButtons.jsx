import { useDispatch, useSelector } from "react-redux";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {
  deleteMedicine,
  selectIsMedicineDeleting,
} from "../store/medicinesSlice";
import {
  deleteSupplier,
  selectIsSupplierDeleting,
} from "../store/suppliersSlice";
import { LoadingButton } from "./Loading";

function DeleteButton({ loading, onClick }) {
  return (
    <LoadingButton
      color="error"
      variant="outlined"
      size="small"
      startIcon={<DeleteOutlineIcon />}
      loading={loading}
      onClick={onClick}
    >
      Удалить
    </LoadingButton>
  );
}

// Удаление лекарства: спиннер крутится на кнопке именно этой строки
export function DeleteMedicineButton({ id }) {
  const dispatch = useDispatch();
  // Мемоизированный селектор с параметром: идёт ли удаление именно этой записи
  const loading = useSelector((state) => selectIsMedicineDeleting(state, id));

  return (
    <DeleteButton
      loading={loading}
      onClick={() => dispatch(deleteMedicine(id))}
    />
  );
}

export function DeleteSupplierButton({ id }) {
  const dispatch = useDispatch();
  const loading = useSelector((state) => selectIsSupplierDeleting(state, id));

  return (
    <DeleteButton
      loading={loading}
      onClick={() => dispatch(deleteSupplier(id))}
    />
  );
}
