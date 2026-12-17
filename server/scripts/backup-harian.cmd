@echo off
rem Cadangan harian: simpan 14 cadangan terbaru. Dipanggil Task Scheduler (lihat README).
cd /d "%~dp0..\.."
if not exist backups mkdir backups
call npm run db:backup -- --keep=14 >> backups\harian.log 2>&1
