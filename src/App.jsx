import { lazy, Suspense } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Routes, Route, Navigate } from "react-router-dom";
import Container from "@mui/material/Container";
import { logout, selectCurrentUser } from "./store/authSlice";
import Nav from "./components/Nav";
import { LoadingBlock, LoadingOverlay } from "./components/Loading";

const HomePage = lazy(() => import("./pages/HomePage"));
const SuppliersPage = lazy(() => import("./pages/SuppliersPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));

function App() {
  const dispatch = useDispatch();

  // null — никто не вошёл
  const currentUser = useSelector(selectCurrentUser);

  const handleLogout = () => dispatch(logout());

  // "/" и "/suppliers" — только для вошедших, "/login" и "/register" — только для гостей
  return (
    <>
      <Nav currentUser={currentUser} onLogout={handleLogout} />

      <Container component="main" maxWidth="md" sx={{ py: 4 }}>
        <Suspense fallback={<LoadingBlock loading />}>
          <Routes>
            <Route
              path="/"
              element={
                currentUser ? <HomePage /> : <Navigate to="/login" replace />
              }
            />
            <Route
              path="/suppliers"
              element={
                currentUser ? (
                  <SuppliersPage />
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            <Route
              path="/login"
              element={
                currentUser ? <Navigate to="/" replace /> : <LoginPage />
              }
            />
            <Route
              path="/register"
              element={
                currentUser ? <Navigate to="/" replace /> : <RegisterPage />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Container>

      <LoadingOverlay />
    </>
  );
}

export default App;
