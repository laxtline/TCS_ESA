@echo off
setlocal
title NQT Study Hub

if not exist "%~dp0dist\index.html" (
    echo The website files are missing. Keep this launcher beside the dist folder.
    pause
    exit /b 1
)

set "NQT_PYTHON="
py -3 -c "import sys" >nul 2>&1
if not errorlevel 1 set "NQT_PYTHON=py -3"
if not defined NQT_PYTHON (
    python -c "import sys; sys.exit(sys.version_info.major != 3)" >nul 2>&1
    if not errorlevel 1 set "NQT_PYTHON=python"
)
if not defined NQT_PYTHON (
    echo Python 3 is required to run the local website.
    pause
    exit /b 1
)

pushd "%~dp0dist" || exit /b 1
set "NQT_CODE=import os, signal, socket, sys, threading, webbrowser; from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer;"
set "NQT_CODE=%NQT_CODE% probe = socket.socket(); port = 0 if probe.connect_ex(('127.0.0.1', 8767)) == 0 else 8767; probe.close();"
set "NQT_CODE=%NQT_CODE% server = ThreadingHTTPServer(('127.0.0.1', port), SimpleHTTPRequestHandler); url = 'http://127.0.0.1:{}/'.format(server.server_port);"
set "NQT_CODE=%NQT_CODE% print('NQT Study Hub is running at ' + url); print('Press Ctrl+C to stop the server.');"
set "NQT_CODE=%NQT_CODE% signal.signal(signal.SIGINT, lambda *_: sys.exit(0)); os.getenv('NQT_NO_BROWSER') or threading.Timer(0.25, webbrowser.open, args=(url,)).start(); server.serve_forever()"
%NQT_PYTHON% -u -c "%NQT_CODE%"
set "NQT_EXIT=%errorlevel%"
popd
if not "%NQT_EXIT%"=="0" pause
exit /b %NQT_EXIT%
