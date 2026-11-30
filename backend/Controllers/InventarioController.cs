using System;
using System.Collections.Generic;
using System.Configuration;
using System.Web;
using System.Web.Mvc;
using backend.Models;
using MySql.Data.MySqlClient;

namespace backend.Controllers
{
    public class InventarioController : Controller
    {
        // 1. Catálogo, Stock Crítico (?vista=critico), Valorización y Consolidado Bodegas
        [HttpGet]
        public JsonResult ListarInventario()
        {
            Response.Cache.SetNoStore();
            var inventario = new List<object>();

            try
            {
                using (var conexion = new MySqlConnection(ConfigurationManager.ConnectionStrings["ConexionMySQL"].ConnectionString))
                using (var comando = new MySqlCommand(
                    "SELECT isbn, titulo, autor, categoria, estante, stock_actual AS stock, stock_minimo AS minimo, precio_venta AS precio FROM LIBRO WHERE activo = TRUE ORDER BY titulo, isbn", conexion))
                {
                    conexion.Open();
                    var user = SessionAccess.RequireModule(Request, conexion, "inventario", SecurityPolicy.Read);

                    using (var lector = comando.ExecuteReader())
                    {
                        while (lector.Read())
                        {
                            decimal precioVenta = Convert.ToDecimal(lector["precio"]);
                            inventario.Add(new
                            {
                                isbn = lector["isbn"].ToString(),
                                titulo = lector["titulo"].ToString(),
                                autor = lector["autor"].ToString(),
                                categoria = lector["categoria"].ToString(),
                                estante = lector["estante"].ToString(),
                                stock = Convert.ToInt32(lector["stock"]),
                                minimo = Convert.ToInt32(lector["minimo"]),
                                costoUnitario = Math.Round(precioVenta * 0.6m, 0),
                                precio = precioVenta
                            });
                        }
                    }
                    SecurityPolicy.Log(conexion, null, user, "inventario", "Consultar inventario", "Listado de libros y stock");
                }

                return Json(inventario, JsonRequestBehavior.AllowGet);
            }
            catch (HttpException ex)
            {
                Response.StatusCode = ex.GetHttpCode();
                Response.TrySkipIisCustomErrors = true;
                return Json(new { success = false, error = ex.Message }, JsonRequestBehavior.AllowGet);
            }
            catch (Exception ex)
            {
                System.Diagnostics.Trace.TraceError("Error al consultar inventario: {0}", ex.GetType().Name);
                Response.StatusCode = 503;
                Response.TrySkipIisCustomErrors = true;
                return Json(new { error = "No se pudo consultar el inventario." }, JsonRequestBehavior.AllowGet);
            }
        }

        // 2. Kardex y Reporte de Rotación (conecta con Compras, Ventas y Devoluciones)
        [HttpGet]
        public JsonResult ConsultarMovimientos(string isbn = null, string desde = null, string hasta = null)
        {
            Response.Cache.SetNoStore();
            var movimientos = new List<object>();

            try
            {
                using (var conexion = new MySqlConnection(ConfigurationManager.ConnectionStrings["ConexionMySQL"].ConnectionString))
                {
                    string sql = @"
                        SELECT m.id_movimiento AS id,
                               DATE_FORMAT(m.fecha, '%Y-%m-%d %H:%i') AS fecha,
                               m.isbn,
                               l.titulo,
                               l.categoria,
                               m.tipo_movimiento AS tipo,
                               m.cantidad,
                               COALESCE(m.motivo, '') AS motivo,
                               COALESCE(u.nombre, 'Sistema') AS usuario,
                               CASE
                                   WHEN m.id_recepcion IS NOT NULL THEN CONCAT('Recepción #', m.id_recepcion)
                                   WHEN m.id_venta IS NOT NULL THEN CONCAT('Venta #', m.id_venta)
                                   WHEN m.id_nota_credito IS NOT NULL THEN CONCAT('Nota Crédito #', m.id_nota_credito)
                                   ELSE 'Ajuste Inventario'
                               END AS origenModulo
                        FROM MOVIMIENTO_STOCK m
                        INNER JOIN LIBRO l ON m.isbn = l.isbn
                        LEFT JOIN USUARIO u ON m.id_usuario = u.id_usuario
                        WHERE 1=1";

                    if (!string.IsNullOrWhiteSpace(isbn))
                        sql += " AND m.isbn = @isbn";
                    if (!string.IsNullOrWhiteSpace(desde))
                        sql += " AND DATE(m.fecha) >= @desde";
                    if (!string.IsNullOrWhiteSpace(hasta))
                        sql += " AND DATE(m.fecha) <= @hasta";

                    sql += " ORDER BY m.fecha DESC";

                    using (var comando = new MySqlCommand(sql, conexion))
                    {
                        if (!string.IsNullOrWhiteSpace(isbn)) comando.Parameters.AddWithValue("@isbn", isbn);
                        if (!string.IsNullOrWhiteSpace(desde)) comando.Parameters.AddWithValue("@desde", desde);
                        if (!string.IsNullOrWhiteSpace(hasta)) comando.Parameters.AddWithValue("@hasta", hasta);

                        conexion.Open();
                        var user = SessionAccess.RequireModule(Request, conexion, "inventario", SecurityPolicy.Read);

                        using (var lector = comando.ExecuteReader())
                        {
                            while (lector.Read())
                            {
                                movimientos.Add(new
                                {
                                    id = Convert.ToInt32(lector["id"]),
                                    fecha = lector["fecha"].ToString(),
                                    isbn = lector["isbn"].ToString(),
                                    titulo = lector["titulo"].ToString(),
                                    categoria = lector["categoria"].ToString(),
                                    tipo = lector["tipo"].ToString(),
                                    cantidad = Convert.ToInt32(lector["cantidad"]),
                                    motivo = lector["motivo"].ToString(),
                                    usuario = lector["usuario"].ToString(),
                                    origenModulo = lector["origenModulo"].ToString()
                                });
                            }
                        }
                        SecurityPolicy.Log(conexion, null, user, "inventario", "Consultar movimientos", "Consulta de Kardex y rotación");
                    }
                }

                return Json(movimientos, JsonRequestBehavior.AllowGet);
            }
            catch (HttpException ex)
            {
                Response.StatusCode = ex.GetHttpCode();
                Response.TrySkipIisCustomErrors = true;
                return Json(new { success = false, error = ex.Message }, JsonRequestBehavior.AllowGet);
            }
            catch (Exception ex)
            {
                System.Diagnostics.Trace.TraceError("Error al consultar movimientos: {0}", ex.GetType().Name);
                Response.StatusCode = 503;
                Response.TrySkipIisCustomErrors = true;
                return Json(new { error = "No se pudieron consultar los movimientos de inventario." }, JsonRequestBehavior.AllowGet);
            }
        }

