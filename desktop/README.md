# InvoiceDotCom (IDC) — Modular Windows Desktop Installer Builder

This folder builds standalone **Windows `.exe` Setup Installers** (NSIS) for any InvoiceDotCom business vertical without affecting the Next.js/Vercel web deployment.

## 1. Install Desktop Dependencies (One-Time)
```powershell
cd desktop
npm install
```

## 2. Build the Windows Installer for Restro POS
```powershell
cd desktop
npm run build:restro-pos
```
Output installer:
`desktop/dist/restro-pos/IDC-Restro-POS-Setup-1.0.0.exe`

## 3. Run Locally Against Dev Server
```powershell
cd desktop
$env:IDC_DESKTOP_URL="http://localhost:3000"
npm run start:restro
```

## 4. Build Installers for Future Services (e.g. Retail, Pharmacy, GST Suite)
1. Create `desktop/services/<service-id>/service.json` (copy `services/restro-pos/service.json`).
2. Change `serviceId`, `appId`, `productName`, `shortcutName`, and `startPath` (e.g. `/dashboard` or `/invoices/new`).
3. Build its Windows `.exe` setup with one command:
```powershell
node scripts/build-service.mjs <service-id>
```
