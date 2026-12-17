@echo off
title AI test server (127.0.0.1:8787)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ai-test-server.ps1"
pause
