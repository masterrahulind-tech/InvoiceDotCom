import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { fileURLToPath } from "url";
import { generateServiceIcon } from "./generate-icon.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopDir = path.resolve(__dirname, "..");
const serviceId = process.argv[2] || "restro-pos";

const serviceDir = path.join(desktopDir, "services", serviceId);
const serviceJsonPath = path.join(serviceDir, "service.json");

if (!fs.existsSync(serviceJsonPath)) {
  console.error(`Service config not found: ${serviceJsonPath}`);
  process.exit(1);
}

const service = JSON.parse(fs.readFileSync(serviceJsonPath, "utf8"));
console.log(`Preparing Windows Installer for ${service.productName} (${serviceId})...`);

// 1. Ensure service icon exists
const { icoPath } = generateServiceIcon(
  serviceDir,
  service.bgColor || "#100f23",
  service.accentColor || "#4f28c9",
  service.goldColor || "#f3d893"
);

// 2. Stage core/service-config.json so main.js knows which service it is
const stagedConfigPath = path.join(desktopDir, "core", "service-config.json");
fs.writeFileSync(stagedConfigPath, JSON.stringify(service, null, 2));

// 3. Write dynamic electron-builder config for this service
const outDir = path.join(desktopDir, "dist", serviceId);
const builderConfig = {
  appId: service.appId,
  productName: service.productName,
  npmRebuild: false,
  nodeGypRebuild: false,
  directories: {
    output: outDir,
  },
  files: [
    "core/**/*",
    `services/${serviceId}/**/*`,
    "!node_modules/**/*",
    "!dist/**/*",
  ],
  win: {
    target: [
      {
        target: "nsis",
        arch: ["x64"],
      },
    ],
    icon: icoPath,
    artifactName: `${service.productName.replace(/\s+/g, "-")}-Setup-\${version}.\${ext}`,
  },
  nsis: {
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    createDesktopShortcut: true,
    createStartMenuShortcut: true,
    shortcutName: service.shortcutName || service.productName,
  },
};

const builderConfigPath = path.join(desktopDir, "build-config.json");
fs.writeFileSync(builderConfigPath, JSON.stringify(builderConfig, null, 2));

console.log(`Building Windows NSIS installer in ${outDir}...`);
execSync(`npx electron-builder --win --config "${builderConfigPath}"`, {
  cwd: desktopDir,
  stdio: "inherit",
});

console.log(`\nDone! Windows installer generated inside: ${outDir}`);
