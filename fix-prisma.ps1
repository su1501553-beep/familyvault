Set-Location "C:\Users\user\Desktop\Family website\familyvault"
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH","User")

Write-Host "Removing Prisma 8 RC and installing stable Prisma 5..."
& "C:\Program Files\nodejs\npm.cmd" uninstall prisma @prisma/client
& "C:\Program Files\nodejs\npm.cmd" install prisma@5.22.0 @prisma/client@5.22.0 --save-exact
Write-Host "PRISMA_DONE"
