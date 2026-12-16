@echo off
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
echo Dang khoi dong Tactician Studio (TFT Companion)...
start "" "node_modules\electron\dist\electron.exe" .