        // 3. Reporte 5: Cuantificación de Pérdidas por Merma (RF-109)
        [HttpGet]
        public JsonResult ReporteMermas(string desde = null, string hasta = null, string motivo = null)
        {
            Response.Cache.SetNoStore();
            var mermas = new List<object>();

            try
            {
                using (var conexion = new MySqlConnection(ConfigurationManager.ConnectionStrings["ConexionMySQL"].ConnectionString))
                {
                    string sql = @"
                        SELECT m.id_movimiento AS id,
                               DATE_FORMAT(m.fecha, '%Y-%m-%d %H:%i') AS fecha,
                               m.isbn,
                               l.titulo,
                               l.categoria,
                               COALESCE(NULLIF(m.motivo, ''), 'Daño físico') AS motivo,
                               ABS(m.cantidad) AS cantidad,
                               ROUND(l.precio_venta * 0.6, 0) AS costoUnitario,
                               COALESCE(u.nombre, 'Sistema') AS responsable,
                               CASE
                                   WHEN m.id_nota_credito IS NOT NULL THEN CONCAT('NC #', m.id_nota_credito)
                                   ELSE CONCAT('AJ-', m.id_movimiento)
                               END AS documentoRef
                        FROM MOVIMIENTO_STOCK m
                        INNER JOIN LIBRO l ON m.isbn = l.isbn
                        LEFT JOIN USUARIO u ON m.id_usuario = u.id_usuario
                        WHERE m.tipo_movimiento IN ('MERMA', 'BAJA', 'AJUSTE_NEGATIVO', 'DESECHO')";

                    if (!string.IsNullOrWhiteSpace(desde))
                        sql += " AND DATE(m.fecha) >= @desde";
                    if (!string.IsNullOrWhiteSpace(hasta))
                        sql += " AND DATE(m.fecha) <= @hasta";
                    if (!string.IsNullOrWhiteSpace(motivo) && motivo != "todos")
                        sql += " AND m.motivo = @motivo";

                    sql += " ORDER BY m.fecha DESC";

                    using (var comando = new MySqlCommand(sql, conexion))
                    {
                        if (!string.IsNullOrWhiteSpace(desde)) comando.Parameters.AddWithValue("@desde", desde);
                        if (!string.IsNullOrWhiteSpace(hasta)) comando.Parameters.AddWithValue("@hasta", hasta);
                        if (!string.IsNullOrWhiteSpace(motivo) && motivo != "todos") comando.Parameters.AddWithValue("@motivo", motivo);

                        conexion.Open();
                        var user = SessionAccess.RequireModule(Request, conexion, "inventario", SecurityPolicy.Read);

                        using (var lector = comando.ExecuteReader())
                        {
                            while (lector.Read())
                            {
                                int cant = Convert.ToInt32(lector["cantidad"]);
                                decimal costo = Convert.ToDecimal(lector["costoUnitario"]);
                                mermas.Add(new
                                {
                                    id = Convert.ToInt32(lector["id"]),
                                    fecha = lector["fecha"].ToString(),
                                    isbn = lector["isbn"].ToString(),
                                    titulo = lector["titulo"].ToString(),
                                    categoria = lector["categoria"].ToString(),
                                    motivo = lector["motivo"].ToString(),
                                    cantidad = cant,
                                    costoUnitario = costo,
                                    perdidaTotal = cant * costo,
                                    responsable = lector["responsable"].ToString(),
                                    documentoRef = lector["documentoRef"].ToString()
                                });
                            }
                        }
                        SecurityPolicy.Log(conexion, null, user, "inventario", "Consultar reporte mermas", "Reporte de pérdidas por merma");
                    }
                }

                return Json(mermas, JsonRequestBehavior.AllowGet);
            }
            catch (HttpException ex)
            {
                Response.StatusCode = ex.GetHttpCode();
                Response.TrySkipIisCustomErrors = true;
                return Json(new { success = false, error = ex.Message }, JsonRequestBehavior.AllowGet);
            }
            catch (Exception ex)
            {
                System.Diagnostics.Trace.TraceError("Error al consultar mermas: {0}", ex.GetType().Name);
                Response.StatusCode = 503;
                Response.TrySkipIisCustomErrors = true;
                return Json(new { error = "No se pudo consultar el reporte de mermas." }, JsonRequestBehavior.AllowGet);
            }
        }

