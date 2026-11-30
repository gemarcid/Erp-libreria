const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { NextResponse } = require("next/server");
async function load(backend) {
  const module = new vm.SourceTextModule(fs.readFileSync(path.join(__dirname, "../src/app/api/inventario/route.js"), "utf8"));
  await module.link((name) => new vm.SyntheticModule(name === "next/server" ? ["NextResponse"] : ["requestVentasBackend"], function () {
    this.setExport(name === "next/server" ? "NextResponse" : "requestVentasBackend", name === "next/server" ? NextResponse : backend);
  }));
  await module.evaluate(); return module.namespace;
}
const request = (token) => ({ cookies: { get: () => token ? { value: token } : undefined } });
test("Inventario exige sesión y transmite los registros reales sin caché", async () => {
  const api = await load(async (url, options) => {
    assert.equal(url, "/Inventario/ListarInventario");
    assert.equal(options.headers.Authorization, "Bearer test");
    return { response: { status: 200 }, result: [{ isbn: "123", stock: 5, minimo: 2, precio: 1000 }] };
  });
  assert.equal((await api.GET(request())).status, 401);
  const response = await api.GET(request("test"));
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal((await response.json())[0].stock, 5);
});
test("Inventario conserva errores y permite informar una conexión caída", async () => {
  const denied = await load(async () => ({ response: { status: 403 }, result: { error: "Sin acceso" } }));
  assert.equal((await denied.GET(request("test"))).status, 403);
  const offline = await load(async () => { throw new Error("Offline"); });
  assert.equal((await offline.GET(request("test"))).status, 503);
});

async function loadRoute(routePath, backend) {
  const code = fs.readFileSync(path.join(__dirname, "../src/app/api", routePath), "utf8");
  const module = new vm.SourceTextModule(code);
  await module.link((name) => new vm.SyntheticModule(name === "next/server" ? ["NextResponse"] : ["requestVentasBackend"], function () {
    this.setExport(name === "next/server" ? "NextResponse" : "requestVentasBackend", name === "next/server" ? NextResponse : backend);
  }));
  await module.evaluate();
  return module.namespace;
}

test("Movimientos de inventario exige sesión en GET y POST", async () => {
  const api = await loadRoute("inventario/movimientos/route.js", () => assert.fail("Backend no debe llamarse"));
  const reqSinSesion = {
    cookies: { get: () => undefined },
    nextUrl: new URL("https://erp.example.test/api/inventario/movimientos"),
    json: async () => ({}),
  };
  assert.equal((await api.GET(reqSinSesion)).status, 401);
  assert.equal((await api.POST(reqSinSesion)).status, 401);
});

test("Movimientos de inventario valida campos requeridos y registra movimiento", async () => {
  const api = await loadRoute("inventario/movimientos/route.js", async (url, options) => {
    assert.equal(url, "/Inventario/RegistrarMovimiento");
    assert.equal(options.headers.Authorization, "Bearer test-token");
    const payload = JSON.parse(options.body);
    assert.equal(payload.isbn, "9788439724798");
    assert.equal(payload.tipoMovimiento, "ajuste");
    assert.equal(payload.cantidad, 5);
    return { response: { status: 200 }, result: { success: true, message: "Movimiento registrado" } };
  });

  const reqInvalido = {
    cookies: { get: () => ({ value: "test-token" }) },
    json: async () => ({ isbn: "", tipoMovimiento: "", cantidad: 0 }),
  };
  const resInvalido = await api.POST(reqInvalido);
  assert.equal(resInvalido.status, 400);

  const reqValido = {
    cookies: { get: () => ({ value: "test-token" }) },
    json: async () => ({ isbn: "9788439724798", tipoMovimiento: "ajuste", cantidad: 5, motivo: "Conteo físico" }),
  };
  const resValido = await api.POST(reqValido);
  assert.equal(resValido.status, 200);
  const data = await resValido.json();
  assert.equal(data.success, true);
});

test("Reporte de mermas exige sesión y transmite filtros al backend", async () => {
  const api = await loadRoute("inventario/mermas/route.js", async (url, options) => {
    assert.ok(url.startsWith("/Inventario/ReporteMermas"));
    assert.ok(url.includes("motivo=humedad"));
    assert.equal(options.headers.Authorization, "Bearer token-mermas");
    return { response: { status: 200 }, result: [{ id: 1, motivo: "humedad", perdidaTotal: 5000 }] };
  });

  const reqSinToken = {
    cookies: { get: () => undefined },
    nextUrl: new URL("https://erp.example.test/api/inventario/mermas"),
  };
  assert.equal((await api.GET(reqSinToken)).status, 401);

  const reqConFiltro = {
    cookies: { get: () => ({ value: "token-mermas" }) },
    nextUrl: new URL("https://erp.example.test/api/inventario/mermas?motivo=humedad"),
  };
  const res = await api.GET(reqConFiltro);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data[0].perdidaTotal, 5000);
});
