@echo off
setlocal DisableDelayedExpansion
call "%~dp0Apply-DeepSeek-RTL.bat" remove
set "DSH_RTL_EXIT=%errorlevel%"
pause
exit /b %DSH_RTL_EXIT%
