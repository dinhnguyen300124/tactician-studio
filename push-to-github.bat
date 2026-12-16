@echo off
cd /d "%~dp0"
echo ======================================================
echo   Day ma nguon ^& tag moi len GitHub:
echo   https://github.com/dinhnguyen300124/tactician-studio
echo ======================================================
echo.
echo (Neu cua so dang nhap GitHub hien ra, bam "Sign in with your browser")
echo.
git push -u origin main --tags
echo.
if %ERRORLEVEL% EQU 0 (
    echo [THANH CONG] Da day len GitHub!
    echo Vao tab Actions tren GitHub de xem tu dong build ban Release v1.0.0.
) else (
    echo [LOI] Chua day duoc len GitHub. Hay kiem tra lai ket noi hoac dang nhap GitHub.
)
pause
