import { useEffect, useState } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

function obtenerTokenLocal() {
  const clavesDirectas = ["token", "accessToken", "authToken", "jwt", "rc_token"];
  for (const clave of clavesDirectas) {
    const val = localStorage.getItem(clave);
    if (val && val !== "null" && val !== "undefined") {
      return val.replace(/^"|"$/g, "");
    }
  }

  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    const raw = localStorage.getItem(k);
    if (!raw) continue;
    if (raw.startsWith("eyJ")) return raw.replace(/^"|"$/g, "");
    try {
      const parsed = JSON.parse(raw);
      const encontrado =
        parsed?.token ||
        parsed?.accessToken ||
        parsed?.data?.token ||
        parsed?.user?.token;
      if (encontrado) return String(encontrado).replace(/^"|"$/g, "");
    } catch {
      // ignorar valores no JSON
    }
  }
  return "";
}

export default function VentasPage() {
  const [ordenes, setOrdenes] = useState([]);
  const [loadingOrdenes, setLoadingOrdenes] = useState(false);
  const [submittingOrden, setSubmittingOrden] = useState(false);
  const [submittingComprobante, setSubmittingComprobante] = useState(false);
  const [submittingPago, setSubmittingPago] = useState(false);
  const [banner, setBanner] = useState(null);

  const [formOrden, setFormOrden] = useState({
    cotizacionId: "",
    clienteId: 1,
    direccionEntregaId: "",
    productoId: 1,
    unidadMedidaSunatId: 1,
    cantidad: 5,
    tipoListaPrecio: "MENOR",
    precioPersonalizado: "",
  });

  const [formComprobante, setFormComprobante] = useState({
    ordenVentaId: "",
    tipoComprobante: "BOLETA",
  });

  const [formPago, setFormPago] = useState({
    ordenVentaId: "",
    metodoPago: "EFECTIVO",
    monto: "",
    numeroOperacion: "",
  });

  const getHeaders = () => {
    const token = obtenerTokenLocal();
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const cargarOrdenes = async () => {
    setLoadingOrdenes(true);
    try {
      const res = await fetch(`${API_BASE}/Ventas/ordenes`, {
        headers: getHeaders(),
      });

      if (res.status === 401) {
        throw new Error(
          "401 No autorizado: inicia sesión nuevamente o revisa la clave donde se guarda el JWT en localStorage."
        );
      }
      if (!res.ok) {
        throw new Error(`Error ${res.status} al cargar órdenes de venta`);
      }

      const data = await res.json();
      setOrdenes(Array.isArray(data) ? data : []);
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setLoadingOrdenes(false);
    }
  };

  useEffect(() => {
    cargarOrdenes();
  }, []);

  const handleCrearOrdenVenta = async (e) => {
    e.preventDefault();
    setSubmittingOrden(true);
    setBanner(null);

    const cotizacionIdNum =
      formOrden.cotizacionId !== "" ? Number(formOrden.cotizacionId) : null;
    const direccionIdNum =
      formOrden.direccionEntregaId !== ""
        ? Number(formOrden.direccionEntregaId)
        : null;

    const itemPayload = {
      productoId: Number(formOrden.productoId),
      unidadMedidaSunatId: Number(formOrden.unidadMedidaSunatId),
      cantidad: Number(formOrden.cantidad),
      tipoListaPrecio: formOrden.tipoListaPrecio,
      precioPersonalizado:
        formOrden.tipoListaPrecio === "PERSONALIZADO" &&
        formOrden.precioPersonalizado !== ""
          ? Number(formOrden.precioPersonalizado)
          : null,
    };

    const payload = {
      cotizacionId: cotizacionIdNum,
      clienteId: Number(formOrden.clienteId),
      direccionEntregaId: direccionIdNum,
      items: cotizacionIdNum ? [] : [itemPayload],
    };

    try {
      const res = await fetch(`${API_BASE}/Ventas/ordenes`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.mensaje || data.message || `Error ${res.status} al crear orden.`
        );
      }

      const nuevoId = data.id ?? data.Id ?? "";
      setBanner({
        type: "success",
        text: `Orden ${data.numeroOrden ?? data.NumeroOrden ?? ""} registrada (ID #${nuevoId}) en estado ${data.estado ?? data.Estado ?? "RESERVADA"}.`,
      });

      if (nuevoId) {
        setFormComprobante((prev) => ({ ...prev, ordenVentaId: String(nuevoId) }));
        setFormPago((prev) => ({ ...prev, ordenVentaId: String(nuevoId) }));
      }

      await cargarOrdenes();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSubmittingOrden(false);
    }
  };

  const handleEmitirComprobante = async (e) => {
    e.preventDefault();
    setSubmittingComprobante(true);
    setBanner(null);

    try {
      const res = await fetch(`${API_BASE}/Ventas/comprobantes`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          ordenVentaId: Number(formComprobante.ordenVentaId),
          tipoComprobante: formComprobante.tipoComprobante,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.mensaje || data.message || `Error ${res.status} al emitir comprobante.`
        );
      }

      setBanner({
        type: "success",
        text: `Comprobante ${data.serie ?? data.Serie ?? ""}-${data.correlativo ?? data.Correlativo ?? ""} emitido. Orden pasada a FACTURADA.`,
      });

      await cargarOrdenes();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSubmittingComprobante(false);
    }
  };

  const handleRegistrarPago = async (e) => {
    e.preventDefault();
    setSubmittingPago(true);
    setBanner(null);

    try {
      const res = await fetch(`${API_BASE}/Ventas/pagos`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          ordenVentaId: Number(formPago.ordenVentaId),
          pagos: [
            {
              metodoPago: formPago.metodoPago,
              monto: Number(formPago.monto),
              numeroOperacion: formPago.numeroOperacion || null,
            },
          ],
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data.mensaje || data.message || `Error ${res.status} al registrar pago.`
        );
      }

      setBanner({
        type: "success",
        text: `Pago registrado correctamente en la Orden #${formPago.ordenVentaId}.`,
      });

      setFormPago((prev) => ({ ...prev, monto: "", numeroOperacion: "" }));
      await cargarOrdenes();
    } catch (err) {
      setBanner({ type: "error", text: err.message });
    } finally {
      setSubmittingPago(false);
    }
  };

  return (
    <div className="ventas-erp-wrap">
      <style>{`
        .ventas-erp-wrap {
          padding: 24px 28px;
          color: #f1f5f9;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          max-width: 1280px;
          margin: 0 auto;
        }
        .ventas-badge {
          display: inline-block;
          background: rgba(99, 102, 241, 0.18);
          color: #a5b4fc;
          border: 1px solid rgba(99, 102, 241, 0.35);
          padding: 4px 10px;
          border-radius: 6px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .ventas-title {
          margin: 10px 0 4px;
          font-size: 28px;
          font-weight: 700;
          color: #ffffff;
        }
        .ventas-subtitle {
          margin: 0 0 18px;
          font-size: 14px;
          color: #94a3b8;
        }
        .ventas-banner {
          padding: 12px 16px;
          border-radius: 10px;
          margin-bottom: 18px;
          font-size: 13.5px;
          font-weight: 500;
        }
        .ventas-banner--ok {
          background: rgba(16, 185, 129, 0.14);
          border: 1px solid rgba(16, 185, 129, 0.4);
          color: #6ee7b7;
        }
        .ventas-banner--err {
          background: rgba(244, 63, 94, 0.14);
          border: 1px solid rgba(244, 63, 94, 0.45);
          color: #fda4af;
        }
        .ventas-grid-2 {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
          gap: 18px;
          margin-bottom: 18px;
        }
        .ventas-card {
          background: rgba(15, 23, 42, 0.88);
          border: 1px solid rgba(148, 163, 184, 0.16);
          border-radius: 14px;
          padding: 20px;
          margin-bottom: 18px;
          box-shadow: 0 10px 25px rgba(0, 0, 0, 0.25);
        }
        .ventas-card__head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }
        .ventas-card__eyebrow {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #818cf8;
          margin-bottom: 2px;
        }
        .ventas-card__title {
          margin: 0;
          font-size: 18px;
          font-weight: 700;
          color: #f8fafc;
        }
        .ventas-fields-3 {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
          gap: 12px;
          margin-bottom: 12px;
        }
        .ventas-fields-4 {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 12px;
          margin-bottom: 12px;
        }
        .ventas-field label {
          display: block;
          font-size: 12px;
          color: #94a3b8;
          margin-bottom: 5px;
          font-weight: 500;
        }
        .ventas-input,
        .ventas-select {
          width: 100%;
          box-sizing: border-box;
          background: #090d16;
          color: #f8fafc;
          border: 1px solid #283548;
          border-radius: 8px;
          padding: 9px 11px;
          font-size: 13.5px;
          outline: none;
          transition: border-color 0.15s ease;
        }
        .ventas-input:focus,
        .ventas-select:focus {
          border-color: #6366f1;
        }
        .ventas-btn {
          border: none;
          border-radius: 8px;
          padding: 10px 16px;
          font-size: 13.5px;
          font-weight: 600;
          color: #ffffff;
          cursor: pointer;
          transition: opacity 0.15s ease, transform 0.1s ease;
        }
        .ventas-btn:hover:not(:disabled) {
          opacity: 0.92;
        }
        .ventas-btn:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }
        .ventas-btn--primary {
          background: linear-gradient(135deg, #4f46e5, #6366f1);
        }
        .ventas-btn--success {
          background: linear-gradient(135deg, #059669, #10b981);
        }
        .ventas-btn--violet {
          background: linear-gradient(135deg, #7c3aed, #8b5cf6);
        }
        .ventas-btn--ghost {
          background: #1e293b;
          border: 1px solid #334155;
          padding: 7px 12px;
          font-size: 12.5px;
        }
        .ventas-table-wrap {
          overflow-x: auto;
        }
        .ventas-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13.5px;
        }
        .ventas-table th {
          text-align: left;
          padding: 10px 12px;
          font-size: 11.5px;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          color: #94a3b8;
          border-bottom: 1px solid #1e293b;
        }
        .ventas-table td {
          padding: 11px 12px;
          border-bottom: 1px solid rgba(30, 41, 59, 0.65);
          color: #e2e8f0;
        }
        .ventas-pill {
          display: inline-block;
          padding: 3px 9px;
          border-radius: 999px;
          font-size: 11.5px;
          font-weight: 700;
          background: rgba(99, 102, 241, 0.18);
          color: #a5b4fc;
        }
        .ventas-pill--facturada {
          background: rgba(16, 185, 129, 0.18);
          color: #6ee7b7;
        }
        .ventas-pill--despachada {
          background: rgba(14, 165, 233, 0.18);
          color: #7dd3fc;
        }
      `}</style>

      <span className="ventas-badge">Ventas &amp; Facturación</span>
      <h1 className="ventas-title">Órdenes de Venta y Comprobantes</h1>
      <p className="ventas-subtitle">
        Crea órdenes de venta reales en PostgreSQL, emite comprobantes (FACTURADA) y registra pagos.
      </p>

      {banner && (
        <div
          className={`ventas-banner ${
            banner.type === "success" ? "ventas-banner--ok" : "ventas-banner--err"
          }`}
        >
          {banner.text}
        </div>
      )}

      {/* 1. Nueva Orden de Venta */}
      <form onSubmit={handleCrearOrdenVenta} className="ventas-card">
        <div className="ventas-card__head">
          <div>
            <div className="ventas-card__eyebrow">Operación Comercial</div>
            <h2 className="ventas-card__title">Nueva Orden de Venta</h2>
          </div>
        </div>

        <div className="ventas-fields-3">
          <div className="ventas-field">
            <label>Cotización ID (opcional, Aprobada)</label>
            <input
              type="number"
              className="ventas-input"
              placeholder="Vacío para venta directa"
              value={formOrden.cotizacionId}
              onChange={(e) =>
                setFormOrden((p) => ({ ...p, cotizacionId: e.target.value }))
              }
            />
          </div>

          <div className="ventas-field">
            <label>Cliente ID</label>
            <input
              type="number"
              className="ventas-input"
              value={formOrden.clienteId}
              onChange={(e) =>
                setFormOrden((p) => ({ ...p, clienteId: e.target.value }))
              }
              required
            />
          </div>

          <div className="ventas-field">
            <label>Dirección Entrega ID (opcional)</label>
            <input
              type="number"
              className="ventas-input"
              placeholder="Opcional"
              value={formOrden.direccionEntregaId}
              onChange={(e) =>
                setFormOrden((p) => ({ ...p, direccionEntregaId: e.target.value }))
              }
            />
          </div>
        </div>

        {!formOrden.cotizacionId && (
          <div className="ventas-fields-4">
            <div className="ventas-field">
              <label>Producto ID</label>
              <input
                type="number"
                className="ventas-input"
                value={formOrden.productoId}
                onChange={(e) =>
                  setFormOrden((p) => ({ ...p, productoId: e.target.value }))
                }
                required
              />
            </div>

            <div className="ventas-field">
              <label>Unidad SUNAT ID</label>
              <input
                type="number"
                className="ventas-input"
                value={formOrden.unidadMedidaSunatId}
                onChange={(e) =>
                  setFormOrden((p) => ({
                    ...p,
                    unidadMedidaSunatId: e.target.value,
                  }))
                }
                required
              />
            </div>

            <div className="ventas-field">
              <label>Cantidad</label>
              <input
                type="number"
                step="0.01"
                className="ventas-input"
                value={formOrden.cantidad}
                onChange={(e) =>
                  setFormOrden((p) => ({ ...p, cantidad: e.target.value }))
                }
                required
              />
            </div>

            <div className="ventas-field">
              <label>Lista de precio</label>
              <select
                className="ventas-select"
                value={formOrden.tipoListaPrecio}
                onChange={(e) =>
                  setFormOrden((p) => ({ ...p, tipoListaPrecio: e.target.value }))
                }
              >
                <option value="MENOR">MENOR</option>
                <option value="MAYOR">MAYOR</option>
                <option value="PERSONALIZADO">PERSONALIZADO</option>
              </select>
            </div>

            {formOrden.tipoListaPrecio === "PERSONALIZADO" && (
              <div className="ventas-field">
                <label>Precio personalizado (S/)</label>
                <input
                  type="number"
                  step="0.01"
                  className="ventas-input"
                  value={formOrden.precioPersonalizado}
                  onChange={(e) =>
                    setFormOrden((p) => ({
                      ...p,
                      precioPersonalizado: e.target.value,
                    }))
                  }
                  required
                />
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={submittingOrden}
          className="ventas-btn ventas-btn--primary"
        >
          {submittingOrden ? "Guardando orden..." : "Crear orden de venta"}
        </button>
      </form>

      {/* 2 y 3. Facturación y Pagos lado a lado */}
      <div className="ventas-grid-2">
        <form onSubmit={handleEmitirComprobante} className="ventas-card" style={{ marginBottom: 0 }}>
          <div className="ventas-card__eyebrow">SUNAT / Comprobantes</div>
          <h2 className="ventas-card__title" style={{ marginBottom: 14 }}>
            Emitir Comprobante
          </h2>

          <div className="ventas-fields-3">
            <div className="ventas-field">
              <label>Orden de Venta ID</label>
              <input
                type="number"
                className="ventas-input"
                value={formComprobante.ordenVentaId}
                onChange={(e) =>
                  setFormComprobante((p) => ({
                    ...p,
                    ordenVentaId: e.target.value,
                  }))
                }
                required
              />
            </div>

            <div className="ventas-field">
              <label>Tipo Comprobante</label>
              <select
                className="ventas-select"
                value={formComprobante.tipoComprobante}
                onChange={(e) =>
                  setFormComprobante((p) => ({
                    ...p,
                    tipoComprobante: e.target.value,
                  }))
                }
              >
                <option value="BOLETA">BOLETA</option>
                <option value="FACTURA">FACTURA</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingComprobante}
            className="ventas-btn ventas-btn--success"
          >
            {submittingComprobante ? "Emitiendo..." : "Emitir comprobante"}
          </button>
        </form>

        <form onSubmit={handleRegistrarPago} className="ventas-card" style={{ marginBottom: 0 }}>
          <div className="ventas-card__eyebrow">Caja y Cobranzas</div>
          <h2 className="ventas-card__title" style={{ marginBottom: 14 }}>
            Registrar Pago
          </h2>

          <div className="ventas-fields-3">
            <div className="ventas-field">
              <label>Orden ID</label>
              <input
                type="number"
                className="ventas-input"
                value={formPago.ordenVentaId}
                onChange={(e) =>
                  setFormPago((p) => ({ ...p, ordenVentaId: e.target.value }))
                }
                required
              />
            </div>

            <div className="ventas-field">
              <label>Método</label>
              <select
                className="ventas-select"
                value={formPago.metodoPago}
                onChange={(e) =>
                  setFormPago((p) => ({ ...p, metodoPago: e.target.value }))
                }
              >
                <option value="EFECTIVO">EFECTIVO</option>
                <option value="YAPE">YAPE</option>
                <option value="PLIN">PLIN</option>
                <option value="TRANSFERENCIA">TRANSFERENCIA</option>
              </select>
            </div>

            <div className="ventas-field">
              <label>Monto (S/)</label>
              <input
                type="number"
                step="0.01"
                className="ventas-input"
                value={formPago.monto}
                onChange={(e) =>
                  setFormPago((p) => ({ ...p, monto: e.target.value }))
                }
                required
              />
            </div>
          </div>

          <div className="ventas-fields-3">
            <div className="ventas-field">
              <label>N° Operación (opcional)</label>
              <input
                type="text"
                className="ventas-input"
                value={formPago.numeroOperacion}
                onChange={(e) =>
                  setFormPago((p) => ({
                    ...p,
                    numeroOperacion: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingPago}
            className="ventas-btn ventas-btn--violet"
          >
            {submittingPago ? "Registrando..." : "Registrar pago"}
          </button>
        </form>
      </div>

      {/* 4. Listado de Órdenes de Venta */}
      <div className="ventas-card">
        <div className="ventas-card__head">
          <div>
            <div className="ventas-card__eyebrow">Base de Datos · OrdenesVenta</div>
            <h2 className="ventas-card__title">Órdenes de Venta ({ordenes.length})</h2>
          </div>

          <button
            type="button"
            onClick={cargarOrdenes}
            className="ventas-btn ventas-btn--ghost"
          >
            {loadingOrdenes ? "Actualizando..." : "Refrescar lista"}
          </button>
        </div>

        <div className="ventas-table-wrap">
          <table className="ventas-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>N° Orden</th>
                <th>Estado</th>
                <th>Total</th>
                <th>Pagado</th>
                <th>Saldo</th>
                <th>Tracking</th>
              </tr>
            </thead>
            <tbody>
              {ordenes.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: "center", color: "#94a3b8" }}>
                    No hay órdenes de venta cargadas aún.
                  </td>
                </tr>
              ) : (
                ordenes.map((o) => {
                  const id = o.id ?? o.Id;
                  const numero = o.numeroOrden ?? o.NumeroOrden;
                  const estado = String(o.estado ?? o.Estado ?? "");
                  const total = Number(o.total ?? o.Total ?? 0);
                  const pagado = Number(o.montoPagado ?? o.MontoPagado ?? 0);
                  const saldo = Number(o.saldoPendiente ?? o.SaldoPendiente ?? 0);
                  const tracking = o.numeroGuiaAgencia ?? o.NumeroGuiaAgencia;

                  const pillClass =
                    estado === "DESPACHADA"
                      ? "ventas-pill ventas-pill--despachada"
                      : estado === "FACTURADA"
                      ? "ventas-pill ventas-pill--facturada"
                      : "ventas-pill";

                  return (
                    <tr key={id}>
                      <td>#{id}</td>
                      <td style={{ fontWeight: 600 }}>{numero}</td>
                      <td>
                        <span className={pillClass}>{estado || "—"}</span>
                      </td>
                      <td>S/ {total.toFixed(2)}</td>
                      <td>S/ {pagado.toFixed(2)}</td>
                      <td>S/ {saldo.toFixed(2)}</td>
                      <td style={{ fontFamily: "monospace", color: "#6ee7b7" }}>
                        {tracking || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}