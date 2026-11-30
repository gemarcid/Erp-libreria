@echo off
setlocal
echo ===============================================================================
echo     ERP ENCHIRIDION - SUITE DE PRUEBAS AUTOMATIZADAS (FRONTEND NEXT.JS)
echo ===============================================================================
echo.

cd /d "%~dp0frontend"

if not exist "node_modules" (
    echo [ADVERTENCIA] No se detecto la carpeta node_modules. Ejecutando npm install...
    call npm install
)

echo [INFO] Ejecutando pruebas unitarias y de integracion de rutas en Frontend...
echo.
call npm test

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ===============================================================================
    echo   [RESULTADO] TODAS LAS PRUEBAS DE FRONTEND PASARON CON EXITO (PASS)
    echo ===============================================================================
) else (
    echo.
    echo ===============================================================================
    echo   [ERROR] AL MENOS UNA PRUEBA DE FRONTEND HA FALLADO. REVISA EL LOG ANTERIOR.
    echo ===============================================================================
)

echo.
pause
