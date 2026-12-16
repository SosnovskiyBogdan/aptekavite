import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import TextField from "@mui/material/TextField";
import AddIcon from "@mui/icons-material/Add";
import { addMedicine, selectIsAddingMedicine } from "../store/medicinesSlice";
import { LoadingButton } from "./Loading";

export default function AddMedicineForm() {
  const dispatch = useDispatch();
  const isAdding = useSelector(selectIsAddingMedicine);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("");

  // Пустое название отклонит сам thunk — ошибка покажется на странице
  const handleSubmit = (event) => {
    event?.preventDefault();
    dispatch(
      addMedicine({
        name,
        price: Number(price) || 0,
        quantity: Number(quantity) || 0,
      }),
    )
      .unwrap()
      // Поля очищаются только после успешного добавления
      .then(() => {
        setName("");
        setPrice("");
        setQuantity("");
      })
      .catch(() => {});
  };

  return (
    <TableRow
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          handleSubmit(event);
        }
      }}
    >
      <TableCell />
      <TableCell>
        <TextField
          placeholder="Название"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </TableCell>
      <TableCell>
        <TextField
          type="number"
          placeholder="Цена"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
          inputProps={{ min: 0, step: 0.01 }}
        />
      </TableCell>
      <TableCell>
        <TextField
          type="number"
          placeholder="Количество"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          required
          inputProps={{ min: 0, step: 1 }}
        />
      </TableCell>
      <TableCell align="right">
        <LoadingButton
          variant="contained"
          startIcon={<AddIcon />}
          loading={isAdding}
          onClick={handleSubmit}
        >
          Добавить
        </LoadingButton>
      </TableCell>
    </TableRow>
  );
}
