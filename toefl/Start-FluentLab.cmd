@echo off
setlocal
cd /d "%~dp0"
set "PYTHON=python"
if exist "..\..\fluentlab-tools\ai-env\Scripts\python.exe" set "PYTHON=..\..\fluentlab-tools\ai-env\Scripts\python.exe"
"%PYTHON%" -I -B bridge.py
if errorlevel 1 pause
