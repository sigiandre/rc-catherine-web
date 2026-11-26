import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import CatalogoPage from "./pages/CatalogoPage";
import VentasPage from "./pages/VentasPage";
import InventarioPage from "./pages/InventarioPage";
import DespachoPage from "./pages/DespachoPage";

function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, hasRole } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !hasRole(...roles)) return <Navigate to="/app" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          <Route
            path="/app"
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardPage />} />
            <Route
              path="catalogo"
              element={
                <ProtectedRoute roles={["Administrador", "Vendedor"]}>
                  <CatalogoPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="ventas"
              element={
                <ProtectedRoute roles={["Administrador", "Vendedor"]}>
                  <VentasPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="inventario"
              element={
                <ProtectedRoute roles={["Administrador", "Almacenero"]}>
                  <InventarioPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="despacho"
              element={
                <ProtectedRoute roles={["Administrador", "Almacenero"]}>
                  <DespachoPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="trabajadores"
              element={
                <ProtectedRoute roles={["Administrador"]}>
                  <RegisterPage embedded />
                </ProtectedRoute>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}