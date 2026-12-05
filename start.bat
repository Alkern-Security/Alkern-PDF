@echo off
title Alkern PDF
cd /d "%~dp0"
rem Alkern PDF (Stirling-PDF) on http://localhost:3700
rem Keep this window open while using the app; Ctrl+C or close it to stop.
where docker >nul 2>nul
if not errorlevel 1 (
  echo Engine: Docker ^(image pinned in docker-compose.yml^)
  docker compose up
  if errorlevel 1 pause
  exit /b
)

set "JAVA=java"
where java >nul 2>nul
if errorlevel 1 for /d %%d in ("%ProgramFiles%\Eclipse Adoptium\*") do if exist "%%d\bin\java.exe" set "JAVA=%%d\bin\java.exe"
if exist "bin\Stirling-PDF-with-login.jar" (
  echo Engine: Java JAR ^(bin\Stirling-PDF-with-login.jar^)
  set SERVER_ADDRESS=127.0.0.1
  set SERVER_PORT=3700
  set SECURITY_ENABLELOGIN=false
  set UI_APPNAMENAVBAR=Alkern PDF
  set SYSTEM_DEFAULTLOCALE=en-US
  set SYSTEM_ENABLEANALYTICS=false
  set SYSTEM_ENABLEPOSTHOG=false
  set SYSTEM_ENABLESCARF=false
  set SYSTEM_ENABLEFEEDBACK=false
  set SYSTEM_SHOWUPDATE=false
  set SYSTEM_ENABLEDESKTOPINSTALLSLIDE=false
  set UI_DEFAULTHIDEUNAVAILABLETOOLS=true
  set UI_DEFAULTHIDEUNAVAILABLECONVERSIONS=true
  set UI_HIDEDISABLEDTOOLS_GOOGLEDRIVE=true
  set UI_HIDEDISABLEDTOOLS_MOBILEQRSCANNER=true
  set SYSTEM_ENABLEMOBILESCANNER=false
  set SYSTEM_ENABLEMOBILESIGNATURE=false
  if not exist "customFiles\static\index.html" node scripts\debrand.js
  "%JAVA%" -XX:+UseG1GC -XX:MaxRAMPercentage=40 -XX:+UseStringDeduplication -jar "bin\Stirling-PDF-with-login.jar"
  if errorlevel 1 pause
  exit /b
)

echo No engine found. Install one yourself (see README.md):
echo   - Docker Desktop, or
echo   - Java 25 (Temurin) + bin\Stirling-PDF-with-login.jar from the official v3.5.0 release
pause
exit /b 1
