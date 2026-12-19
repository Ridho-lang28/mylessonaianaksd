import { spawn } from "node:child_process";

const publicPort = String(process.env.PORT || "3000");
const backendPort = "4000";

const backend = spawn("npx", ["tsx", "backend/server/index.ts"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: {
    ...process.env,
    NODE_ENV: "production",
    PORT: backendPort,
  },
});

const frontend = spawn(
  "npx",
  ["next", "start", "frontend", "-H", "0.0.0.0", "-p", publicPort],
  {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: publicPort,
      BACKEND_URL: `http://127.0.0.1:${backendPort}`,
    },
  }
);

function shutdown(signal) {
  backend.kill(signal);
  frontend.kill(signal);
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

backend.on("exit", (code) => {
  if (code && code !== 0) {
    console.error(`[railway] Backend exited with code ${code}`);
    frontend.kill("SIGTERM");
    process.exit(code);
  }
});

frontend.on("exit", (code) => {
  if (code && code !== 0) {
    console.error(`[railway] Frontend exited with code ${code}`);
    backend.kill("SIGTERM");
    process.exit(code);
  }
});
