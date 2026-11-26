import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function MainLayout() {
  const { user, logout, hasRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
      { to: "/app", label: "Resumen", roles: ["Administrador", "Vendedor", "Almacenero"] },
      { to: "/app/catalogo", label: "Catálogo y Clientes", roles: ["Administrador", "Vendedor"] },
      { to: "/app/ventas", label: "Cotizaciones y Ventas", roles: ["Administrador", "Vendedor"] },
      { to: "/app/inventario", label: "Inventario y Kardex", roles: ["Administrador", "Almacenero"] },
      { to: "/app/despacho", label: "Despacho / GRE", roles: ["Administrador", "Almacenero"] },
      { to: "/app/trabajadores", label: "Crear trabajador", roles: ["Administrador"] },
    ];
    
  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#070b14", color: "#f8fafc" }}>
      <aside
        style={{
          width: 250,
          minWidth: 250,
          height: "100vh",
          position: "sticky",
          top: 0,
          overflowY: "auto",
          background: "#0b1120",
          borderRight: "1px solid rgba(148, 163, 184, 0.16)",
          padding: 22,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: 17, color: "#ffffff", marginBottom: 4 }}>RC Catherine</div>
          <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 24 }}>
            {user?.nombreCompleto} · <strong style={{ color: "#38bdf8" }}>{user?.rol}</strong>
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {navItems
              .filter((item) => hasRole(...item.roles))
              .map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    style={{
                      padding: "10px 12px",
                      borderRadius: 10,
                      textDecoration: "none",
                      color: active ? "#ffffff" : "#cbd5e1",
                      background: active ? "linear-gradient(135deg, #0284c7 0%, #6366f1 100%)" : "transparent",
                      fontWeight: active ? 700 : 500,
                      fontSize: 14,
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
          </nav>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          style={{
            width: "100%",
            padding: "10px 12px",
            borderRadius: 10,
            border: "1px solid rgba(148, 163, 184, 0.25)",
            background: "#0f172a",
            color: "#f8fafc",
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Cerrar sesión
        </button>
      </aside>

      <main style={{ flex: 1, minWidth: 0, padding: 28 }}>
        <Outlet />
      </main>
    </div>
  );
}