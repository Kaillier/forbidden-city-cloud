@echo off
setlocal
cd /d "%~dp0"
title Palace Walk - Integrated Edition

echo ============================================
echo   Palace Walk - Integrated Edition
echo   Part 1: 3D Scroll    Part 2: Palace Walk
echo ============================================
echo.

where python >nul 2>nul
if not errorlevel 1 goto RUN_PY
where py >nul 2>nul
if not errorlevel 1 goto RUN_LAUNCHER

echo [ERROR] Python was not found on this computer.
echo Install Python from https://www.python.org/downloads/
echo Or run this command in the current folder:  npx serve .
echo.
pause
exit /b 1

:RUN_PY
echo Starting local server at http://127.0.0.1:8000/
echo Keep this window open. Press Ctrl+C to stop.
echo.
start "" http://127.0.0.1:8000/
python -m http.server 8000 --bind 127.0.0.1
goto DONE

:RUN_LAUNCHER
echo Starting local server at http://127.0.0.1:8000/
echo Keep this window open. Press Ctrl+C to stop.
echo.
start "" http://127.0.0.1:8000/
py -3 -m http.server 8000 --bind 127.0.0.1
goto DONE

:DONE
echo.
echo Server stopped.
pause
endlocal
