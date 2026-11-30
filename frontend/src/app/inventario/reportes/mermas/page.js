"use client";

import { useState, useEffect, useMemo } from "react";
import ErpModuleShell from "@/components/ErpModuleShell";
import ErpIcon from "@/components/ErpIcon";
import InventarioNav from "@/components/InventarioNav";
import { money } from "@/lib/dashboard";
import { createCsv } from "@/lib/csv";

const MOTIVOS_MERMA = [
  "Humedad / Daño físico",
  "Páginas rotas / Defecto editorial",
  "Extravío / Robo",
  "Devolución dañada",
];

const DATOS_MERMAS_BASE = [
  {
    id: "MRM-2026-001",
    fecha: "2026-11-02",
    isbn: "978-84-376-0494-7",
    titulo: "Cien Años de Soledad",
    categoria: "Ficción",
    motivo: "Humedad / Daño físico",
    cantidad: 3,
    costoUnitario: 11200,
    responsable: "Camila Rojas",
    documentoRef: "ACT-MER-104",
  },
  {
    id: "MRM-2026-002",
    fecha: "2026-11-05",
    isbn: "978-84-206-8562-4",
    titulo: "Don Quijote de la Mancha",
    categoria: "Clásicos",
    motivo: "Páginas rotas / Defecto editorial",
    cantidad: 2,
    costoUnitario: 15400,
    responsable: "Matías Fuentes",
    documentoRef: "ACT-MER-105",
  },
  {
    id: "MRM-2026-003",
    fecha: "2026-11-08",
    isbn: "978-84-376-0188-5",
    titulo: "Ficciones",
    categoria: "Cuentos",
    motivo: "Extravío / Robo",
    cantidad: 4,
    costoUnitario: 8900,
    responsable: "Sofía Valenzuela",
    documentoRef: "ACT-MER-106",
  },
  {
    id: "MRM-2026-004",
    fecha: "2026-11-11",
    isbn: "978-956-247-456-1",
    titulo: "La Casa de los Espíritus",
    categoria: "Novela",
    motivo: "Devolución dañada",
    cantidad: 2,
    costoUnitario: 10500,
    responsable: "Camila Rojas",
    documentoRef: "NC-DEV-089",
  },
  {
    id: "MRM-2026-005",
    fecha: "2026-11-14",
    isbn: "978-84-376-0457-2",
    titulo: "Rayuela",
    categoria: "Novela",
    motivo: "Humedad / Daño físico",
    cantidad: 2,
    costoUnitario: 12800,
    responsable: "Diego Araya",
    documentoRef: "ACT-MER-109",
  },
  {
    id: "MRM-2026-006",
    fecha: "2026-11-18",
    isbn: "978-956-12-1405-7",
    titulo: "SubTerra",
    categoria: "Literatura Chilena",
    motivo: "Páginas rotas / Defecto editorial",
    cantidad: 5,
    costoUnitario: 5900,
    responsable: "Matías Fuentes",
    documentoRef: "ACT-MER-112",
  },
  {
    id: "MRM-2026-007",
    fecha: "2026-11-21",
    isbn: "978-956-239-111-0",
    titulo: "Poemas y Antipoemas",
    categoria: "Literatura Chilena",
    motivo: "Extravío / Robo",
    cantidad: 3,
    costoUnitario: 6800,
    responsable: "Sofía Valenzuela",
    documentoRef: "ACT-MER-114",
  },
  {
    id: "MRM-2026-008",
    fecha: "2026-11-24",
    isbn: "978-84-670-3647-3",
    titulo: "La Odisea",
    categoria: "Clásicos",
    motivo: "Devolución dañada",
    cantidad: 1,
    costoUnitario: 8200,
    responsable: "Diego Araya",
    documentoRef: "NC-DEV-094",
  },
  {
    id: "MRM-2026-009",
    fecha: "2026-11-27",
    isbn: "978-84-9759-220-8",
    titulo: "Crónica de una Muerte Anunciada",
    categoria: "Ficción",
    motivo: "Humedad / Daño físico",
    cantidad: 4,
    costoUnitario: 7900,
    responsable: "Camila Rojas",
    documentoRef: "ACT-MER-118",
  },
];

