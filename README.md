# RC Catherine Web

Aplicación web frontend desarrollada en **React** para operar el flujo comercial, de facturación, cobranzas y despacho del sistema ERP de **Representaciones Catherine** conectado a **RCCatherine API**.

## Funcionalidades principales

* **Ventas y facturación (`VentasPage`):** creación de órdenes de venta desde la interfaz, emisión de comprobantes (`BOLETA` / `FACTURA`) y registro de pagos con actualización en tiempo real del estado, total, monto pagado y saldo pendiente.
* **Seguimiento de estados:** visualización clara del ciclo de cada orden (`RESERVADA` → `FACTURADA` → `DESPACHADA`) y número de tracking de agencia.
* **Integración con el resto del ERP:** navegación integrada con catálogo, clientes, inventario/kardex y despacho/GRE.

## Variables de entorno y ejecución

1. Crea un archivo `.env` en la raíz del proyecto con la URL base de la API:

```env
VITE_API_URL=http://localhost:5000/api

2. Instala dependencias y levanta el servidor de desarrollo:

npm install
npm run dev

3. Para generar el paquete de producción:

npm run build
