// Điểm khởi động Node.js trên iOS (nodejs-mobile).
// Ghi log khởi động, chặn process.exit() làm sập app iOS, rồi nạp chay-game.js.
"use strict";
const fs = require("fs");
const logFile = process.env.VL_LOG_FILE;

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  if (logFile) {
    try { fs.appendFileSync(logFile, line); } catch {}
  }
  try { process.stderr.write(line); } catch {}
}

log(`[boot] start node=${process.version} arch=${process.arch} platform=${process.platform} cwd=${process.cwd()} dir=${__dirname}`);

if (process.env.VL_IOS === "1") {
  const origExit = process.exit.bind(process);
  process.exit = (code) => {
    const stack = new Error("process.exit trace").stack || "";
    log(`[boot] blocked process.exit(${code})\n${stack}`);
    void origExit;
  };
}

process.on("uncaughtException", (e) => {
  log(`[boot] uncaughtException: ${(e && e.stack) || e}`);
});
process.on("unhandledRejection", (e) => {
  log(`[boot] unhandledRejection: ${(e && e.stack) || e}`);
});

try {
  process.chdir(__dirname);
  log(`[boot] chdir ok -> ${process.cwd()}`);
  require("./chay-game.js");
  log("[boot] chay-game.js loaded");
} catch (e) {
  log(`[boot] FATAL: ${(e && e.stack) || e}`);
  setInterval(() => {}, 60000);
}
