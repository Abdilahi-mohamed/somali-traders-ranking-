import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repositoryRoot = path.resolve(frontendRoot, "..");
const backendRoot = path.resolve(repositoryRoot, "backend");
const port = 5173;
const url = `http://localhost:${port}`;
const backendPort = 4000;
const backendHealthUrl = `http://localhost:${backendPort}/api/health`;
const nextCandidates = [
  path.resolve(repositoryRoot, "node_modules", "next", "dist", "bin", "next"),
  path.resolve(frontendRoot, "node_modules", "next", "dist", "bin", "next")
];
const nextBin = nextCandidates.find((candidate) => existsSync(candidate));
const tsxCandidates = [
  path.resolve(backendRoot, "node_modules", "tsx", "dist", "cli.mjs"),
  path.resolve(repositoryRoot, "node_modules", "tsx", "dist", "cli.mjs")
];
const tsxBin = tsxCandidates.find((candidate) => existsSync(candidate));

let backendProcess;
let frontendProcess;
let stopping = false;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}
if (!nextBin) {
  throw new Error("Next.js is not installed. Run npm install from the project root first.");
}
if (!tsxBin) {
  throw new Error("tsx is not installed for the backend. Run npm install from the project root first.");
}

function isPortAvailable(portNumber) {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", (error) => {
      if (error.code === "EADDRINUSE") resolve(false);
      else reject(error);
    });
    probe.listen(portNumber, () => probe.close(() => resolve(true)));
  });
}

async function isExistingApp() {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1200) });
    return response.ok && (await response.text()).includes("SomaliTraders Rank");
  } catch {
    return false;
  }
}

async function isBackendReady() {
  try {
    const response = await fetch(backendHealthUrl, { signal: AbortSignal.timeout(1200) });
    if (!response.ok) return false;
    const health = await response.json();
    return health.status === "ok";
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

function stopOwnedProcesses() {
  if (stopping) return;
  stopping = true;
  for (const child of [frontendProcess, backendProcess]) {
    if (child && child.exitCode === null && child.signalCode === null) child.kill();
  }
}

function watchProcess(child, label) {
  child.once("error", (error) => {
    console.error(`Could not start ${label}.`, error);
    process.exitCode = 1;
    stopOwnedProcesses();
  });
  child.once("exit", (code) => {
    if (stopping) return;
    console.error(`${label} stopped unexpectedly.`);
    process.exitCode = code ?? 1;
    stopOwnedProcesses();
  });
}

async function waitForBackend() {
  const deadline = Date.now() + 120_000;
  while (!stopping && Date.now() < deadline) {
    if (backendProcess?.exitCode !== null && backendProcess?.exitCode !== undefined) break;
    if (await isBackendReady()) return;
    await delay(300);
  }
  throw new Error(`Backend did not become ready at http://localhost:${backendPort}. Check backend/.env and MongoDB.`);
}

async function ensureBackend() {
  if (await isBackendReady()) return;
  const startupGraceDeadline = Date.now() + 8_000;
  while (Date.now() < startupGraceDeadline) {
    if (await isBackendReady()) return;
    await delay(300);
  }
  if (!await isPortAvailable(backendPort)) {
    throw new Error(`Port ${backendPort} is occupied by a service that is not the SomaliTraders API.`);
  }
  backendProcess = spawn(process.execPath, [tsxBin, "src/server.ts"], {
    cwd: backendRoot,
    stdio: "inherit"
  });
  watchProcess(backendProcess, "The backend API");
  await waitForBackend();
  console.log(`Backend API is ready at http://localhost:${backendPort}.`);
}

process.once("SIGINT", stopOwnedProcesses);
process.once("SIGTERM", stopOwnedProcesses);

if (!await isPortAvailable(port)) {
  if (!await isExistingApp()) {
    throw new Error(`Port ${port} is already in use by another application.`);
  }
  console.log(`SomaliTraders Rank is already running at ${url}.`);
  await ensureBackend();
  if (process.env.OPEN_BROWSER !== "0") await openBrowser();
} else {
  await ensureBackend();

  frontendProcess = spawn(process.execPath, [nextBin, "dev", "-p", String(port)], {
    cwd: frontendRoot,
    stdio: "inherit"
  });
  watchProcess(frontendProcess, "Next.js");

  const deadline = Date.now() + 120_000;
  let ready = false;
  while (!ready && !stopping && Date.now() < deadline) {
    if (frontendProcess.exitCode !== null || frontendProcess.signalCode !== null) break;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1200) });
      ready = response.ok;
    } catch {
      await delay(300);
    }
  }

  if (!ready) {
    stopOwnedProcesses();
    throw new Error(`Next.js did not become ready at ${url}.`);
  }

  console.log(`Next.js is ready at ${url}.`);
  if (process.env.OPEN_BROWSER !== "0") await openBrowser();
}
