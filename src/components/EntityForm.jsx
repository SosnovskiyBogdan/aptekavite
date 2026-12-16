import { useId, useState } from "react";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import AddIcon from "@mui/icons-material/Add";
import { LoadingButton } from "./Loading";

const buildEmpty = (fields) =>
  Object.fromEntries(fields.map((field) => [field.name, ""]));

// Универсальная форма: поля строятся по описанию fields = [{ name, label, type? }]
export default function EntityForm({
  fields,
  onSubmit,
  onCancel,
  loading = false,
  submitText = "Добавить",
}) {
  const formId = useId();
  const [values, setValues] = useState(() => buildEmpty(fields));

  const handleChange = (name, value) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = (event) => {
    event.preventDefault();
    // Поля очищаются только после успеха; при ошибке ввод сохраняется
    Promise.resolve(onSubmit(values))
      .then(() => setValues(buildEmpty(fields)))
      .catch(() => {});
  };

  return (
    <Stack component="form" onSubmit={handleSubmit} spacing={2}>
      {fields.map((field) => (
        <TextField
          key={field.name}
          id={`${formId}-${field.name}`}
          label={field.label}
          type={field.type ?? "text"}
          value={values[field.name]}
          onChange={(e) => handleChange(field.name, e.target.value)}
          required={field.required}
        />
      ))}
      <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
        {onCancel && <Button onClick={onCancel}>Отмена</Button>}
        <LoadingButton
          type="submit"
          variant="contained"
          startIcon={<AddIcon />}
          loading={loading}
        >
          {submitText}
        </LoadingButton>
      </Stack>
    </Stack>
  );
}
