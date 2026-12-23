@echo off
rem Abre o mapa das mecanicas no navegador, com edicao. Feche esta janela para parar.
set "NODE=node"
where node >nul 2>nul || for /d %%D in ("%USERPROFILE%\OneDrive\Documentos\node-v*-win-x64") do set "NODE=%%D\node.exe"
"%NODE%" "%~dp0servidor.cjs" --abrir
if errorlevel 1 pause
