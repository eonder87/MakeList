@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title makelist

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js bulunamadi.
  pause
  exit /b 1
)

:menu
cls
echo ================================
echo  makelist
echo ================================
echo  1 - LaunchBox platformlari
echo  2 - MAME listesi
echo  3 - MAME romlist
echo  0 - Cikis
echo ================================
choice /c 1230 /n /m "Seciminiz: "
if errorlevel 4 exit /b 0
if errorlevel 3 goto romlist
if errorlevel 2 goto mame
if errorlevel 1 goto platforms
exit /b 0

:platforms
call :run makeplatforms.js
goto done

:mame
call :run makemamelist.js
goto done

:romlist
call :run makemameromlist.js
goto done

:done
echo.
pause
goto menu

:run
echo.
echo [%~1] calisiyor...
node "code\%~1"
if errorlevel 1 (echo [%~1] HATA) else (echo [%~1] tamam)
exit /b
