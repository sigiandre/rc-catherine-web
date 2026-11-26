import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import http from "../api/http";

export default function RegisterPage({ embedded = false }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nombreCompleto: "",
    dni: "",
    usuario: "",
    password: "",
    confirmarPassword: "",
    rol: "Administrador",
  });

  const [error, setError] = useState("");
  const [exito, setExito] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setExito("");

    if (form.password !== form.confirmarPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    if (form.password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await http.post("/Auth/trabajadores", {
        nombreCompleto: form.nombreCompleto,
        dni: form.dni,
        usuario: form.usuario,
        password: form.password,
        rol: form.rol,
      });

      setExito(
        embedded
          ? `Trabajador ${data.nombreCompleto} (${data.rol}) creado correctamente.`
          : `Cuenta creada para ${data.nombreCompleto} (${data.rol}). Redirigiendo al login...`
      );

      if (embedded) {
        setForm({
          nombreCompleto: "",
          dni: "",
          usuario: "",
          password: "",
          confirmarPassword: "",
          rol: "Almacenero",
        });
      } else {
        setTimeout(() => navigate("/login"), 1200);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setError("Ya existen usuarios en el sistema: inicia sesión como Administrador para crear nuevas cuentas.");
      } else {
        setError(err.response?.data?.mensaje || "No se pudo completar el registro.");
      }
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    padding: "11px 13px",
    borderRadius: 10,
    border: "1px solid #334155",
    background: "#0b1120",
    color: "#f8fafc",
    fontSize: 14,
    outline: "none",
    width: "100%",
  };

  return (
    <div
      style={{
        minHeight: embedded ? "calc(100vh - 56px)" : "100vh",
        display: "grid",
        placeItems: "center",
        justifyItems: "center",
        padding: embedded ? "12px 16px" : 20,
        background: embedded
          ? "radial-gradient(circle at 50% 25%, rgba(139, 92, 246, 0.14), transparent 55%)"
          : "radial-gradient(circle at 15% 20%, rgba(139, 92, 246, 0.18), transparent 42%), radial-gradient(circle at 85% 85%, rgba(56, 189, 248, 0.16), transparent 45%), #070b14",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          width: "100%",
          maxWidth: embedded ? 560 : 440,
          background: "rgba(15, 23, 42, 0.92)",
          backdropFilter: "blur(14px)",
          border: "1px solid rgba(148, 163, 184, 0.22)",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.55), 0 0 36px rgba(139, 92, 246, 0.12)",
          borderRadius: 18,
          padding: 32,
          display: "flex",
          flexDirection: "column",
          gap: 15,
        }}
      >
        <div>
          <span
            style={{
              display: "inline-block",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#c084fc",
              background: "rgba(192, 132, 252, 0.12)",
              border: "1px solid rgba(192, 132, 252, 0.3)",
              padding: "4px 10px",
              borderRadius: 999,
              marginBottom: 10,
            }}
          >
            {embedded ? "Gestión de Equipo" : "Alta de Personal"}
          </span>
          <h2 style={{ margin: 0, fontSize: 24, fontWeight: 800, color: "#ffffff", letterSpacing: "-0.02em" }}>
            {embedded ? "Registrar Trabajador · RC Catherine" : "Crear Cuenta · RC Catherine"}
          </h2>
          <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: 14 }}>
            {embedded
              ? "Asigna credenciales y rol operativo para tu equipo"
              : "Configura un acceso con rol operativo para el sistema"}
          </p>
        </div>

        {error && (
          <div
            style={{
              background: "rgba(239, 68, 68, 0.14)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#fca5a5",
              padding: "10px 12px",
              borderRadius: 10,
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {exito && (
          <div
            style={{
              background: "rgba(34, 197, 94, 0.14)",
              border: "1px solid rgba(34, 197, 94, 0.4)",
              color: "#86efac",
              padding: "10px 12px",
              borderRadius: 10,
              fontSize: 13,
            }}
          >
            {exito}
          </div>
        )}

        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>
          Nombre completo
          <input
            type="text"
            name="nombreCompleto"
            value={form.nombreCompleto}
            onChange={handleChange}
            placeholder="Ej. Andre Díaz"
            required
            style={inputStyle}
          />
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>
            DNI
            <input
              type="text"
              name="dni"
              maxLength={8}
              value={form.dni}
              onChange={handleChange}
              placeholder="8 dígitos"
              required
              style={inputStyle}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>
            Rol
            <select name="rol" value={form.rol} onChange={handleChange} style={inputStyle}>
              <option value="Administrador">Administrador</option>
              <option value="Vendedor">Vendedor</option>
              <option value="Almacenero">Almacenero</option>
            </select>
          </label>
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>
          Usuario
          <input
            type="text"
            name="usuario"
            value={form.usuario}
            onChange={handleChange}
            placeholder="Ej. almacenero1"
            required
            style={inputStyle}
          />
        </label>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>
            Contraseña
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Mín. 6 caracteres"
              required
              style={inputStyle}
            />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600, color: "#e2e8f0" }}>
            Confirmar
            <input
              type="password"
              name="confirmarPassword"
              value={form.confirmarPassword}
              onChange={handleChange}
              placeholder="Repite la clave"
              required
              style={inputStyle}
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            marginTop: 6,
            padding: "12px 16px",
            borderRadius: 10,
            border: "none",
            background: "linear-gradient(135deg, #7c3aed 0%, #0284c7 100%)",
            color: "#ffffff",
            fontWeight: 700,
            fontSize: 14,
            cursor: loading ? "not-allowed" : "pointer",
            boxShadow: "0 10px 24px rgba(124, 58, 237, 0.28)",
            opacity: loading ? 0.75 : 1,
          }}
        >
          {loading ? "Creando cuenta..." : embedded ? "Registrar trabajador" : "Registrar cuenta"}
        </button>

        {!embedded && (
          <p style={{ margin: "4px 0 0", textAlign: "center", fontSize: 13, color: "#94a3b8" }}>
            ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
          </p>
        )}
      </form>
    </div>
  );
}