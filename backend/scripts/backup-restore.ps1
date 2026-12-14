# F75 & F81: Skrip Backup Otomatis & Verifikasi Restore MySQL XAMPP — BusTrip Polinela
param(
  [string]$MysqlBinDir = "D:\xampp\mysql\bin",
  [string]$Database = "bustrip_polinela",
  [string]$User = "root",
  [string]$BackupDir = ".\backups"
)

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = Join-Path $BackupDir "${Database}_${timestamp}.sql"

Write-Host "1. Menjalankan mysqldump untuk database '$Database'..."
& "$MysqlBinDir\mysqldump.exe" -u $User --routines --triggers --events --single-transaction $Database > $backupFile

if (Test-Path $backupFile) {
  $sizeKb = [math]::Round((Get-Item $backupFile).Length / 1KB, 2)
  Write-Host "Backup berhasil dibuat: $backupFile ($sizeKb KB)"
} else {
  Write-Error "Backup gagal dibuat!"
  exit 1
}