        // 4. Pantallas Operativas: Ajuste de Stock, Mermas, Transferencias, Devoluciones y Recepciones
        [HttpPost]
        public JsonResult RegistrarMovimiento(string isbn, string tipoMovimiento, int cantidad, string motivo, string nuevoEstante = null)
        {
            Response.Cache.SetNoStore();

            if (string.IsNullOrWhiteSpace(isbn) || string.IsNullOrWhiteSpace(tipoMovimiento) || cantidad == 0)
            {
                Response.StatusCode = 400;
                return Json(new { success = false, error = "ISBN, tipo de movimiento y cantidad son obligatorios." });
            }

            try
            {
                using (var conexion = new MySqlConnection(ConfigurationManager.ConnectionStrings["ConexionMySQL"].ConnectionString))
                {
                    conexion.Open();
                    var user = SessionAccess.RequireModule(Request, conexion, "inventario", SecurityPolicy.Read);

                    using (var transaccion = conexion.BeginTransaction())
                    {
                        string sqlStock = !string.IsNullOrWhiteSpace(nuevoEstante)
                            ? "UPDATE LIBRO SET stock_actual = GREATEST(0, stock_actual + @cantidad), estante = @estante WHERE isbn = @isbn"
                            : "UPDATE LIBRO SET stock_actual = GREATEST(0, stock_actual + @cantidad) WHERE isbn = @isbn";

                        using (var cmdUpdate = new MySqlCommand(sqlStock, conexion, transaccion))
                        {
                            cmdUpdate.Parameters.AddWithValue("@cantidad", cantidad);
                            cmdUpdate.Parameters.AddWithValue("@isbn", isbn.Trim());
                            if (!string.IsNullOrWhiteSpace(nuevoEstante))
                                cmdUpdate.Parameters.AddWithValue("@estante", nuevoEstante.Trim());

                            int filas = cmdUpdate.ExecuteNonQuery();
                            if (filas == 0)
                            {
                                transaccion.Rollback();
                                Response.StatusCode = 404;
                                return Json(new { success = false, error = "El ISBN indicado no existe en el catálogo." });
                            }
                        }

                        using (var cmdMov = new MySqlCommand(
                            @"INSERT INTO MOVIMIENTO_STOCK (isbn, id_usuario, tipo_movimiento, cantidad, motivo, fecha)
                              VALUES (@isbn, @idUsuario, @tipo, @cantidad, @motivo, NOW())", conexion, transaccion))
                        {
                            string motivoLimpio = string.IsNullOrWhiteSpace(motivo) ? "Movimiento operativo" : motivo.Trim();
                            if (motivoLimpio.Length > 255) motivoLimpio = motivoLimpio.Substring(0, 255);

                            cmdMov.Parameters.AddWithValue("@isbn", isbn.Trim());
                            cmdMov.Parameters.AddWithValue("@idUsuario", user);
                            cmdMov.Parameters.AddWithValue("@tipo", tipoMovimiento.Trim().ToLowerInvariant());
                            cmdMov.Parameters.AddWithValue("@cantidad", cantidad);
                            cmdMov.Parameters.AddWithValue("@motivo", motivoLimpio);
                            cmdMov.ExecuteNonQuery();
                        }

                        transaccion.Commit();
                    }

                    SecurityPolicy.Log(conexion, null, user, "inventario", "Registrar movimiento", string.Format("{0} ({1}) ISBN {2}", tipoMovimiento, cantidad, isbn));
                }

                return Json(new { success = true, message = "Movimiento de inventario registrado correctamente." });
            }
            catch (HttpException ex)
            {
                Response.StatusCode = ex.GetHttpCode();
                Response.TrySkipIisCustomErrors = true;
                return Json(new { success = false, error = ex.Message });
            }
            catch (Exception ex)
            {
                System.Diagnostics.Trace.TraceError("Error al registrar movimiento: {0}", ex.GetType().Name);
                Response.StatusCode = 503;
                Response.TrySkipIisCustomErrors = true;
                return Json(new { success = false, error = "No se pudo registrar el movimiento en inventario.", detalle = ex.Message });
            }
        }
    }
}