New-Item -ItemType Directory -Path "C:\Users\user\Desktop\Family website\familyvault\public\images" -Force | Out-Null
Copy-Item "C:\Users\user\Desktop\Family website\family-logo.webp" "C:\Users\user\Desktop\Family website\familyvault\public\images\family-logo.webp" -Force
Copy-Item "C:\Users\user\Desktop\Family website\family-favicon.webp" "C:\Users\user\Desktop\Family website\familyvault\public\images\family-favicon.webp" -Force
Copy-Item "C:\Users\user\Desktop\Family website\family-favicon.webp" "C:\Users\user\Desktop\Family website\familyvault\public\favicon.ico" -Force
Write-Host "Assets copied successfully"
