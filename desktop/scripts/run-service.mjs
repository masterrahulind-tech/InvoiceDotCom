import { execSync } from "child_process";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const desktopDir = path.resolve(__dirname, "..");
const serviceId = process.argv[2] || "restro-pos";

execSync("npx electron .", {
  cwd: desktopDir,
  stdio: "inherit",
  env: {
    ...process.env,
    IDC_SERVICE: serviceId,
  },
});
