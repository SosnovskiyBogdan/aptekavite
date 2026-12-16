import { useDispatch, useSelector } from "react-redux";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import {
  addSupplier,
  selectIsAddingSupplier,
  selectSuppliersOperationError,
} from "../store/suppliersSlice";
import EntityForm from "./EntityForm";
import ErrorMessage from "./ErrorMessage";

const SUPPLIER_FIELDS = [
  { name: "name", label: "Компания", required: true },
  { name: "contact", label: "Контактное лицо" },
  { name: "city", label: "Город", required: true },
  { name: "phone", label: "Телефон" },
];

// Модальное окно с формой. Закрывается само после успешного добавления
export default function AddSupplierDialog({ open, onClose }) {
  const dispatch = useDispatch();
  const isAdding = useSelector(selectIsAddingSupplier);
  const error = useSelector(selectSuppliersOperationError);

  // unwrap -> Promise: форма очищается и окно закрывается только при успехе
  const handleSubmit = (values) =>
    dispatch(addSupplier(values)).unwrap().then(onClose);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="add-supplier-title"
    >
      <DialogTitle id="add-supplier-title">Новый поставщик</DialogTitle>
      <DialogContent>
        {/* отступ сверху, чтобы подпись первого поля не обрезалась */}
        <Box sx={{ pt: 1 }}>
          <ErrorMessage message={error} />
          <EntityForm
            fields={SUPPLIER_FIELDS}
            onSubmit={handleSubmit}
            onCancel={onClose}
            loading={isAdding}
          />
        </Box>
      </DialogContent>
    </Dialog>
  );
}
