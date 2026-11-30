import { redirect } from "next/navigation";

export default function ReporteStockBajoPage() {
  redirect("/inventario?vista=critico");
}
