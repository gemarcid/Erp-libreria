@echo off
setlocal enabledelayedexpansion
echo ===============================================================================
echo     ERP ENCHIRIDION - SUITE DE PRUEBAS AUTOMATIZADAS (BACKEND ASP.NET / C#)
echo ===============================================================================
echo.

set ROOT_DIR=%~dp0
set BACKEND_DIR=%ROOT_DIR%backend
set BIN_DIR=%BACKEND_DIR%\bin
set TESTS_DIR=%BACKEND_DIR%\tests

if not exist "%BIN_DIR%\backend.dll" (
    echo [ADVERTENCIA] No se encontro %BIN_DIR%\backend.dll.
    echo Asegurate de compilar el backend primero abriendo backend.csproj en Visual Studio
    echo o ejecutando MSBuild.
    echo.
)

:: Buscar compilador C# (csc.exe)
set CSC=""
if exist "%BIN_DIR%\roslyn\csc.exe" set CSC="%BIN_DIR%\roslyn\csc.exe"
if %CSC%=="" if exist "C:\Program Files\Microsoft Visual Studio\2022\Community\MSBuild\Current\Bin\Roslyn\csc.exe" set CSC="C:\Program Files\Microsoft Visual Studio\2022\Community\MSBuild\Current\Bin\Roslyn\csc.exe"
if %CSC%=="" if exist "C:\Program Files\Microsoft Visual Studio\2022\Professional\MSBuild\Current\Bin\Roslyn\csc.exe" set CSC="C:\Program Files\Microsoft Visual Studio\2022\Professional\MSBuild\Current\Bin\Roslyn\csc.exe"
if %CSC%=="" if exist "C:\Program Files\Microsoft Visual Studio\2022\Enterprise\MSBuild\Current\Bin\Roslyn\csc.exe" set CSC="C:\Program Files\Microsoft Visual Studio\2022\Enterprise\MSBuild\Current\Bin\Roslyn\csc.exe"
if %CSC%=="" if exist "C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe" set CSC="C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if %CSC%=="" if exist "C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe" set CSC="C:\Windows\Microsoft.NET\Framework\v4.0.30319\csc.exe"

if %CSC%=="" (
    echo [ERROR] No se encontro csc.exe ni el SDK de .NET Framework.
    echo Por favor ejecuta este comando desde la consola Developer Command Prompt de Visual Studio.
    goto FIN
)

echo [INFO] Compilador C# detectado: %CSC%
echo.

:: 1. Compilar InventoryQueryTest
echo -------------------------------------------------------------------------------
echo [1/4] Compilando y ejecutando InventoryQueryTest...
%CSC% /nologo /target:exe /out:"%BIN_DIR%\InventoryQueryTest.exe" /reference:"%BIN_DIR%\backend.dll" /reference:"%BIN_DIR%\MySql.Data.dll" /reference:System.Data.dll /reference:System.Web.dll "%TESTS_DIR%\InventoryQueryTest.cs"
if %ERRORLEVEL% NEQ 0 (
    echo [FALLO] Error al compilar InventoryQueryTest.
) else (
    "%BIN_DIR%\InventoryQueryTest.exe" "%BACKEND_DIR%"
)
echo.

:: 2. Compilar VentaAccountingTest
echo -------------------------------------------------------------------------------
echo [2/4] Compilando y ejecutando VentaAccountingTest (Integracion Ventas y Asientos)...
%CSC% /nologo /target:exe /out:"%BIN_DIR%\VentaAccountingTest.exe" /reference:"%BIN_DIR%\backend.dll" /reference:"%BIN_DIR%\MySql.Data.dll" /reference:System.Data.dll /reference:System.Web.dll "%TESTS_DIR%\VentaAccountingTest.cs"
if %ERRORLEVEL% NEQ 0 (
    echo [FALLO] Error al compilar VentaAccountingTest.
) else (
    "%BIN_DIR%\VentaAccountingTest.exe" "%BACKEND_DIR%"
)
echo.

:: 3. Compilar DashboardDataTest
echo -------------------------------------------------------------------------------
echo [3/4] Compilando y ejecutando DashboardDataTest (KPIs y Resumen Financiero)...
%CSC% /nologo /target:exe /out:"%BIN_DIR%\DashboardDataTest.exe" /reference:"%BIN_DIR%\backend.dll" /reference:"%BIN_DIR%\MySql.Data.dll" /reference:System.Data.dll "%TESTS_DIR%\DashboardDataTest.cs"
if %ERRORLEVEL% NEQ 0 (
    echo [FALLO] Error al compilar DashboardDataTest.
) else (
    "%BIN_DIR%\DashboardDataTest.exe" "%BACKEND_DIR%"
)
echo.

:: 4. Compilar UserManagementIntegrationTest
echo -------------------------------------------------------------------------------
echo [4/4] Compilando UserManagementIntegrationTest...
%CSC% /nologo /target:exe /out:"%BIN_DIR%\UserManagementIntegrationTest.exe" /reference:"%BIN_DIR%\backend.dll" /reference:"%BIN_DIR%\MySql.Data.dll" /reference:"%BIN_DIR%\Newtonsoft.Json.dll" /reference:System.Data.dll /reference:System.Web.dll "%TESTS_DIR%\UserManagementIntegrationTest.cs"
if %ERRORLEVEL% NEQ 0 (
    echo [ADVERTENCIA] Error al compilar UserManagementIntegrationTest.
) else (
    echo [INFO] Para ejecutar la prueba integral con servidores levantados:
    echo   "%BIN_DIR%\UserManagementIntegrationTest.exe" "%BACKEND_DIR%"
)

:FIN
echo.
echo ===============================================================================
echo     FIN DE EJECUCION DE PRUEBAS DE BACKEND
echo ===============================================================================
pause
