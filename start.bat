@echo off
setlocal
if exist "%~dp0backend\.venv\Scripts\python.exe" (
    "%~dp0backend\.venv\Scripts\python.exe" "%~dp0start.py" %*
    exit /b
)
where py.exe >nul 2>&1
if not errorlevel 1 (
    py -3.12 "%~dp0start.py" %*
    exit /b
)
where python.exe >nul 2>&1
if not errorlevel 1 (
    python "%~dp0start.py" %*
    exit /b
)
echo Install Python 3.12 and see docs\10_SETUP_DEPLOYMENT_AND_LIMITATIONS.md. >&2
exit /b 1