function badgeStylePorMotivo(motivo) {
  switch (motivo) {
    case "Humedad / Daño físico":
      return { background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca" };
    case "Páginas rotas / Defecto editorial":
      return { background: "#fffbeb", color: "#b45309", border: "1px solid #fde68a" };
    case "Extravío / Robo":
      return { background: "#eff6ff", color: "#1e40af", border: "1px solid #bfdbfe" };
    case "Devolución dañada":
      return { background: "#f8fafc", color: "#334155", border: "1px solid #cbd5e1" };
    default:
      return { background: "#f1f5f9", color: "#0F1E36", border: "1px solid #cbd5e1" };
  }
}

export default function ReporteMermasPage() {
  const [mermas, setMermas] = useState(DATOS_MERMAS_BASE);
  const [busqueda, setBusqueda] = useState("");
  const [motivoFiltro, setMotivoFiltro] = useState("todos");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  useEffect(() => {
    let cancelado = false;
    async function cargarMermas() {
      try {
        const res = await fetch("/api/inventario/mermas", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0 && !cancelado) {
            setMermas(
              data.map((item, idx) => ({
                id: item.id || `MRM-${idx + 1}`,
                fecha: String(item.fecha || "").slice(0, 10),
                isbn: item.isbn || "—",
                titulo: item.titulo || "Sin título",
                categoria: item.categoria || "Sin Categoría",
                motivo: item.motivo || "Humedad / Daño físico",
                cantidad: Number(item.cantidad) || 0,
                costoUnitario: Number(item.costoUnitario) || 0,
                responsable: item.responsable || "—",
                documentoRef: item.documentoRef || "—",
              }))
            );
          }
        }
      } catch {
        // Si el endpoint no está disponible, se mantiene DATOS_MERMAS_BASE
      }
    }
    cargarMermas();
    return () => {
      cancelado = true;
    };
  }, []);

  const mermasFiltradas = useMemo(() => {
    const q = busqueda.toLowerCase().trim();
    return mermas.filter((m) => {
      const coincideTexto =
        !q ||
        m.isbn.toLowerCase().includes(q) ||
        m.titulo.toLowerCase().includes(q) ||
        m.responsable.toLowerCase().includes(q);
      const coincideMotivo = motivoFiltro === "todos" || m.motivo === motivoFiltro;
      const coincideDesde = !fechaDesde || (m.fecha && m.fecha >= fechaDesde);
      const coincideHasta = !fechaHasta || (m.fecha && m.fecha <= fechaHasta);
      return coincideTexto && coincideMotivo && coincideDesde && coincideHasta;
    });
  }, [mermas, busqueda, motivoFiltro, fechaDesde, fechaHasta]);

  const kpis = useMemo(() => {
    let perdidaTotal = 0;
    let totalEjemplares = 0;
    const titulosUnicos = new Set();
    const acumuladoPorMotivo = {};

    mermasFiltradas.forEach((m) => {
      const subtotal = m.cantidad * m.costoUnitario;
      perdidaTotal += subtotal;
      totalEjemplares += m.cantidad;
      titulosUnicos.add(m.isbn || m.titulo);
      acumuladoPorMotivo[m.motivo] = (acumuladoPorMotivo[m.motivo] || 0) + subtotal;
    });

    let motivoMayorImpacto = { nombre: "Sin registros", monto: 0 };
    Object.entries(acumuladoPorMotivo).forEach(([nombre, monto]) => {
      if (monto > motivoMayorImpacto.monto) {
        motivoMayorImpacto = { nombre, monto };
      }
    });

    return {
      perdidaTotal,
      totalEjemplares,
      motivoMayorImpacto,
      titulosAfectados: titulosUnicos.size,
    };
  }, [mermasFiltradas]);

  const resumenPorMotivo = useMemo(() => {
    const mapa = {};
    mermasFiltradas.forEach((m) => {
      if (!mapa[m.motivo]) {
        mapa[m.motivo] = {
          motivo: m.motivo,
          registros: 0,
          unidades: 0,
          perdidaTotal: 0,
        };
      }
      mapa[m.motivo].registros += 1;
      mapa[m.motivo].unidades += m.cantidad;
      mapa[m.motivo].perdidaTotal += m.cantidad * m.costoUnitario;
    });

    return Object.values(mapa)
      .map((item) => ({
        ...item,
        participacion:
          kpis.perdidaTotal > 0
            ? Number(((item.perdidaTotal / kpis.perdidaTotal) * 100).toFixed(1))
            : 0,
      }))
      .sort((a, b) => b.perdidaTotal - a.perdidaTotal);
  }, [mermasFiltradas, kpis.perdidaTotal]);

  function handleExportarCsv() {
    const filas = [
      [
        "ID Registro",
        "Fecha",
        "Documento Ref.",
        "ISBN",
        "Título",
        "Categoría",
        "Motivo de Merma",
        "Responsable",
        "Cantidad (un.)",
        "Costo Unitario",
        "Pérdida Valorizada",
      ],
      ...mermasFiltradas.map((m) => [
        m.id,
        m.fecha,
        m.documentoRef,
        m.isbn,
        m.titulo,
        m.categoria,
        m.motivo,
        m.responsable,
        m.cantidad,
        m.costoUnitario,
        m.cantidad * m.costoUnitario,
      ]),
      [
        "TOTAL CONSOLIDADO",
        "",
        "",
        "",
        `${kpis.titulosAfectados} títulos afectados`,
        "",
        "",
        "",
        kpis.totalEjemplares,
        "",
        kpis.perdidaTotal,
      ],
    ];

    const contenido = createCsv(filas);
    const blob = new Blob([contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `mermas_inventario_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <ErpModuleShell
      module="inventario"
      liveData={true}
      title="Cuantificación de Pérdidas por Merma"
      description="Control y valorización al costo de ejemplares dados de baja por daño físico, defectos editoriales, extravío o devoluciones deterioradas (RF-109)."
      subnav={<InventarioNav activeTab="mermas" />}
      actions={
        <button
          type="button"
          onClick={handleExportarCsv}
          className="module-secondary-button"
          style={{
            background: "#ffffff",
            border: "1px solid #0F1E36",
            color: "#0F1E36",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          <ErpIcon name="trend" />
          <span>Exportar Planilla CSV</span>
        </button>
      }
    >
      <div className="erp-module-screen" style={{ maxWidth: "1380px", margin: "0 auto" }}>
        {/* TARJETAS DE INDICADORES (KPIS) */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          {/* KPI 1: Total Pérdida Valorizada al Costo */}
          <div
            className="erp-card"
            style={{
              background: "#FDFBF7",
              border: "1px solid #e2dada",
              borderLeft: "4px solid #0F1E36",
              borderRadius: "10px",
              padding: "18px 20px",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#0F1E36", textTransform: "uppercase" }}>
              Total Pérdida Valorizada al Costo
            </span>
            <strong style={{ fontSize: "24px", display: "block", color: "#0F1E36", margin: "6px 0 2px" }}>
              {money(kpis.perdidaTotal)}
            </strong>
            <small style={{ color: "#6b6565", fontSize: "12px" }}>
              Impacto contable acumulado por bajas
            </small>
          </div>

          {/* KPI 2: Ejemplares Dados de Baja */}
          <div
            className="erp-card"
            style={{
              background: "#FDFBF7",
              border: "1px solid #e2dada",
              borderLeft: "4px solid #dc2626",
              borderRadius: "10px",
              padding: "18px 20px",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#dc2626", textTransform: "uppercase" }}>
              Ejemplares Dados de Baja
            </span>
            <strong style={{ fontSize: "24px", display: "block", color: "#0F1E36", margin: "6px 0 2px" }}>
              {kpis.totalEjemplares} un.
            </strong>
            <small style={{ color: "#6b6565", fontSize: "12px" }}>
              En {mermasFiltradas.length} actas de merma filtradas
            </small>
          </div>

          {/* KPI 3: Motivo de Mayor Impacto */}
          <div
            className="erp-card"
            style={{
              background: "#FDFBF7",
              border: "1px solid #e2dada",
              borderLeft: "4px solid #d97706",
              borderRadius: "10px",
              padding: "18px 20px",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#b45309", textTransform: "uppercase" }}>
              Motivo de Mayor Impacto
            </span>
            <strong style={{ fontSize: "18px", display: "block", color: "#0F1E36", margin: "6px 0 2px", lineHeight: 1.25 }}>
              {kpis.motivoMayorImpacto.nombre}
            </strong>
            <small style={{ color: "#b45309", fontSize: "12px", fontWeight: 600 }}>
              Pérdida asociada: {money(kpis.motivoMayorImpacto.monto)}
            </small>
          </div>

          {/* KPI 4: Títulos Afectados */}
          <div
            className="erp-card"
            style={{
              background: "#FDFBF7",
              border: "1px solid #e2dada",
              borderLeft: "4px solid #1e40af",
              borderRadius: "10px",
              padding: "18px 20px",
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: 700, color: "#1e40af", textTransform: "uppercase" }}>
              Títulos Afectados
            </span>
            <strong style={{ fontSize: "24px", display: "block", color: "#0F1E36", margin: "6px 0 2px" }}>
              {kpis.titulosAfectados} títulos
            </strong>
            <small style={{ color: "#6b6565", fontSize: "12px" }}>
              ISBN distintos con merma registrada
            </small>
          </div>
        </div>

        {/* PANEL DE FILTROS */}
        <section
          className="module-panel erp-card"
          style={{
            background: "#FDFBF7",
            border: "1px solid #e2dada",
            borderRadius: "12px",
            padding: "20px 24px",
            marginBottom: "24px",
          }}
          aria-label="Filtros del reporte de mermas"
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-end",
              flexWrap: "wrap",
              gap: "14px",
            }}
          >
            {/* Buscador por texto */}
            <div style={{ flex: "1 1 260px" }}>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#6b6565", marginBottom: "4px" }}>
                Buscar por ISBN, Título o Responsable
              </label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "#ffffff",
                  border: "1px solid #0F1E36",
                  borderRadius: "7px",
                  padding: "0 10px",
                }}
              >
                <ErpIcon name="search" />
                <input
                  type="search"
                  placeholder="Ej: 978-84-376, Rayuela, Camila..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  style={{
                    width: "100%",
                    minHeight: "38px",
                    border: 0,
                    outline: "none",
                    fontSize: "12px",
                    background: "transparent",
                  }}
                />
              </div>
            </div>

            {/* Selector de motivo */}
            <div style={{ flex: "0 1 250px" }}>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#6b6565", marginBottom: "4px" }}>
                Motivo de Merma
              </label>
              <select
                value={motivoFiltro}
                onChange={(e) => setMotivoFiltro(e.target.value)}
                style={{
                  width: "100%",
                  minHeight: "38px",
                  padding: "6px 12px",
                  borderRadius: "7px",
                  border: "1px solid #d1d5db",
                  background: "#ffffff",
                  fontSize: "12px",
                  outline: "none",
                }}
              >
                <option value="todos">Todos los motivos</option>
                {MOTIVOS_MERMA.map((motivo) => (
                  <option key={motivo} value={motivo}>
                    {motivo}
                  </option>
                ))}
              </select>
            </div>

            {/* Rango de fechas */}
            <div>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#6b6565", marginBottom: "4px" }}>
                Desde
              </label>
              <input
                type="date"
                value={fechaDesde}
                onChange={(e) => setFechaDesde(e.target.value)}
                style={{
                  minHeight: "38px",
                  padding: "6px 10px",
                  borderRadius: "7px",
                  border: "1px solid #d1d5db",
                  background: "#ffffff",
                  fontSize: "12px",
                  outline: "none",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 600, color: "#6b6565", marginBottom: "4px" }}>
                Hasta
              </label>
              <input
                type="date"
                value={fechaHasta}
                onChange={(e) => setFechaHasta(e.target.value)}
                style={{
                  minHeight: "38px",
                  padding: "6px 10px",
                  borderRadius: "7px",
                  border: "1px solid #d1d5db",
                  background: "#ffffff",
                  fontSize: "12px",
                  outline: "none",
                }}
              />
            </div>

            {(busqueda || motivoFiltro !== "todos" || fechaDesde || fechaHasta) && (
              <button
                type="button"
                onClick={() => {
                  setBusqueda("");
                  setMotivoFiltro("todos");
                  setFechaDesde("");
                  setFechaHasta("");
                }}
                style={{
                  minHeight: "38px",
                  padding: "0 14px",
                  borderRadius: "7px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#0F1E36",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Limpiar filtros
              </button>
            )}
          </div>
        </section>

        {/* TABLA RESUMEN AGRUPADA POR MOTIVO */}
        <section
          className="module-panel erp-card"
          style={{
            background: "#FDFBF7",
            border: "1px solid #e2dada",
            borderRadius: "12px",
            padding: "24px",
            marginBottom: "24px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0F1E36", margin: 0 }}>
                Resumen de Pérdidas por Motivo de Merma
              </h3>
              <p style={{ fontSize: "12px", color: "#6b6565", margin: "4px 0 0" }}>
                Distribución consolidada del impacto económico según causal de baja.
              </p>
            </div>
            <span style={{ fontSize: "12px", color: "#6b6565" }}>
              Causales activas: <strong>{resumenPorMotivo.length}</strong>
            </span>
          </div>

          <div className="module-table-scroll" role="region" aria-label="Resumen por motivo de merma" tabIndex={0}>
            <table className="module-table" style={{ background: "#ffffff", borderRadius: "8px", overflow: "hidden" }}>
              <thead>
                <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #e2dada", fontSize: "11px" }}>
                  <th scope="col">Motivo de Merma</th>
                  <th scope="col" className="module-number" style={{ width: "120px" }}>Registros</th>
                  <th scope="col" className="module-number" style={{ width: "140px" }}>Ejemplares</th>
                  <th scope="col" className="module-number" style={{ width: "170px" }}>Pérdida Valorizada</th>
                  <th scope="col" style={{ width: "200px" }}>% Participación</th>
                </tr>
              </thead>
              <tbody>
                {resumenPorMotivo.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "28px 16px", color: "#6b6565" }}>
                      No hay mermas para resumir con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  resumenPorMotivo.map((g) => (
                    <tr key={g.motivo}>
                      <td>
                        <span
                          style={{
                            ...badgeStylePorMotivo(g.motivo),
                            display: "inline-block",
                            padding: "3px 10px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: 600,
                          }}
                        >
                          {g.motivo}
                        </span>
                      </td>
                      <td className="module-number" style={{ color: "#4b5563" }}>{g.registros}</td>
                      <td className="module-number" style={{ fontWeight: 600, color: "#0F1E36" }}>{g.unidades} un.</td>
                      <td className="module-number" style={{ fontWeight: 700, color: "#dc2626" }}>
                        {money(g.perdidaTotal)}
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <div
                            style={{
                              flex: 1,
                              height: "6px",
                              borderRadius: "3px",
                              background: "#e2e8f0",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${Math.min(100, g.participacion)}%`,
                                height: "100%",
                                background: "#dc2626",
                                borderRadius: "3px",
                              }}
                            />
                          </div>
                          <span style={{ fontSize: "11px", fontWeight: 700, color: "#0F1E36", minWidth: "38px" }}>
                            {g.participacion}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr style={{ background: "#f8f9fa", borderTop: "2px solid #0F1E36", fontWeight: 700 }}>
                  <td style={{ color: "#0F1E36" }}>TOTAL CONSOLIDADO</td>
                  <td className="module-number">{mermasFiltradas.length}</td>
                  <td className="module-number">{kpis.totalEjemplares} un.</td>
                  <td className="module-number" style={{ color: "#dc2626", fontSize: "14px" }}>
                    {money(kpis.perdidaTotal)}
                  </td>
                  <td style={{ fontWeight: 700, color: "#0F1E36" }}>100.0%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        {/* TABLA DETALLADA DE BAJAS */}
        <section
          className="module-panel erp-card"
          style={{
            background: "#FDFBF7",
            border: "1px solid #e2dada",
            borderRadius: "12px",
            padding: "24px",
            marginBottom: "32px",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#0F1E36", margin: 0 }}>
                Detalle de Ejemplares Dados de Baja
              </h3>
              <p style={{ fontSize: "12px", color: "#6b6565", margin: "4px 0 0" }}>
                Historial auditado de mermas con documento de respaldo, responsable y costo unitario.
              </p>
            </div>
            <span style={{ fontSize: "12px", color: "#6b6565" }}>
              Registros mostrados: <strong>{mermasFiltradas.length}</strong>
            </span>
          </div>

          <div className="module-table-scroll" role="region" aria-label="Tabla detallada de mermas" tabIndex={0}>
            <table className="module-table" style={{ background: "#ffffff", borderRadius: "8px", overflow: "hidden" }}>
              <thead>
                <tr style={{ background: "#f8f9fa", borderBottom: "2px solid #e2dada", fontSize: "11px" }}>
                  <th scope="col" style={{ width: "105px" }}>Fecha</th>
                  <th scope="col" style={{ width: "115px" }}>Doc. Ref.</th>
                  <th scope="col" style={{ width: "145px" }}>ISBN</th>
                  <th scope="col">Título y Categoría</th>
                  <th scope="col" style={{ width: "215px" }}>Motivo</th>
                  <th scope="col" style={{ width: "135px" }}>Responsable</th>
                  <th scope="col" className="module-number" style={{ width: "95px" }}>Cantidad</th>
                  <th scope="col" className="module-number" style={{ width: "115px" }}>Costo Unit.</th>
                  <th scope="col" className="module-number" style={{ width: "130px" }}>Pérdida Total</th>
                </tr>
              </thead>
              <tbody>
                {mermasFiltradas.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "36px 16px", color: "#6b6565" }}>
                      No se encontraron registros de merma bajo los filtros seleccionados.
                    </td>
                  </tr>
                ) : (
                  mermasFiltradas.map((m) => (
                    <tr key={m.id}>
                      <td style={{ color: "#4b5563", fontSize: "12px", whiteSpace: "nowrap" }}>{m.fecha}</td>
                      <td style={{ fontFamily: "monospace", fontSize: "12px", color: "#0F1E36", fontWeight: 600 }}>
                        {m.documentoRef}
                      </td>
                      <td style={{ fontFamily: "monospace", fontSize: "12px", color: "#475569" }}>{m.isbn}</td>
                      <td>
                        <strong style={{ color: "#0F1E36", fontSize: "13px", display: "block" }}>{m.titulo}</strong>
                        <span style={{ color: "#64748b", fontSize: "11px" }}>{m.categoria}</span>
                      </td>
                      <td>
                        <span
                          style={{
                            ...badgeStylePorMotivo(m.motivo),
                            display: "inline-block",
                            padding: "3px 9px",
                            borderRadius: "999px",
                            fontSize: "11px",
                            fontWeight: 600,
                          }}
                        >
                          {m.motivo}
                        </span>
                      </td>
                      <td style={{ color: "#334155", fontSize: "12px" }}>{m.responsable}</td>
                      <td className="module-number" style={{ fontWeight: 600, color: "#0F1E36" }}>
                        {m.cantidad} un.
                      </td>
                      <td className="module-number" style={{ color: "#4b5563" }}>
                        {money(m.costoUnitario)}
                      </td>
                      <td className="module-number" style={{ fontWeight: 700, color: "#dc2626", fontSize: "13px" }}>
                        {money(m.cantidad * m.costoUnitario)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot>
                <tr style={{ background: "#f8f9fa", borderTop: "2px solid #0F1E36", fontWeight: 700 }}>
                  <td colSpan={6} style={{ color: "#0F1E36" }}>
                    TOTAL PÉRDIDA POR MERMA ({kpis.titulosAfectados} títulos)
                  </td>
                  <td className="module-number">{kpis.totalEjemplares} un.</td>
                  <td className="module-number">—</td>
                  <td className="module-number" style={{ color: "#dc2626", fontSize: "14px" }}>
                    {money(kpis.perdidaTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <p className="module-caption" style={{ marginTop: "16px" }}>
            Criterio contable: Pérdidas cuantificadas al Costo Unitario registrado en inventario al momento de la baja, conforme a normativa NIC 2 sobre deterioro y bajas de existencias.
          </p>
        </section>
      </div>
    </ErpModuleShell>
  );
}
