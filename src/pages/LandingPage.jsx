import { Link } from "react-router-dom";

const modulos = [
  {
    tag: "Comercial & Caja",
    titulo: "Cotizaciones, Órdenes y Cobros",
    descripcion:
      "Listas por menor, mayor y precio negociado, reserva automática de stock, pagos mixtos, cierre de caja diario y comprobantes.",
    acento: "#38bdf8",
  },
  {
    tag: "Almacén & Costos",
    titulo: "Prorrateo, Ajustes y Kardex",
    descripcion:
      "Entradas de mercadería con prorrateo de flete, seguro, aranceles y desaduanaje, costo promedio ponderado y alertas de stock mínimo.",
    acento: "#c084fc",
  },
  {
    tag: "Logística GRE",
    titulo: "Despacho y Tracking de Agencia",
    descripcion:
      "Emisión de guías de remisión en transporte público o privado, salida controlada en Kardex y seguimiento de guía de agencia.",
    acento: "#38bdf8",
  },
  {
    tag: "Seguridad RBAC",
    titulo: "Control por Roles Operativos",
    descripcion:
      "Accesos diferenciados mediante JWT para Administrador, Vendedor y Almacenero, con alta de personal gestionada desde el panel.",
    acento: "#c084fc",
  },
];

export default function LandingPage() {
  const scrollToModulos = (e) => {
    e.preventDefault();
    const el = document.getElementById("modulos");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at 18% 12%, rgba(56, 189, 248, 0.18), transparent 42%), radial-gradient(circle at 85% 25%, rgba(192, 132, 252, 0.18), transparent 45%), #070b14",
        color: "#f8fafc",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Barra superior */}
      <header
        style={{
          maxWidth: 1140,
          width: "100%",
          margin: "0 auto",
          padding: "22px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: 18, color: "#ffffff", letterSpacing: "-0.02em" }}>
            Representaciones Catherine
          </div>
          <div style={{ fontSize: 12, color: "#94a3b8" }}>Sistema Integral ERP · POS · SUNAT</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <a
            href="#modulos"
            onClick={scrollToModulos}
            style={{
              padding: "9px 14px",
              borderRadius: 10,
              border: "1px solid rgba(148, 163, 184, 0.24)",
              color: "#e2e8f0",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            Módulos
          </a>
          <Link
            to="/login"
            style={{
              padding: "10px 18px",
              borderRadius: 10,
              background: "linear-gradient(135deg, #0284c7 0%, #6366f1 100%)",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              textDecoration: "none",
              boxShadow: "0 10px 24px rgba(56, 189, 248, 0.24)",
            }}
          >
            Iniciar sesión
          </Link>
        </div>
      </header>

      {/* Hero principal */}
      <section
        style={{
          maxWidth: 1140,
          width: "100%",
          margin: "0 auto",
          padding: "56px 24px 44px",
          display: "grid",
          gap: 20,
        }}
      >
        <span
          style={{
            justifySelf: "start",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
            color: "#38bdf8",
            background: "rgba(56, 189, 248, 0.12)",
            border: "1px solid rgba(56, 189, 248, 0.3)",
            padding: "5px 12px",
            borderRadius: 999,
          }}
        >
          Plataforma Operativa · Representaciones Catherine
        </span>

        <h1
          style={{
            margin: 0,
            maxWidth: 780,
            fontSize: "clamp(32px, 5vw, 52px)",
            lineHeight: 1.08,
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: "-0.03em",
          }}
        >
          Gestión comercial, inventario valorizado y despacho en un solo lugar.
        </h1>

        <p style={{ margin: 0, maxWidth: 660, fontSize: 16, lineHeight: 1.6, color: "#94a3b8" }}>
          Controla cotizaciones, órdenes de venta, caja diaria, prorrateo de costos de importación, Kardex y guías de
          remisión con trazabilidad completa para tu equipo.
        </p>

        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 8 }}>
          <Link
            to="/login"
            style={{
              padding: "13px 22px",
              borderRadius: 12,
              background: "linear-gradient(135deg, #0284c7 0%, #6366f1 100%)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 14,
              textDecoration: "none",
              boxShadow: "0 12px 28px rgba(99, 102, 241, 0.3)",
            }}
          >
            Acceder al sistema →
          </Link>
          <a
            href="#modulos"
            onClick={scrollToModulos}
            style={{
              padding: "13px 20px",
              borderRadius: 12,
              background: "#0f172a",
              border: "1px solid rgba(148, 163, 184, 0.22)",
              color: "#e2e8f0",
              fontWeight: 600,
              fontSize: 14,
              textDecoration: "none",
            }}
          >
            Explorar capacidades
          </a>
        </div>
      </section>

      {/* Tarjetas de módulos */}
      <section
        id="modulos"
        style={{
          maxWidth: 1140,
          width: "100%",
          margin: "0 auto",
          padding: "20px 24px 64px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
            gap: 18,
          }}
        >
          {modulos.map((m) => (
            <div
              key={m.titulo}
              style={{
                background: "rgba(15, 23, 42, 0.9)",
                border: "1px solid rgba(148, 163, 184, 0.18)",
                borderRadius: 16,
                padding: 22,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 700, color: m.acento, letterSpacing: "0.06em" }}>
                {m.tag.toUpperCase()}
              </span>
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "#ffffff" }}>{m.titulo}</h3>
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: "#94a3b8" }}>{m.descripcion}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pie */}
      <footer
        style={{
          marginTop: "auto",
          borderTop: "1px solid rgba(148, 163, 184, 0.14)",
          padding: "18px 24px",
          fontSize: 12.5,
          color: "#64748b",
        }}
      >
        <div
          style={{
            maxWidth: 1140,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <span>Representaciones Catherine · Entorno Operativo</span>
          <Link to="/login" style={{ color: "#94a3b8", textDecoration: "none" }}>
            Portal de acceso →
          </Link>
        </div>
      </footer>
    </div>
  );
}