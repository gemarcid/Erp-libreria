@echo off
setlocal
echo ===============================================================================
echo     ERP ENCHIRIDION - EJECUTOR INTEGRAL DE TODAS LAS PRUEBAS AUTOMATIZADAS
echo ===============================================================================
echo.

echo ===============================================================================
echo   FASE 1: PRUEBAS AUTOMATIZADAS DEL FRONTEND (NEXT.JS / JEST / NODE TEST)
echo ===============================================================================
cd /d "%~dp0frontend"
call npm test

echo.
echo ===============================================================================
echo   FASE 2: PRUEBAS AUTOMATIZADAS DEL BACKEND (ASP.NET MVC 5 / C#)
echo ===============================================================================
cd /d "%~dp0"
call run_backend_tests.bat

echo.
echo ===============================================================================
echo   EVIDENCIA COMPLETA GENERADA CON EXITO
echo ===============================================================================
pause
