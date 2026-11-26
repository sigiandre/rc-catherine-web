import { useEffect, useState } from "react";
import http from "../api/http";

const STORAGE_KEY_GUIAS = "rc_catherine_guias_sesion";

const RUTAS_AGENCIAS = [
  "/Catalogo/agencias-transporte",
  "/Inventario/agencias-transporte",
  "/Despacho/agencias-transporte",
];

const RUTAS_ORDENES = [
  "/Ventas/pendientes-despacho",
  "/Ventas/ordenes",
];

const leerGuiasGuardadas = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GUIAS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export default function DespachoPage() {
  const [agencias, setAgencias] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [guias, setGuias] = useState(() => leerGuiasGuardadas());

  const [rutaAgeActiva, setRutaAgeActiva] = useState(RUTAS_AGENCIAS[0]);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [exitoMsg, setExitoMsg] = useState("");

  // Formulario Nueva Guía de Despacho (alineado a EmitirGuiaRemisionDto)
  const [guiaForm, setGuiaForm] = useState({
    ordenVentaId: "",
    fechaTraslado: new Date().toISOString().slice(0, 16),
    modalidadTransporte: "PUBLICO",
    agenciaTransporteId: "",
    puntoPartida: "Av. América Sur 1420, Trujillo",
    puntoLlegada: "Av. Industrial 450, Parque Industrial, Trujillo",
    motivoTraslado: "VENTA",
    numeroBultos: "1",
    pesoBrutoTotalKg: "10.00",
    placaVehiculo: "",
    licenciaConductor: "",
    dniConductor: "",
    nombresApellidosConductor: "",
  });
  const [guardandoGuia, setGuardandoGuia] = useState(false);

  // Formulario Tracking de Agencia (PATCH /Ventas/ordenes/{ordenId}/tracking-agencia)
  const [trackingForm, setTrackingForm] = useState({
    ordenId: "",
    numeroGuiaAgencia: "",
  });
  const [guardandoTracking, setGuardandoTracking] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_GUIAS, JSON.stringify(guias));
    } catch {
      // Ignora errores de almacenamiento local
    }
  }, [guias]);

  const extraerErrorApi = (err, fallback) => {
    const dataErr = err?.response?.data;
    if (typeof dataErr === "string" && dataErr.trim()) return dataErr;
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

  const getListaConFallback = async (rutas) => {
    for (const ruta of rutas) {
      try {
        const res = await http.get(ruta);
        const raw = res.data;
        const lista = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.items)
          ? raw.items
          : Array.isArray(raw?.data)
          ? raw.data
          : [];
        return { data: lista, ruta };
      } catch (err) {
        if (err?.response?.status === 404) continue;
        throw err;
      }
    }
    return { data: [], ruta: rutas[0] };
  };

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [resAge, resOrd] = await Promise.allSettled([
        getListaConFallback(RUTAS_AGENCIAS),
        getListaConFallback(RUTAS_ORDENES),
      ]);

      if (resAge.status === "fulfilled") {
        const listaAge = resAge.value.data;
        setAgencias(listaAge);
        setRutaAgeActiva(resAge.value.ruta);
        if (listaAge.length > 0) {
          setGuiaForm((prev) => ({
            ...prev,
            agenciaTransporteId:
              prev.agenciaTransporteId || String(listaAge[0].id),
          }));
        }
      }

      if (resOrd.status === "fulfilled") {
        const listaOrd = resOrd.value.data;
        setOrdenes(listaOrd);
        if (listaOrd.length > 0) {
          const primeraId = String(listaOrd[0].id);
          setGuiaForm((prev) => ({
            ...prev,
            ordenVentaId: prev.ordenVentaId || primeraId,
          }));
          setTrackingForm((prev) => ({
            ...prev,
            ordenId: prev.ordenId || primeraId,
          }));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleRegistrarGuia = async (e) => {
    e.preventDefault();
    setGuardandoGuia(true);
    setErrorMsg("");
    setExitoMsg("");

    const ordenVentaIdNum = Number(guiaForm.ordenVentaId);
    const puntoPartida = guiaForm.puntoPartida.trim();
    const puntoLlegada = guiaForm.puntoLlegada.trim();

    if (!ordenVentaIdNum || ordenVentaIdNum <= 0) {
      setErrorMsg("Ingresa o selecciona un ID de Orden de Venta válido.");
      setGuardandoGuia(false);
      return;
    }

    if (!puntoPartida || !puntoLlegada) {
      setErrorMsg("Completa el punto de partida y el punto de llegada.");
      setGuardandoGuia(false);
      return;
    }

    const esPrivado = guiaForm.modalidadTransporte === "PRIVADO";

    const payload = {
      ordenVentaId: ordenVentaIdNum,
      fechaTraslado: guiaForm.fechaTraslado
        ? new Date(guiaForm.fechaTraslado).toISOString()
        : new Date().toISOString(),
      puntoPartida,
      puntoLlegada,
      motivoTraslado: (guiaForm.motivoTraslado || "VENTA").trim(),
      numeroBultos: Math.max(1, Number(guiaForm.numeroBultos) || 1),
      pesoBrutoTotalKg: Math.max(0, Number(guiaForm.pesoBrutoTotalKg) || 0),
      modalidadTransporte: esPrivado ? "PRIVADO" : "PUBLICO",
      agenciaTransporteId:
        !esPrivado && guiaForm.agenciaTransporteId
          ? Number(guiaForm.agenciaTransporteId)
          : null,
      placaVehiculo: esPrivado ? guiaForm.placaVehiculo.trim() || null : null,
      licenciaConductor: esPrivado
        ? guiaForm.licenciaConductor.trim() || null
        : null,
      dniConductor: esPrivado ? guiaForm.dniConductor.trim() || null : null,
      nombresApellidosConductor: esPrivado
        ? guiaForm.nombresApellidosConductor.trim() || null
        : null,
    };

    try {
      const res = await http.post("/Ventas/guias-remision", payload);
      const creada = res.data;

      const nuevaGuia = {
        id: creada?.id ?? Date.now(),
        ordenVentaId: creada?.ordenVentaId ?? ordenVentaIdNum,
        serie: creada?.serie || "T001",
        correlativo: creada?.correlativo || String(creada?.id ?? "").padStart(7, "0"),
        modalidadTransporte: creada?.modalidadTransporte || payload.modalidadTransporte,
        puntoPartida: creada?.puntoPartida || puntoPartida,
        puntoLlegada: creada?.puntoLlegada || puntoLlegada,
        estadoSunat: creada?.estadoSunat || "PENDIENTE_ENVIO",
        numeroGuiaAgencia: "",
      };

      setGuias((prev) => [nuevaGuia, ...prev]);
      setTrackingForm((prev) => ({
        ...prev,
        ordenId: String(ordenVentaIdNum),
      }));
      setExitoMsg(
        `Guía de remisión registrada en base de datos (ID #${nuevaGuia.id} · Orden #${ordenVentaIdNum}).`
      );
      cargarDatos();
    } catch (err) {
      setErrorMsg(
        extraerErrorApi(err, "No se pudo registrar la guía de remisión.")
      );
    } finally {
      setGuardandoGuia(false);
    }
  };

  const handleGuardarTracking = async (e) => {
    e.preventDefault();
    setGuardandoTracking(true);
    setErrorMsg("");
    setExitoMsg("");

    const ordenIdNum = Number(trackingForm.ordenId);
    const numeroGuiaAgencia = trackingForm.numeroGuiaAgencia.trim();

    if (!ordenIdNum || ordenIdNum <= 0 || !numeroGuiaAgencia) {
      setErrorMsg(
        "Selecciona o ingresa la Orden de Venta y el número de guía / tracking de agencia."
      );
      setGuardandoTracking(false);
      return;
    }

    try {
      await http.patch(`/Ventas/ordenes/${ordenIdNum}/tracking-agencia`, {
        numeroGuiaAgencia,
      });

      setGuias((prev) =>
        prev.map((g) =>
          Number(g.ordenVentaId) === ordenIdNum
            ? { ...g, numeroGuiaAgencia }
            : g
        )
      );
      setTrackingForm((prev) => ({ ...prev, numeroGuiaAgencia: "" }));
      setExitoMsg(
        `Tracking de agencia (${numeroGuiaAgencia}) guardado en la Orden #${ordenIdNum}.`
      );
      cargarDatos();
    } catch (err) {
      setErrorMsg(
        extraerErrorApi(err, "No se pudo actualizar el tracking de agencia.")
      );
    } finally {
      setGuardandoTracking(false);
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
          LOGÍSTICA & GRE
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
          Despacho y Tracking de Agencia
        </h2>
        <p style={{ margin: "6px 0 0", color: "#94a3b8", fontSize: 14 }}>
          Emite guías de remisión en PostgreSQL y registra el número de guía o
          tracking de agencia sobre la orden de venta.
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
        {/* Nueva Guía de Despacho */}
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
              GUÍA DE REMISIÓN
            </span>
            <h3
              style={{
                margin: "4px 0 0",
                fontSize: 19,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              Nueva Guía de Despacho
            </h3>
          </div>

          <form
            onSubmit={handleRegistrarGuia}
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
                Orden de Venta
                {ordenes.length > 0 ? (
                  <select
                    value={guiaForm.ordenVentaId}
                    onChange={(e) =>
                      setGuiaForm((prev) => ({
                        ...prev,
                        ordenVentaId: e.target.value,
                      }))
                    }
                    style={inputStyle}
                  >
                    {ordenes.map((o) => (
                      <option key={o.id} value={o.id}>
                        Orden #{o.id}{" "}
                        {o.cliente?.razonSocial || o.cliente?.nombre
                          ? `— ${o.cliente?.razonSocial || o.cliente?.nombre}`
                          : ""}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="number"
                    min="1"
                    placeholder="Ej. 1"
                    value={guiaForm.ordenVentaId}
                    onChange={(e) =>
                      setGuiaForm((prev) => ({
                        ...prev,
                        ordenVentaId: e.target.value,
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
                Fecha de traslado
                <input
                  type="datetime-local"
                  value={guiaForm.fechaTraslado}
                  onChange={(e) =>
                    setGuiaForm((prev) => ({
                      ...prev,
                      fechaTraslado: e.target.value,
                    }))
                  }
                  required
                  style={inputStyle}
                />
              </label>
            </div>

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
                Modalidad
                <select
                  value={guiaForm.modalidadTransporte}
                  onChange={(e) =>
                    setGuiaForm((prev) => ({
                      ...prev,
                      modalidadTransporte: e.target.value,
                    }))
                  }
                  style={inputStyle}
                >
                  <option value="PUBLICO">Transporte Público</option>
                  <option value="PRIVADO">Transporte Privado</option>
                </select>
              </label>

              {guiaForm.modalidadTransporte === "PUBLICO" ? (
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
                  Agencia de Transporte
                  <select
                    value={guiaForm.agenciaTransporteId}
                    onChange={(e) =>
                      setGuiaForm((prev) => ({
                        ...prev,
                        agenciaTransporteId: e.target.value,
                      }))
                    }
                    style={inputStyle}
                  >
                    <option value="">
                      {loading ? "Cargando..." : "Selecciona agencia"}
                    </option>
                    {agencias.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.razonSocial || a.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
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
                  Placa vehículo
                  <input
                    type="text"
                    placeholder="Ej. ABC-123"
                    value={guiaForm.placaVehiculo}
                    onChange={(e) =>
                      setGuiaForm((prev) => ({
                        ...prev,
                        placaVehiculo: e.target.value,
                      }))
                    }
                    style={inputStyle}
                  />
                </label>
              )}
            </div>

            {guiaForm.modalidadTransporte === "PRIVADO" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr",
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
                  DNI conductor
                  <input
                    type="text"
                    value={guiaForm.dniConductor}
                    onChange={(e) =>
                      setGuiaForm((prev) => ({
                        ...prev,
                        dniConductor: e.target.value,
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
                  Licencia
                  <input
                    type="text"
                    value={guiaForm.licenciaConductor}
                    onChange={(e) =>
                      setGuiaForm((prev) => ({
                        ...prev,
                        licenciaConductor: e.target.value,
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
                  Conductor
                  <input
                    type="text"
                    value={guiaForm.nombresApellidosConductor}
                    onChange={(e) =>
                      setGuiaForm((prev) => ({
                        ...prev,
                        nombresApellidosConductor: e.target.value,
                      }))
                    }
                    style={inputStyle}
                  />
                </label>
              </div>
            )}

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
                Punto de partida
                <input
                  type="text"
                  value={guiaForm.puntoPartida}
                  onChange={(e) =>
                    setGuiaForm((prev) => ({
                      ...prev,
                      puntoPartida: e.target.value,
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
                Punto de llegada
                <input
                  type="text"
                  value={guiaForm.puntoLlegada}
                  onChange={(e) =>
                    setGuiaForm((prev) => ({
                      ...prev,
                      puntoLlegada: e.target.value,
                    }))
                  }
                  required
                  style={inputStyle}
                />
              </label>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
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
                Motivo
                <input
                  type="text"
                  value={guiaForm.motivoTraslado}
                  onChange={(e) =>
                    setGuiaForm((prev) => ({
                      ...prev,
                      motivoTraslado: e.target.value,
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
                N° bultos
                <input
                  type="number"
                  min="1"
                  value={guiaForm.numeroBultos}
                  onChange={(e) =>
                    setGuiaForm((prev) => ({
                      ...prev,
                      numeroBultos: e.target.value,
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
                Peso bruto (kg)
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={guiaForm.pesoBrutoTotalKg}
                  onChange={(e) =>
                    setGuiaForm((prev) => ({
                      ...prev,
                      pesoBrutoTotalKg: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={guardandoGuia}
              style={{
                marginTop: 4,
                padding: "11px 16px",
                borderRadius: 10,
                border: "none",
                background: "linear-gradient(135deg, #0284c7 0%, #6366f1 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: guardandoGuia ? "not-allowed" : "pointer",
              }}
            >
              {guardandoGuia ? "Registrando..." : "Registrar guía"}
            </button>
          </form>
        </section>

        {/* Actualizar Tracking de Agencia */}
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
              SEGUIMIENTO
            </span>
            <h3
              style={{
                margin: "4px 0 0",
                fontSize: 19,
                fontWeight: 800,
                color: "#ffffff",
              }}
            >
              Actualizar Tracking de Agencia
            </h3>
          </div>

          <form
            onSubmit={handleGuardarTracking}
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
              Orden de venta / Guía emitida
              {ordenes.length > 0 ? (
                <select
                  value={trackingForm.ordenId}
                  onChange={(e) =>
                    setTrackingForm((prev) => ({
                      ...prev,
                      ordenId: e.target.value,
                    }))
                  }
                  style={inputStyle}
                >
                  {ordenes.map((o) => (
                    <option key={o.id} value={o.id}>
                      Orden #{o.id}{" "}
                      {o.numeroGuiaAgencia
                        ? `(Tracking: ${o.numeroGuiaAgencia})`
                        : ""}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="number"
                  min="1"
                  placeholder="Ej. 1"
                  value={trackingForm.ordenId}
                  onChange={(e) =>
                    setTrackingForm((prev) => ({
                      ...prev,
                      ordenId: e.target.value,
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
              Número de guía / tracking agencia
              <input
                type="text"
                placeholder="Ej. TRK-998877"
                value={trackingForm.numeroGuiaAgencia}
                onChange={(e) =>
                  setTrackingForm((prev) => ({
                    ...prev,
                    numeroGuiaAgencia: e.target.value,
                  }))
                }
                required
                style={inputStyle}
              />
            </label>

            <button
              type="submit"
              disabled={guardandoTracking}
              style={{
                marginTop: 4,
                padding: "11px 16px",
                borderRadius: 10,
                border: "none",
                background: "linear-gradient(135deg, #7c3aed 0%, #0284c7 100%)",
                color: "#ffffff",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: guardandoTracking ? "not-allowed" : "pointer",
              }}
            >
              {guardandoTracking ? "Guardando..." : "Guardar tracking"}
            </button>
          </form>

          <div style={{ fontSize: 12.5, color: "#94a3b8" }}>
            <strong style={{ color: "#e2e8f0" }}>
              Guías emitidas en esta sesión ({guias.length})
            </strong>
            {guias.length > 0 && (
              <div
                style={{
                  marginTop: 6,
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                }}
              >
                {guias.map((g) => (
                  <div key={g.id}>
                    Orden #{g.ordenVentaId} · {g.serie}-{g.correlativo} —{" "}
                    {g.estadoSunat}
                    {g.numeroGuiaAgencia
                      ? ` · Tracking: ${g.numeroGuiaAgencia}`
                      : ""}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}