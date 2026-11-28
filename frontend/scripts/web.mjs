import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = 5173;
const url = `http://localhost:${port}`;
const nextCandidates = [
  path.resolve(frontendRoot, "..", "node_modules", "next", "dist", "bin", "next"),
  path.resolve(frontendRoot, "node_modules", "next", "dist", "bin", "next")
];
const nextBin = nextCandidates.find((candidate) => existsSync(candidate));

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}
if (!nextBin) {
  throw new Error("Next.js is not installed. Run npm install from the project root first.");
}

function isPortAvailable() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", (error) => {
      if (error.code === "EADDRINUSE") resolve(false);
      else reject(error);
    });
    probe.listen(port, () => probe.close(() => resolve(true)));
  });
}

async function isExistingApp() {
  try {
    const response = await fetch(url);
    return response.ok && (await response.text()).includes("SomaliTraders Rank");
  } catch {
    return false;
  }
}

async function openBrowser() {
  const command = process.platform === "win32" ? "cmd.exe"
    : process.platform === "darwin" ? "open"
      : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  await new Promise((resolve, reject) => {
    const browser = spawn(command, args, { detached: true, stdio: "ignore" });
    browser.once("error", reject);
    browser.once("spawn", () => {
      browser.unref();
      resolve();
    });
  });
}

if (!await isPortAvailable()) {
  if (!await isExistingApp()) {
    throw new Error(`Port ${port} is already in use by another application.`);
  }
  console.log(`SomaliTraders Rank is already running at ${url}.`);
  if (process.env.OPEN_BROWSER !== "0") await openBrowser();
  process.exit(0);
}

const server = spawn(process.execPath, [nextBin, "dev", "-p", String(port)], {
  cwd: frontendRoot,
  stdio: "inherit"
});

server.once("error", (error) => {
  console.error("Could not start Next.js.", error);
});
server.once("exit", (code) => {
  process.exitCode = code ?? 0;
});

let stopping = false;
const stopServer = () => {
  stopping = true;
  server.kill();
};
process.once("SIGINT", stopServer);
process.once("SIGTERM", stopServer);

const deadline = Date.now() + 120_000;
let ready = false;
let startupError;
server.once("error", (error) => {
  startupError = error;
});
while (!ready && Date.now() < deadline) {
  if (stopping || startupError || server.exitCode !== null || server.signalCode !== null) break;
  try {
    const response = await fetch(url);
    ready = response.ok;
  } catch {
    await delay(300);
  }
}

if (!ready) {
  server.kill();
  if (stopping) process.exitCode = 0;
  else throw new Error(startupError
    ? `Could not start Next.js: ${startupError.message}`
    : `Next.js did not become ready at ${url}.`);
}

if (ready) console.log(`Next.js is ready at ${url}.`);
if (ready && process.env.OPEN_BROWSER !== "0") await openBrowser();
