import { useEffect, useState } from "react";
import http from "../api/http";

export default function CatalogoPage() {
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [unidadesSunat, setUnidadesSunat] = useState([]);
  const [loadingInicial, setLoadingInicial] = useState(true);
  const [errorGeneral, setErrorGeneral] = useState("");
  const [exitoGeneral, setExitoGeneral] = useState("");

  // Formulario Nuevo Producto
  const [productoForm, setProductoForm] = useState({
    codigo: "",
    nombre: "",
    descripcion: "",
    categoriaId: "1",
    unidadBaseId: "",
    precioMenor: "",
    precioMayor: "",
    stockMinimo: "",
  });
  const [guardandoProd, setGuardandoProd] = useState(false);

  // Formulario Nuevo Cliente
  const [clienteForm, setClienteForm] = useState({
    numeroDocumento: "",
    razonSocial: "",
    direccion: "",
    telefono: "",
  });
  const [guardandoCli, setGuardandoCli] = useState(false);

  // Equivalencias de Unidades SUNAT
  const [productoEquivId, setProductoEquivId] = useState("");
  const [unidadEquivId, setUnidadEquivId] = useState("");
  const [factorConversion, setFactorConversion] = useState("");
  const [equivalencias, setEquivalencias] = useState([]);
  const [loadingEquiv, setLoadingEquiv] = useState(false);
  const [guardandoEquiv, setGuardandoEquiv] = useState(false);
  const [mensajeEquiv, setMensajeEquiv] = useState({ tipo: "", texto: "" });

  const extraerErrorApi = (err, fallback) => {
    const dataErr = err?.response?.data;
    if (dataErr?.errors && typeof dataErr.errors === "object") {
      const msgs = Object.values(dataErr.errors).flat().filter(Boolean);
      if (msgs.length > 0) return msgs.join(" | ");
    }
    return (
      dataErr?.detail ||
      dataErr?.mensaje ||
      dataErr?.message ||
      dataErr?.title ||
      fallback
    );
  };

  const cargarDatosCatalogo = async () => {
    setLoadingInicial(true);
    try {
      const [resProd, resCli, resUni] = await Promise.allSettled([
        http.get("/Catalogo/productos"),
        http.get("/Catalogo/clientes"),
        http.get("/Catalogo/unidades-sunat"),
      ]);

      const listaProd =
        resProd.status === "fulfilled" && Array.isArray(resProd.value.data)
          ? resProd.value.data
          : [];
      setProductos(listaProd);

      if (resCli.status === "fulfilled") {
        setClientes(Array.isArray(resCli.value.data) ? resCli.value.data : []);
      }

      if (resUni.status === "fulfilled") {
        const listaUni = Array.isArray(resUni.value.data) ? resUni.value.data : [];
        setUnidadesSunat(listaUni);
        if (listaUni.length > 0) {
          const unidadNiu = listaUni.find(
            (u) => String(u.codigo || "").toUpperCase() === "NIU"
          );
          const defectoId = String((unidadNiu || listaUni[0]).id);
          setProductoForm((prev) => ({
            ...prev,
            unidadBaseId: prev.unidadBaseId || defectoId,
          }));
        }
      }

      return listaProd;
    } finally {
      setLoadingInicial(false);
    }
  };

  useEffect(() => {
    cargarDatosCatalogo();
  }, []);

  const handleCrearProducto = async (e) => {
    e.preventDefault();
    setGuardandoProd(true);
    setErrorGeneral("");
    setExitoGeneral("");

    const unidadIdNum = Number(productoForm.unidadBaseId);
    const categoriaIdNum = Number(productoForm.categoriaId || 1);

    if (!unidadIdNum || Number.isNaN(unidadIdNum)) {
      setErrorGeneral("Selecciona una unidad base SUNAT válida.");
      setGuardandoProd(false);
      return;
    }

    const payload = {
      codigo: productoForm.codigo.trim(),
      nombre: productoForm.nombre.trim(),
      descripcion: productoForm.descripcion.trim() || null,
      categoriaId: categoriaIdNum,
      unidadBaseId: unidadIdNum,
      precioMenor: Number(productoForm.precioMenor || 0),
      precioMayor: Number(productoForm.precioMayor || 0),
      costoPromedioPonderado: 0,
      stockFisico: 0,
      stockReservado: 0,
      stockMinimo: Number(productoForm.stockMinimo || 0),
      activo: true,
    };

    try {
      await http.post("/Catalogo/productos", payload);
      setProductoForm((prev) => ({
        codigo: "",
        nombre: "",
        descripcion: "",
        categoriaId: prev.categoriaId || "1",
        unidadBaseId: prev.unidadBaseId,
        precioMenor: "",
        precioMayor: "",
        stockMinimo: "",
      }));
      setExitoGeneral("Producto registrado correctamente.");
      await cargarDatosCatalogo();
    } catch (err) {
      setErrorGeneral(
        extraerErrorApi(
          err,
          "No se pudo registrar el producto. Verifica que exista la categoría y unidad base."
        )
      );
    } finally {
      setGuardandoProd(false);
    }
  };

  const handleCrearCliente = async (e) => {
    e.preventDefault();
    setGuardandoCli(true);
    setErrorGeneral("");
    setExitoGeneral("");

    try {
      await http.post("/Catalogo/clientes", {
        numeroDocumento: clienteForm.numeroDocumento.trim(),
        razonSocial: clienteForm.razonSocial.trim(),
        direccion: clienteForm.direccion.trim(),
        telefono: clienteForm.telefono.trim(),
      });
      setClienteForm({
        numeroDocumento: "",
        razonSocial: "",
        direccion: "",
        telefono: "",
      });
      setExitoGeneral("Cliente registrado correctamente.");
      await cargarDatosCatalogo();
    } catch (err) {
      setErrorGeneral(
        extraerErrorApi(err, "No se pudo registrar el cliente.")
      );
    } finally {
      setGuardandoCli(false);
    }
  };

  const productoSeleccionadoEquiv = productos.find(
    (p) => String(p.id) === String(productoEquivId)
  );

  const cargarEquivalencias = async (prodId, listaProductosActualizada = productos) => {
    if (!prodId) {
      setEquivalencias([]);
      return;
    }

    setLoadingEquiv(true);
    setMensajeEquiv({ tipo: "", texto: "" });

    const prodActual = listaProductosActualizada.find(
      (p) => String(p.id) === String(prodId)
    );

    // Si el producto ya trae equivalencias embebidas, las usamos primero
    if (Array.isArray(prodActual?.equivalencias)) {
      setEquivalencias(prodActual.equivalencias);
      setLoadingEquiv(false);
      return;
    }

    // Intentamos rutas habituales sin mostrar falso error si devuelve 404
    const rutasPosibles = [
      `/Catalogo/productos/${prodId}/equivalencias`,
      `/Catalogo/equivalencias?productoId=${prodId}`,
    ];

    try {
      for (const ruta of rutasPosibles) {
        try {
          const { data } = await http.get(ruta);
          if (Array.isArray(data)) {
            setEquivalencias(data);
            return;
          }
        } catch (innerErr) {
          if (innerErr.response?.status === 404) {
            continue;
          }
          throw innerErr;
        }
      }
      setEquivalencias([]);
    } catch (err) {
      setEquivalencias([]);
      setMensajeEquiv({
        tipo: "error",
        texto: extraerErrorApi(
          err,
          "No se pudieron consultar las equivalencias del producto."
        ),
      });
    } finally {
      setLoadingEquiv(false);
    }
  };

  const handleCambioProductoEquiv = async (e) => {
    const id = e.target.value;
    setProductoEquivId(id);
    setUnidadEquivId("");
    setFactorConversion("");
    await cargarEquivalencias(id);
  };

  const handleRegistrarEquivalencia = async (e) => {
    e.preventDefault();
    setMensajeEquiv({ tipo: "", texto: "" });

    const prodIdNum = Number(productoEquivId);
    const uniIdNum = Number(unidadEquivId);
    const factorNum = Number(factorConversion);

    if (
      !prodIdNum ||
      !uniIdNum ||
      Number.isNaN(factorNum) ||
      factorNum <= 0
    ) {
      setMensajeEquiv({
        tipo: "error",
        texto:
          "Selecciona un producto, una unidad SUNAT y un factor mayor a 0.",
      });
      return;
    }

    setGuardandoEquiv(true);
    try {
      await http.post("/Catalogo/equivalencias", {
        productoId: prodIdNum,
        unidadMedidaSunatId: uniIdNum,
        factorUnidadesBase: factorNum,
      });

      const nuevaListaProd = await cargarDatosCatalogo();
      setUnidadEquivId("");
      setFactorConversion("");
      await cargarEquivalencias(prodIdNum, nuevaListaProd);

      setMensajeEquiv({
        tipo: "exito",
        texto: "Equivalencia SUNAT registrada correctamente.",
      });
    } catch (err) {
      setMensajeEquiv({
        tipo: "error",
        texto: extraerErrorApi(
          err,
          "No se pudo guardar la equivalencia SUNAT."
        ),
      });
    } finally {
      setGuardandoEquiv(false);
    }
  };

  const cardStyle = {
    background: "rgba(15, 23, 42, 0.92)",
    backdropFilter: "blur(14px)",
    border: "1px solid rgba(148, 163, 184, 0.2)",
    boxShadow: "0 20px 45px rgba(0, 0, 0, 0.4)",
    borderRadius: 18,
    padding: 24,
    display: "flex",
    flexDirection: "column",
    gap: 16,
  };

  const inputStyle = {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #334155",
    background: "#0b1120",
    color: "#f8fafc",
    fontSize: 13.5,
    colorScheme: "dark",
    width: "100%",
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
          Catálogo & Clientes
        </span>
        <h2
          style={{
            margin: 0,
            fontSize: 26,
            fontWeight: 800,
            color: "#ffffff",
            letterSpacing: "-0.02em",
          }}
        >
          Catálogo Maestro y Equivalencias SUNAT
        </h2>
        <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: 14 }}>
          Registra productos y clientes, y configura factores de conversión entre
          unidades SUNAT.
        </p>
      </div>

      {errorGeneral && (
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 10,
            background: "rgba(239, 68, 68, 0.14)",
            border: "1px solid rgba(239, 68, 68, 0.4)",
            color: "#fca5a5",
            fontSize: 13.5,
          }}
        >
          {errorGeneral}
        </div>
      )}

      {exitoGeneral && (
        <div
          style={{
            padding: "12px 14px",
            borderRadius: 10,
            background: "rgba(34, 197, 94, 0.14)",
            border: "1px solid rgba(34, 197, 94, 0.4)",
            color: "#86efac",
            fontSize: 13.5,
          }}
        >
          {exitoGeneral}
        </div>
      )}

      {/* Formularios de Nuevo Producto y Nuevo Cliente */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: 22,
        }}
      >
        {/* Nuevo Producto */}
        <section style={cardStyle}>
          <div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "#38bdf8",
                letterSpacing: "0.08em",
              }}
            >
              CATÁLOGO
            </span>
            <h3
              style={{
                margin: "4px 0 0",
                fontSize: 19,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              Nuevo Producto
            </h3>
          </div>

          <form
            onSubmit={handleCrearProducto}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                Código
                <input
                  type="text"
                  placeholder="Ej. INS-001"
                  value={productoForm.codigo}
                  onChange={(e) =>
                    setProductoForm((prev) => ({
                      ...prev,
                      codigo: e.target.value,
                    }))
                  }
                  required
                  style={inputStyle}
                />
              </label>

              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                Unidad base SUNAT
                <select
                  value={productoForm.unidadBaseId}
                  onChange={(e) =>
                    setProductoForm((prev) => ({
                      ...prev,
                      unidadBaseId: e.target.value,
                    }))
                  }
                  required
                  style={inputStyle}
                >
                  <option value="">Selecciona unidad...</option>
                  {unidadesSunat.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.codigo} - {u.descripcion || u.nombre}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
                color: "#e2e8f0",
              }}
            >
              Nombre del producto
              <input
                type="text"
                placeholder="Ej. Suela EVA expandida negra"
                value={productoForm.nombre}
                onChange={(e) =>
                  setProductoForm((prev) => ({
                    ...prev,
                    nombre: e.target.value,
                  }))
                }
                required
                style={inputStyle}
              />
            </label>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                Categoría ID
                <input
                  type="number"
                  min="1"
                  placeholder="1"
                  value={productoForm.categoriaId}
                  onChange={(e) =>
                    setProductoForm((prev) => ({
                      ...prev,
                      categoriaId: e.target.value,
                    }))
                  }
                  required
                  style={inputStyle}
                />
              </label>

              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                Descripción (opcional)
                <input
                  type="text"
                  placeholder="Detalle o presentación"
                  value={productoForm.descripcion}
                  onChange={(e) =>
                    setProductoForm((prev) => ({
                      ...prev,
                      descripcion: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 10,
              }}
            >
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                P. Menor (S/)
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={productoForm.precioMenor}
                  onChange={(e) =>
                    setProductoForm((prev) => ({
                      ...prev,
                      precioMenor: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>

              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                P. Mayor (S/)
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={productoForm.precioMayor}
                  onChange={(e) =>
                    setProductoForm((prev) => ({
                      ...prev,
                      precioMayor: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>

              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                Stock mín.
                <input
                  type="number"
                  step="any"
                  min="0"
                  placeholder="0"
                  value={productoForm.stockMinimo}
                  onChange={(e) =>
                    setProductoForm((prev) => ({
                      ...prev,
                      stockMinimo: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={guardandoProd}
              style={{
                marginTop: 4,
                padding: "11px 16px",
                borderRadius: 10,
                border: "none",
                background: "linear-gradient(135deg, #0284c7 0%, #6366f1 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: guardandoProd ? "not-allowed" : "pointer",
              }}
            >
              {guardandoProd ? "Guardando..." : "Guardar producto"}
            </button>
          </form>

          <div style={{ fontSize: 12.5, color: "#94a3b8" }}>
            Productos registrados:{" "}
            <strong style={{ color: "#38bdf8" }}>
              {loadingInicial ? "..." : productos.length}
            </strong>
          </div>
        </section>

        {/* Nuevo Cliente */}
        <section style={cardStyle}>
          <div>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                color: "#c084fc",
                letterSpacing: "0.08em",
              }}
            >
              CARTERA
            </span>
            <h3
              style={{
                margin: "4px 0 0",
                fontSize: 19,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              Nuevo Cliente
            </h3>
          </div>

          <form
            onSubmit={handleCrearCliente}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
              }}
            >
              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                RUC / DNI
                <input
                  type="text"
                  maxLength={11}
                  placeholder="20604512891"
                  value={clienteForm.numeroDocumento}
                  onChange={(e) =>
                    setClienteForm((prev) => ({
                      ...prev,
                      numeroDocumento: e.target.value,
                    }))
                  }
                  required
                  style={inputStyle}
                />
              </label>

              <label
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                Teléfono
                <input
                  type="text"
                  placeholder="948112233"
                  value={clienteForm.telefono}
                  onChange={(e) =>
                    setClienteForm((prev) => ({
                      ...prev,
                      telefono: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>
            </div>

            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
                color: "#e2e8f0",
              }}
            >
              Razón Social / Nombre completo
              <input
                type="text"
                placeholder="Ej. Calzados Trujillo E.I.R.L."
                value={clienteForm.razonSocial}
                onChange={(e) =>
                  setClienteForm((prev) => ({
                    ...prev,
                    razonSocial: e.target.value,
                  }))
                }
                required
                style={inputStyle}
              />
            </label>

            <label
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 6,
                fontSize: 13,
                fontWeight: 600,
                color: "#e2e8f0",
              }}
            >
              Dirección
              <input
                type="text"
                placeholder="Ej. Av. España 1420, Trujillo"
                value={clienteForm.direccion}
                onChange={(e) =>
                  setClienteForm((prev) => ({
                    ...prev,
                    direccion: e.target.value,
                  }))
                }
                style={inputStyle}
              />
            </label>

            <button
              type="submit"
              disabled={guardandoCli}
              style={{
                marginTop: 4,
                padding: "11px 16px",
                borderRadius: 10,
                border: "none",
                background: "linear-gradient(135deg, #7c3aed 0%, #0284c7 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: guardandoCli ? "not-allowed" : "pointer",
              }}
            >
              {guardandoCli ? "Guardando..." : "Guardar cliente"}
            </button>
          </form>

          <div style={{ fontSize: 12.5, color: "#94a3b8" }}>
            Clientes registrados:{" "}
            <strong style={{ color: "#c084fc" }}>
              {loadingInicial ? "..." : clientes.length}
            </strong>
          </div>
        </section>
      </div>

      {/* Bloque Equivalencias de Unidades SUNAT */}
      <section style={cardStyle}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 12,
            flexWrap: "wrap",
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
                marginBottom: 8,
              }}
            >
              Conversiones SUNAT
            </span>
            <h3
              style={{
                margin: 0,
                fontSize: 19,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              Equivalencias de Unidades (Ej. Caja BX → 50 NIU)
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "#94a3b8" }}>
              Define cuántas unidades base equivale cada presentación para ventas
              o compras.
            </p>
          </div>

          {productoSeleccionadoEquiv && (
            <div
              style={{
                padding: "8px 12px",
                borderRadius: 10,
                background: "#0b1120",
                border: "1px solid rgba(56, 189, 248, 0.28)",
                fontSize: 12.5,
                color: "#cbd5e1",
              }}
            >
              Unidad base:{" "}
              <strong style={{ color: "#38bdf8" }}>
                {productoSeleccionadoEquiv.unidadBase?.codigo ||
                  productoSeleccionadoEquiv.unidadBaseCodigo ||
                  "NIU"}
              </strong>
            </div>
          )}
        </div>

        {mensajeEquiv.texto && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: 10,
              fontSize: 13,
              background:
                mensajeEquiv.tipo === "exito"
                  ? "rgba(34, 197, 94, 0.14)"
                  : "rgba(239, 68, 68, 0.14)",
              border:
                mensajeEquiv.tipo === "exito"
                  ? "1px solid rgba(34, 197, 94, 0.4)"
                  : "1px solid rgba(239, 68, 68, 0.4)",
              color: mensajeEquiv.tipo === "exito" ? "#86efac" : "#fca5a5",
            }}
          >
            {mensajeEquiv.texto}
          </div>
        )}

        <form
          onSubmit={handleRegistrarEquivalencia}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 14,
            alignItems: "end",
          }}
        >
          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: "#e2e8f0",
            }}
          >
            Producto
            <select
              value={productoEquivId}
              onChange={handleCambioProductoEquiv}
              required
              style={inputStyle}
            >
              <option value="">Selecciona un producto...</option>
              {productos.map((prod) => (
                <option key={prod.id} value={prod.id}>
                  {prod.codigo ? `${prod.codigo} — ` : ""}
                  {prod.nombre}
                </option>
              ))}
            </select>
          </label>

          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: "#e2e8f0",
            }}
          >
            Unidad equivalente SUNAT
            <select
              value={unidadEquivId}
              onChange={(e) => setUnidadEquivId(e.target.value)}
              required
              style={inputStyle}
            >
              <option value="">Selecciona unidad...</option>
              {unidadesSunat.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.codigo ? `${u.codigo} - ` : ""}
                  {u.descripcion || u.nombre}
                </option>
              ))}
            </select>
          </label>

          <label
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              fontSize: 13,
              fontWeight: 600,
              color: "#e2e8f0",
            }}
          >
            Factor en unidad base
            <input
              type="number"
              step="any"
              min="0.0001"
              placeholder="Ej. 50"
              value={factorConversion}
              onChange={(e) => setFactorConversion(e.target.value)}
              required
              style={inputStyle}
            />
          </label>

          <button
            type="submit"
            disabled={guardandoEquiv}
            style={{
              padding: "11px 16px",
              borderRadius: 10,
              border: "none",
              background: "linear-gradient(135deg, #7c3aed 0%, #0284c7 100%)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13.5,
              cursor: guardandoEquiv ? "not-allowed" : "pointer",
              opacity: guardandoEquiv ? 0.75 : 1,
            }}
          >
            {guardandoEquiv ? "Guardando..." : "Guardar equivalencia"}
          </button>
        </form>

        {productoEquivId && (
          <div
            style={{
              borderTop: "1px solid rgba(148, 163, 184, 0.14)",
              paddingTop: 14,
            }}
          >
            {loadingEquiv ? (
              <div style={{ fontSize: 13, color: "#94a3b8" }}>
                Cargando equivalencias...
              </div>
            ) : equivalencias.length === 0 ? (
              <div style={{ fontSize: 13, color: "#94a3b8" }}>
                Este producto aún no tiene equivalencias registradas.
              </div>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {equivalencias.map((eq, i) => {
                  const unidadLabel =
                    eq.unidadSunat?.codigo ||
                    eq.unidadEquivalente?.codigo ||
                    eq.unidadCodigo ||
                    eq.unidadSunatCodigo ||
                    eq.unidadNombre ||
                    "UND";
                  const factorVal =
                    eq.factorConversion ??
                    eq.factor ??
                    eq.cantidadEquivalente ??
                    1;
                  const baseLabel =
                    productoSeleccionadoEquiv?.unidadBase?.codigo ||
                    productoSeleccionadoEquiv?.unidadBaseCodigo ||
                    "und. base";

                  return (
                    <div
                      key={eq.id ?? `${unidadLabel}-${i}`}
                      style={{
                        padding: "9px 14px",
                        borderRadius: 12,
                        background: "#0b1120",
                        border: "1px solid rgba(192, 132, 252, 0.28)",
                        fontSize: 13,
                        color: "#e2e8f0",
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <span>1</span>
                      <strong style={{ color: "#c084fc" }}>{unidadLabel}</strong>
                      <span>=</span>
                      <strong style={{ color: "#38bdf8" }}>{factorVal}</strong>
                      <span style={{ color: "#94a3b8" }}>{baseLabel}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}