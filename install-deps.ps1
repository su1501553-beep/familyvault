Set-Location "C:\Users\user\Desktop\Family website\familyvault"
$env:PATH = [System.Environment]::GetEnvironmentVariable("PATH","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("PATH","User")

Write-Host "Installing backend dependencies..."
& "C:\Program Files\nodejs\npm.cmd" install `
  @prisma/client `
  prisma `
  bcryptjs `
  @types/bcryptjs `
  @aws-sdk/client-s3 `
  @aws-sdk/s3-request-presigner

Write-Host "DEPS_DONE"
