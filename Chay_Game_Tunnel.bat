@echo off
chcp 65001 >nul
title JXOFFLINE — Tunnel cho iPhone / iPad (4G / Wi-Fi)
cd /d "%~dp0"
set "NODE=node"
if exist "%~dp0node\node.exe" set "NODE=%~dp0node\node.exe"
"%NODE%" "%~dp0tools\chay-tunnel.js" 8101
pause
