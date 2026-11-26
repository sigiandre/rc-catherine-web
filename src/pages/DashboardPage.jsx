import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import http from "../api/http";
import { useAuth } from "../context/AuthContext";

export default function DashboardPage() {
  const { user, hasRole } = useAuth();
  const [resumen, setResumen] = useState({
    recaudacionDia: 0,
    stockMinimo: 0,
    productosCount: 0,
    clientesCount: 0,
    guiasCount: 0,
  });
  const [cargando, setCargando] = useState(true);

  const cargarResumen = async () => {
    setCargando(true);
    try {
      const [resProd, resCli, resCaja, resGuias] = await Promise.allSettled([
        http.get("/Catalogo/productos"),
        http.get("/Catalogo/clientes"),
        http.get("/Ventas/caja-resumen"),
        http.get("/Inventario/guias-remision"),
      ]);

      const productos =
        resProd.status === "fulfilled" && Array.isArray(resProd.value.data)
          ? resProd.value.data
          : [];
      const clientes =
        resCli.status === "fulfilled" && Array.isArray(resCli.value.data)
          ? resCli.value.data
          : [];
      const guias =
        resGuias.status === "fulfilled" && Array.isArray(resGuias.value.data)
          ? resGuias.value.data
          : [];

      const stockMinimoCalculado = productos.filter((p) => {
        const actual = Number(p.stockActual ?? p.stock ?? 0);
        const minimo = Number(p.stockMinimo ?? 0);
        return minimo > 0 && actual <= minimo;
      }).length;

      let recaudacion = 0;
      if (resCaja.status === "fulfilled" && resCaja.value.data) {
        recaudacion = Number(
          resCaja.value.data.recaudacionDia ??
            resCaja.value.data.totalDia ??
            resCaja.value.data.recaudacion ??
            0
        );
      }

      setResumen({
        recaudacionDia: recaudacion,
        stockMinimo:
          resCaja.status === "fulfilled" &&
          resCaja.value.data?.productosStockMinimo != null
            ? Number(resCaja.value.data.productosStockMinimo)
            : stockMinimoCalculado,
        productosCount: productos.length,
        clientesCount: clientes.length,
        guiasCount: guias.length,
      });
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarResumen();
  }, []);

  const accesos = [
    {
      to: "/app/catalogo",
      titulo: "Catálogo y Clientes",
      desc: "Productos, clientes y equivalencias SUNAT.",
      acento: "#38bdf8",
      visible: hasRole("Administrador", "Vendedor"),
    },
    {
      to: "/app/ventas",
      titulo: "Cotizaciones y Ventas",
      desc: "Órdenes, caja diaria y notas de crédito/débito.",
      acento: "#c084fc",
      visible: hasRole("Administrador", "Vendedor"),
    },
    {
      to: "/app/inventario",
      titulo: "Inventario y Kardex",
      desc: "Proveedores, agencias, prorrateo y stock.",
      acento: "#38bdf8",
      visible: hasRole("Administrador", "Almacenero"),
    },
    {
      to: "/app/despacho",
      titulo: "Despacho / GRE",
      desc: "Guías de remisión y tracking de agencia.",
      acento: "#c084fc",
      visible: hasRole("Administrador", "Almacenero"),
    },
  ].filter((a) => a.visible);

  const cardStyle = {
    background: "rgba(15, 23, 42, 0.92)",
    backdropFilter: "blur(14px)",
    border: "1px solid rgba(148, 163, 184, 0.2)",
    boxShadow: "0 20px 45px rgba(0, 0, 0, 0.4)",
    borderRadius: 18,
    padding: 22,
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div>
        <span
          style={{
            display: "inline-block",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "#38bdf8",
            background: "rgba(56, 189, 248, 0.12)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            padding: "4px 10px",
            borderRadius: 999,
            marginBottom: 8,
          }}
        >
          Panel Operativo
        </span>
        <h2
          style={{
            margin: 0,
            fontSize: 28,
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: "-0.02em",
          }}
        >
          Bienvenido, {user?.nombreCompleto || user?.nombre || user?.usuario || "Usuario"}
        </h2>
        <p style={{ margin: "6px 0 0", fontSize: 14, color: "#94a3b8" }}>
          Rol activo:{" "}
          <strong style={{ color: "#38bdf8" }}>{user?.rol || "Operador"}</strong> ·
          Representaciones Catherine
        </p>
      </div>

      {/* KPIs principales */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 18,
        }}
      >
        <div style={cardStyle}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>
            Recaudación del Día
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 30,
              fontWeight: 800,
              color: "#38bdf8",
            }}
          >
            {cargando ? "..." : `S/ ${resumen.recaudacionDia.toFixed(2)}`}
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>
            Productos en Stock Mínimo
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 30,
              fontWeight: 800,
              color: "#c084fc",
            }}
          >
            {cargando ? "..." : resumen.stockMinimo}
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>
            Catálogo y Clientes
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 22,
              fontWeight: 800,
              color: "#ffffff",
            }}
          >
            {cargando
              ? "..."
              : `${resumen.productosCount} prod. · ${resumen.clientesCount} cli.`}
          </div>
        </div>

        <div style={cardStyle}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>
            Guías Registradas
          </div>
          <div
            style={{
              marginTop: 8,
              fontSize: 30,
              fontWeight: 800,
              color: "#ffffff",
            }}
          >
            {cargando ? "..." : resumen.guiasCount}
          </div>
        </div>
      </div>

      {/* Accesos rápidos */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 18,
        }}
      >
        {accesos.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            style={{
              ...cardStyle,
              textDecoration: "none",
              display: "flex",
              flexDirection: "column",
              gap: 8,
              transition: "transform 0.15s ease, border-color 0.15s ease",
            }}
          >
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: item.acento,
                letterSpacing: "0.08em",
              }}
            >
              ACCESO DIRECTO
            </span>
            <div style={{ fontSize: 17, fontWeight: 700, color: "#ffffff" }}>
              {item.titulo}
            </div>
            <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.5 }}>
              {item.desc}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}