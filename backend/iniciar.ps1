# Arranca BeautySpot contra MySQL (usuario beautyspot) en el puerto indicado.
param([string]$Puerto = "8081")

Set-Location $PSScriptRoot
$env:SERVER_PORT = $Puerto
Write-Host "Iniciando BeautySpot en http://localhost:$Puerto ..."
mvn spring-boot:run
