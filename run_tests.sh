#!/usr/bin/env bash
set -e

echo "==============================================================================="
echo "    ERP ENCHIRIDION - SUITE DE PRUEBAS AUTOMATIZADAS (FRONTEND NEXT.JS)"
echo "==============================================================================="
cd "$(dirname "$0")/frontend"
npm test
echo "==============================================================================="
echo "    TODAS LAS PRUEBAS AUTOMATIZADAS DE RUTAS FINALIZARON CON EXITO"
echo "==============================================================================="
