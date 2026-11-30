import { NextResponse } from "next/server";
import { requestVentasBackend } from "@/lib/ventas-backend";

export async function GET(request) {
  const json = (body, status) =>
    NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

  const token = request.cookies.get("erp_session")?.value;
  if (!token) return json({ error: "Debes iniciar sesión." }, 401);

  const params = new URLSearchParams();
  const isbn = request.nextUrl.searchParams.get("isbn");
  const desde = request.nextUrl.searchParams.get("desde");
  const hasta = request.nextUrl.searchParams.get("hasta");

  if (isbn) params.set("isbn", isbn);
  if (desde) params.set("desde", desde);
  if (hasta) params.set("hasta", hasta);

  const query = params.toString() ? `?${params.toString()}` : "";

  try {
    const { response, result } = await requestVentasBackend(
      `/Inventario/ConsultarMovimientos${query}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    const bodyOut = result?.detalle
      ? { ...result, error: `${result.error || "Error"} (${result.detalle})` }
      : result;
    return json(bodyOut, response.status);
  } catch {
    return json(
      { error: "No se pudo conectar con el servicio de movimientos de inventario." },
      503,
    );
  }
}

export async function POST(request) {
  const json = (body, status) =>
    NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

  const token = request.cookies.get("erp_session")?.value;
  if (!token) return json({ error: "Debes iniciar sesión." }, 401);

  const body = await request.json().catch(() => null);
  const isbn = String(body?.isbn || "").trim();
  const tipoMovimiento = String(body?.tipoMovimiento || "").trim().slice(0, 30);
  const cantidad = Number(body?.cantidad);
  const motivo = String(body?.motivo || "").trim().slice(0, 255);
  const nuevoEstante = body?.nuevoEstante ? String(body.nuevoEstante).trim() : null;

  if (!isbn || !tipoMovimiento || !Number.isFinite(cantidad) || cantidad === 0) {
    return json(
      {
        success: false,
        error: "ISBN, tipo de movimiento y una cantidad distinta de cero son obligatorios.",
      },
      400,
    );
  }

  try {
    const { response, result } = await requestVentasBackend(
      "/Inventario/RegistrarMovimiento",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          isbn,
          tipoMovimiento,
          cantidad,
          motivo: motivo || "Movimiento operativo",
          nuevoEstante,
        }),
      },
    );
    const bodyOut = result?.detalle
      ? { ...result, error: `${result.error || "Error"} (${result.detalle})` }
      : result;
    return json(bodyOut, response.status);
  } catch {
    return json(
      { success: false, error: "No se pudo conectar con el servicio de inventario." },
      503,
    );
  }
}
