@echo off
echo ====================================================
echo TIEN HANH CAI DAT VA DEPLOY DU AN LEN VERCEL
echo ====================================================
echo.
cd /d "%~dp0"

echo [1/2] Dang cai dat thu vien (npm install)...
call npm install

echo.
echo [2/2] Dang deploy len Vercel...
echo Vui long dang nhap Vercel theo huong dan neu duoc yeu cau.
echo De deploy cung domain voi dong nghiep, o buoc "Link to existing project?", ban hay chon "Yes" va go ten du an la "talpha-dashboard" (hoac theo dung ten du an cua dong nghiep).
echo.
call npx vercel --prod

echo.
echo Hoan tat!
pause
