import { useEffect, useState } from "react";
import http from "../api/http";

const RUTAS_PROVEEDORES = [
  "/Inventario/proveedores",
  "/Catalogo/proveedores",
  "/Compras/proveedores",
];

const RUTAS_AGENCIAS = [
  "/Catalogo/agencias-transporte",
  "/Inventario/agencias-transporte",
  "/Inventario/agencias",
  "/Despacho/agencias-transporte",
];

const RUTAS_INGRESOS = [
  "/Inventario/ingresos",
  "/Inventario/entradas",
  "/Inventario/ingresos-prorrateo",
];

const RUTAS_UNIDADES_SUNAT = [
  "/Catalogo/unidades-medida",
  "/Catalogo/unidades-sunat",
  "/Catalogo/unidades",
];

export default function InventarioPage() {
  const [productos, setProductos] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [agencias, setAgencias] = useState([]);
  const [ingresos, setIngresos] = useState([]);
  const [unidadesSunat, setUnidadesSunat] = useState([]);

  const [rutaProvActiva, setRutaProvActiva] = useState(RUTAS_PROVEEDORES[0]);
  const [rutaAgeActiva, setRutaAgeActiva] = useState(RUTAS_AGENCIAS[0]);
  const [rutaIngActiva, setRutaIngActiva] = useState(RUTAS_INGRESOS[0]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [exitoMsg, setExitoMsg] = useState("");

  // Formulario Proveedor alineado a Proveedor.cs
  const [provForm, setProvForm] = useState({
    ruc: "",
    esInternacional: false,
    razonSocial: "",
    contacto: "",
    telefono: "",
    direccion: "",
  });
  const [guardandoProv, setGuardandoProv] = useState(false);

  // Formulario Agencia de Transporte alineado a CrearAgenciaTransporteDto.cs
  const [ageForm, setAgeForm] = useState({
    ruc: "",
    razonSocial: "",
    direccionAgencia: "",
    telefono: "",
  });
  const [guardandoAge, setGuardandoAge] = useState(false);

  // Formulario Ingreso de Mercadería alineado a DetalleIngresoItemDto.cs
  const [ingresoForm, setIngresoForm] = useState({
    proveedorId: "",
    productoId: "",
    unidadMedidaSunatId: "",
    cantidad: "",
    costoUnitarioFob: "",
    gastoProrrateo: "0",
    observacion: "",
  });
  const [guardandoIng, setGuardandoIng] = useState(false);

  const extraerErrorApi = (err, fallback) => {
    const dataErr = err?.response?.data;
    if (typeof dataErr === "string" && dataErr.trim()) {
      return dataErr;
    }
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

  const getConFallback = async (rutas) => {
    for (const ruta of rutas) {
      try {
        const res = await http.get(ruta);
        return { data: res.data, ruta };
      } catch (err) {
        if (err?.response?.status === 404) {
          continue;
        }
        throw err;
      }
    }
    return { data: [], ruta: rutas[0] };
  };

  const postConFallback = async (rutasIniciales, payload, rutaPreferida) => {
    const ordenadas = [
      rutaPreferida,
      ...rutasIniciales.filter((r) => r !== rutaPreferida),
    ].filter(Boolean);

    let ultimoError = null;
    for (const ruta of ordenadas) {
      try {
        const res = await http.post(ruta, payload);
        return { data: res.data, ruta };
      } catch (err) {
        ultimoError = err;
        const status = err?.response?.status;
        if (status === 404 || status === 405) {
          continue;
        }
        throw err;
      }
    }
    throw ultimoError;
  };

  const cargarTodo = async () => {
    setLoading(true);
    try {
      const [resProd, resProv, resAge, resIng, resUni] =
        await Promise.allSettled([
          http.get("/Catalogo/productos"),
          getConFallback(RUTAS_PROVEEDORES),
          getConFallback(RUTAS_AGENCIAS),
          getConFallback(RUTAS_INGRESOS),
          getConFallback(RUTAS_UNIDADES_SUNAT),
        ]);

      let listaProd = [];
      if (resProd.status === "fulfilled" && Array.isArray(resProd.value.data)) {
        listaProd = resProd.value.data;
        setProductos(listaProd);
      }

      let listaUni = [];
      if (resUni.status === "fulfilled" && Array.isArray(resUni.value.data)) {
        listaUni = resUni.value.data;
        setUnidadesSunat(listaUni);
      }

      if (resProv.status === "fulfilled") {
        const listaProv = Array.isArray(resProv.value.data)
          ? resProv.value.data
          : [];
        setProveedores(listaProv);
        setRutaProvActiva(resProv.value.ruta);
        if (listaProv.length > 0) {
          setIngresoForm((prev) => ({
            ...prev,
            proveedorId: prev.proveedorId || String(listaProv[0].id),
          }));
        }
      }

      if (resAge.status === "fulfilled") {
        setAgencias(
          Array.isArray(resAge.value.data) ? resAge.value.data : []
        );
        setRutaAgeActiva(resAge.value.ruta);
      }

      if (resIng.status === "fulfilled") {
        setIngresos(
          Array.isArray(resIng.value.data) ? resIng.value.data : []
        );
        setRutaIngActiva(resIng.value.ruta);
      }

      if (listaProd.length > 0) {
        const primerProd = listaProd[0];
        const unidadInicial =
          primerProd.unidadBaseId || (listaUni[0]?.id ?? "");
        setIngresoForm((prev) => ({
          ...prev,
          productoId: prev.productoId || String(primerProd.id),
          unidadMedidaSunatId:
            prev.unidadMedidaSunatId ||
            (unidadInicial ? String(unidadInicial) : ""),
        }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarTodo();
  }, []);

  const handleProductoChange = (nuevoProdId) => {
    const prodSeleccionado = productos.find(
      (p) => String(p.id) === String(nuevoProdId)
    );
    const unidadBase = prodSeleccionado?.unidadBaseId
      ? String(prodSeleccionado.unidadBaseId)
      : ingresoForm.unidadMedidaSunatId;

    setIngresoForm((prev) => ({
      ...prev,
      productoId: nuevoProdId,
      unidadMedidaSunatId: unidadBase || prev.unidadMedidaSunatId,
    }));
  };

  const handleCrearProveedor = async (e) => {
    e.preventDefault();
    setGuardandoProv(true);
    setErrorMsg("");
    setExitoMsg("");

    const payload = {
      ruc: provForm.ruc.trim(),
      razonSocial: provForm.razonSocial.trim(),
      direccion: provForm.direccion.trim() || null,
      telefono: provForm.telefono.trim() || null,
      contacto: provForm.contacto.trim() || null,
      esInternacional: Boolean(provForm.esInternacional),
      activo: true,
    };

    try {
      const { ruta } = await postConFallback(
        RUTAS_PROVEEDORES,
        payload,
        rutaProvActiva
      );
      setRutaProvActiva(ruta);
      setProvForm({
        ruc: "",
        esInternacional: false,
        razonSocial: "",
        contacto: "",
        telefono: "",
        direccion: "",
      });
      setExitoMsg("Proveedor registrado correctamente.");
      await cargarTodo();
    } catch (err) {
      setErrorMsg(
        extraerErrorApi(
          err,
          "No se pudo registrar el proveedor. Verifica el endpoint de proveedores en el backend."
        )
      );
    } finally {
      setGuardandoProv(false);
    }
  };

  const handleCrearAgencia = async (e) => {
    e.preventDefault();
    setGuardandoAge(true);
    setErrorMsg("");
    setExitoMsg("");

    const payload = {
      ruc: ageForm.ruc.trim(),
      razonSocial: ageForm.razonSocial.trim(),
      direccionAgencia: ageForm.direccionAgencia.trim(),
      telefono: ageForm.telefono.trim() || null,
    };

    try {
      const { ruta } = await postConFallback(
        RUTAS_AGENCIAS,
        payload,
        rutaAgeActiva
      );
      setRutaAgeActiva(ruta);
      setAgeForm({
        ruc: "",
        razonSocial: "",
        direccionAgencia: "",
        telefono: "",
      });
      setExitoMsg("Agencia de transporte registrada correctamente.");
      await cargarTodo();
    } catch (err) {
      setErrorMsg(
        extraerErrorApi(
          err,
          "No se pudo registrar la agencia de transporte."
        )
      );
    } finally {
      setGuardandoAge(false);
    }
  };

  const handleRegistrarIngreso = async (e) => {
    e.preventDefault();
    setGuardandoIng(true);
    setErrorMsg("");
    setExitoMsg("");

    const provId = Number(ingresoForm.proveedorId);
    const prodId = Number(ingresoForm.productoId);
    const uniId = Number(ingresoForm.unidadMedidaSunatId);
    const cant = Number(ingresoForm.cantidad);
    const costoFob = Number(ingresoForm.costoUnitarioFob);
    const prorrateo = Number(ingresoForm.gastoProrrateo || 0);

    if (!provId || !prodId || !uniId || cant <= 0 || costoFob < 0) {
      setErrorMsg(
        "Selecciona proveedor, producto y unidad SUNAT, y verifica cantidad (> 0) y costo FOB."
      );
      setGuardandoIng(false);
      return;
    }

    const detalleItem = {
      productoId: prodId,
      unidadMedidaSunatId: uniId,
      cantidad: cant,
      costoUnitarioFob: costoFob,
    };

    const payload = {
      proveedorId: provId,
      gastoProrrateoTotal: prorrateo,
      observacion: ingresoForm.observacion.trim() || null,
      detalles: [detalleItem],
      items: [detalleItem],
      detallesIngreso: [detalleItem],
    };

    try {
      const { ruta } = await postConFallback(
        RUTAS_INGRESOS,
        payload,
        rutaIngActiva
      );
      setRutaIngActiva(ruta);
      setIngresoForm((prev) => ({
        ...prev,
        cantidad: "",
        costoUnitarioFob: "",
        gastoProrrateo: "0",
        observacion: "",
      }));
      setExitoMsg(
        "Ingreso de mercadería registrado correctamente en Kardex y Stock."
      );
      await cargarTodo();
    } catch (err) {
      setErrorMsg(
        extraerErrorApi(
          err,
          "No se pudo registrar el ingreso. Revisa los campos del ingreso y equivalencia de unidad."
        )
      );
    } finally {
      setGuardandoIng(false);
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
          Abastecimiento, Transporte & Kardex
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
          Inventario y Kardex
        </h2>
        <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: 14 }}>
          Registra proveedores y agencias de transporte, y controla ingresos con
          prorrateo y stock.
        </p>
      </div>

      {errorMsg && (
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
          {errorMsg}
        </div>
      )}

      {exitoMsg && (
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
          {exitoMsg}
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: 22,
        }}
      >
        {/* Registrar Proveedor */}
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
              ABASTECIMIENTO
            </span>
            <h3
              style={{
                margin: "4px 0 0",
                fontSize: 19,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              Registrar Proveedor
            </h3>
          </div>

          <form
            onSubmit={handleCrearProveedor}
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
                RUC
                <input
                  type="text"
                  maxLength={11}
                  placeholder="20123456762"
                  value={provForm.ruc}
                  onChange={(e) =>
                    setProvForm((prev) => ({ ...prev, ruc: e.target.value }))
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
                Tipo de proveedor
                <select
                  value={provForm.esInternacional ? "true" : "false"}
                  onChange={(e) =>
                    setProvForm((prev) => ({
                      ...prev,
                      esInternacional: e.target.value === "true",
                    }))
                  }
                  style={inputStyle}
                >
                  <option value="false">Nacional</option>
                  <option value="true">Internacional / Importado</option>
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
              Razón Social
              <input
                type="text"
                placeholder="Importadora del Norte SAC"
                value={provForm.razonSocial}
                onChange={(e) =>
                  setProvForm((prev) => ({
                    ...prev,
                    razonSocial: e.target.value,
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
                Contacto
                <input
                  type="text"
                  placeholder="Carlos Vegas"
                  value={provForm.contacto}
                  onChange={(e) =>
                    setProvForm((prev) => ({
                      ...prev,
                      contacto: e.target.value,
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
                  fontSize: 13,
                  fontWeight: 600,
                  color: "#e2e8f0",
                }}
              >
                Teléfono
                <input
                  type="text"
                  placeholder="987654321"
                  value={provForm.telefono}
                  onChange={(e) =>
                    setProvForm((prev) => ({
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
              Dirección
              <input
                type="text"
                placeholder="Av. Salaverry 1234 San Isidro"
                value={provForm.direccion}
                onChange={(e) =>
                  setProvForm((prev) => ({
                    ...prev,
                    direccion: e.target.value,
                  }))
                }
                style={inputStyle}
              />
            </label>

            <button
              type="submit"
              disabled={guardandoProv}
              style={{
                marginTop: 4,
                padding: "11px 16px",
                borderRadius: 10,
                border: "none",
                background: "linear-gradient(135deg, #0284c7 0%, #6366f1 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: guardandoProv ? "not-allowed" : "pointer",
              }}
            >
              {guardandoProv ? "Guardando..." : "Guardar proveedor"}
            </button>
          </form>

          <div style={{ fontSize: 12.5, color: "#94a3b8" }}>
            Proveedores registrados:{" "}
            <strong style={{ color: "#38bdf8" }}>
              {loading ? "..." : proveedores.length}
            </strong>
          </div>
        </section>

        {/* Registrar Agencia de Transporte */}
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
              DESPACHO & GRE
            </span>
            <h3
              style={{
                margin: "4px 0 0",
                fontSize: 19,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              Registrar Agencia de Transporte
            </h3>
          </div>

          <form
            onSubmit={handleCrearAgencia}
            style={{ display: "flex", flexDirection: "column", gap: 12 }}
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
              RUC
              <input
                type="text"
                maxLength={11}
                placeholder="11 dígitos"
                value={ageForm.ruc}
                onChange={(e) =>
                  setAgeForm((prev) => ({ ...prev, ruc: e.target.value }))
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
              Razón Social / Empresa de Transporte
              <input
                type="text"
                placeholder="Ej. Empresa de Transportes Flores S.A."
                value={ageForm.razonSocial}
                onChange={(e) =>
                  setAgeForm((prev) => ({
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
              Teléfono
              <input
                type="text"
                placeholder="Ej. 044-123456"
                value={ageForm.telefono}
                onChange={(e) =>
                  setAgeForm((prev) => ({ ...prev, telefono: e.target.value }))
                }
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
              Dirección / Sucursal
              <input
                type="text"
                placeholder="Dirección o terminal de carga"
                value={ageForm.direccionAgencia}
                onChange={(e) =>
                  setAgeForm((prev) => ({
                    ...prev,
                    direccionAgencia: e.target.value,
                  }))
                }
                required
                style={inputStyle}
              />
            </label>

            <button
              type="submit"
              disabled={guardandoAge}
              style={{
                marginTop: 4,
                padding: "11px 16px",
                borderRadius: 10,
                border: "none",
                background: "linear-gradient(135deg, #7c3aed 0%, #0284c7 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: guardandoAge ? "not-allowed" : "pointer",
              }}
            >
              {guardandoAge ? "Guardando..." : "Guardar agencia"}
            </button>
          </form>

          <div style={{ fontSize: 12.5, color: "#94a3b8" }}>
            Agencias registradas:{" "}
            <strong style={{ color: "#c084fc" }}>
              {loading ? "..." : agencias.length}
            </strong>
          </div>
        </section>
      </div>

      {/* Ingreso de Mercadería con Prorrateo */}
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
            KARDEX & STOCK
          </span>
          <h3
            style={{
              margin: "4px 0 0",
              fontSize: 19,
              fontWeight: 800,
              color: "#ffffff",
            }}
          >
            Ingreso de Mercadería (Prorrateo)
          </h3>
        </div>

        <form
          onSubmit={handleRegistrarIngreso}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(185px, 1fr))",
            gap: 12,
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
            Proveedor
            <select
              value={ingresoForm.proveedorId}
              onChange={(e) =>
                setIngresoForm((prev) => ({
                  ...prev,
                  proveedorId: e.target.value,
                }))
              }
              required
              style={inputStyle}
            >
              <option value="">Selecciona proveedor...</option>
              {proveedores.map((prov) => (
                <option key={prov.id} value={prov.id}>
                  {prov.razonSocial || prov.nombre}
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
            Producto
            <select
              value={ingresoForm.productoId}
              onChange={(e) => handleProductoChange(e.target.value)}
              required
              style={inputStyle}
            >
              <option value="">Selecciona producto...</option>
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
            Unidad SUNAT ID
            {unidadesSunat.length > 0 ? (
              <select
                value={ingresoForm.unidadMedidaSunatId}
                onChange={(e) =>
                  setIngresoForm((prev) => ({
                    ...prev,
                    unidadMedidaSunatId: e.target.value,
                  }))
                }
                required
                style={inputStyle}
              >
                <option value="">Selecciona unidad...</option>
                {unidadesSunat.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.codigo ? `${u.codigo} — ` : ""}
                    {u.nombre || u.descripcion || `Unidad #${u.id}`}
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="number"
                min="1"
                placeholder="ID unidad SUNAT (ej. 1)"
                value={ingresoForm.unidadMedidaSunatId}
                onChange={(e) =>
                  setIngresoForm((prev) => ({
                    ...prev,
                    unidadMedidaSunatId: e.target.value,
                  }))
                }
                required
                style={inputStyle}
              />
            )}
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
            Cantidad
            <input
              type="number"
              step="any"
              min="0.01"
              placeholder="30"
              value={ingresoForm.cantidad}
              onChange={(e) =>
                setIngresoForm((prev) => ({
                  ...prev,
                  cantidad: e.target.value,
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
            Costo unitario FOB (S/)
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="12.50"
              value={ingresoForm.costoUnitarioFob}
              onChange={(e) =>
                setIngresoForm((prev) => ({
                  ...prev,
                  costoUnitarioFob: e.target.value,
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
            Prorrateo (S/)
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={ingresoForm.gastoProrrateo}
              onChange={(e) =>
                setIngresoForm((prev) => ({
                  ...prev,
                  gastoProrrateo: e.target.value,
                }))
              }
              style={inputStyle}
            />
          </label>

          <button
            type="submit"
            disabled={guardandoIng}
            style={{
              padding: "11px 16px",
              borderRadius: 10,
              border: "none",
              background: "linear-gradient(135deg, #0284c7 0%, #6366f1 100%)",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13.5,
              cursor: guardandoIng ? "not-allowed" : "pointer",
            }}
          >
            {guardandoIng ? "Registrando..." : "Registrar ingreso"}
          </button>
        </form>

        {ingresos.length > 0 && (
          <div style={{ fontSize: 12.5, color: "#94a3b8" }}>
            Ingresos registrados:{" "}
            <strong style={{ color: "#38bdf8" }}>{ingresos.length}</strong>
          </div>
        )}
      </section>
    </div>
  );
}