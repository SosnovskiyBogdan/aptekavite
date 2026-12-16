import Button from "@mui/material/Button";
import ErrorMessage from "./ErrorMessage";
import { LoadingBlock } from "./Loading";

// idle/loading — спиннер, succeeded — содержимое, failed — ошибка и кнопка "Повторить"
export default function AsyncContent({ status, error, onRetry, children }) {
  if (status === "failed") {
    return (
      <div>
        <ErrorMessage message={error} />
        {onRetry && (
          <Button variant="outlined" onClick={onRetry}>
            Повторить загрузку
          </Button>
        )}
      </div>
    );
  }

  if (status !== "succeeded") {
    return <LoadingBlock loading />;
  }

  return <>{children}</>;
}
