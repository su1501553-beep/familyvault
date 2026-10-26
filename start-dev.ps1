Set-Location "C:\Users\user\Desktop\Family website\familyvault"
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH","User")
$env:DATABASE_URL = "postgresql://placeholder:placeholder@localhost:5432/familyvault"
$env:NEXT_PUBLIC_APP_URL = "http://localhost:3000"

Write-Host "Approving Prisma install scripts..."
& "C:\Program Files\nodejs\npm.cmd" install-scripts approve @prisma/client
& "C:\Program Files\nodejs\npm.cmd" install-scripts approve @prisma/engines
& "C:\Program Files\nodejs\npm.cmd" install-scripts approve prisma

Write-Host "Starting dev server..."
& "C:\Program Files\nodejs\node.exe" "C:\Users\user\Desktop\Family website\familyvault\node_modules\next\dist\bin\next" dev
