@echo off
chcp 65001 >nul
echo ============================================================
echo   AFFINITY - Publication automatique sur TEST (Render)
echo ============================================================
echo.
cd /d "%~dp0"

echo [1/3] Verification syntaxique de server.py et frontend...
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" -m py_compile server.py
) else (
    python -m py_compile server.py
)
if errorlevel 1 (
    echo ERREUR: Echec de verification Python. Publication annulee.
    pause
    exit /b 1
)

echo [2/3] Envoi de la branche courante vers origin/test...
git push origin HEAD:test
if errorlevel 1 (
    echo ERREUR: Echec du push vers origin/test. Verifiez vos changements Git.
    pause
    exit /b 1
)

echo.
echo [3/3] Publication envoyee sur la branche 'test' !
echo Render (affinity-test) va automatiquement construire et publier la mise a jour.
echo La production (branche 'main') n'a pas ete modifiee.
echo.
pause
