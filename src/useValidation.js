import { useState } from "react";

function validate(field) {
  const { name, value, validity } = field;
  if (validity.badInput) return "Введите число";
  if (!value.trim()) return "Заполните поле";
  if (name === "login" && !/^[\p{L}\d_.-]{3,32}$/u.test(value))
    return "От 3 до 32 символов. Допустимы буквы, цифры и . _ -";
  if (
    name === "password" &&
    ((field.autocomplete === "new-password" && value.length < 8) ||
      value.length > 128)
  )
    return "Введите от 8 до 128 символов";
  if (
    name === "phone" &&
    (!/^\+?[\d ()-]{6,25}$/.test(value) || value.replace(/\D/g, "").length < 6)
  )
    return "Пример номера +375 29 123 45 67";
  if (!validity.valid)
    return name === "price"
      ? "Цена от 0,01 до 10 000 000, до двух знаков после запятой"
      : "Целое число от 0 до 10 000 000";
  return "";
}

export function useValidation() {
  const [errors, setErrors] = useState({});
  // При отправке показываем все ошибки сразу и переводим фокус на первое неверное поле.
  function check(form) {
    const next = {};
    let first;
    for (const field of form.querySelectorAll("input[name]")) {
      const error = validate(field);
      if (error) {
        next[field.name] = error;
        first ??= field;
      }
    }
    setErrors(next);
    first?.focus();
    return !first;
  }
  // Передаём в TextField свойства Material UI и проверяем отдельное поле при потере фокуса.
  function bind(name, hint = "") {
    return {
      error: !!errors[name],
      helperText: errors[name] || hint,
      onBlur: (e) => {
        const error = validate(e.target);
        setErrors((prev) => ({ ...prev, [name]: error }));
      },
      onChange: () => {
        if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
      },
    };
  }
  return { check, bind, reset: () => setErrors({}) };
}
