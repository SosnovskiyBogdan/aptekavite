import TableRow from "@mui/material/TableRow";
import TableCell from "@mui/material/TableCell";
import { DeleteMedicineButton } from "./DeleteButtons";

export default function MedicineTable({ medicines }) {
  return (
    <>
      {medicines.map((item) => (
        <TableRow key={item.id} hover>
          <TableCell>{item.id}</TableCell>
          <TableCell>{item.name}</TableCell>
          <TableCell>{item.price}</TableCell>
          <TableCell>{item.quantity}</TableCell>
          <TableCell align="right">
            <DeleteMedicineButton id={item.id} />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}
