import { NextResponse } from "next/server";
import { requestVentasBackend } from "@/lib/ventas-backend";

export async function GET(request) {
  const json = (body, status) =>
    NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

  const token = request.cookies.get("erp_session")?.value;
  if (!token) return json({ error: "Debes iniciar sesión." }, 401);

  const params = new URLSearchParams();
  const desde = request.nextUrl.searchParams.get("desde");
  const hasta = request.nextUrl.searchParams.get("hasta");
  const motivo = request.nextUrl.searchParams.get("motivo");

  if (desde) params.set("desde", desde);
  if (hasta) params.set("hasta", hasta);
  if (motivo && motivo !== "todos") params.set("motivo", motivo);

  const query = params.toString() ? `?${params.toString()}` : "";

  try {
    const { response, result } = await requestVentasBackend(
      `/Inventario/ReporteMermas${query}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    return json(result, response.status);
  } catch {
    return json(
      { error: "No se pudo conectar con el servicio de reporte de mermas." },
      503,
    );
  }
}
