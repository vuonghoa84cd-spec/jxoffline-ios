// Bộ chạy Tunnel thông minh cho JXOFFLINE (PC -> iPhone / iPad qua 4G / Wi-Fi khác)
// - Tự kiểm tra cổng 8101: đã có server chạy thì dùng chung, chưa có thì tự bật chay-game.js --lan --no-open
// - Trỏ thẳng http://127.0.0.1:8101 (tránh lỗi IPv6 ::1 trên Windows khi chạy --lan)
// - Tự bắt link https://...trycloudflare.com, in khung nổi bật & tự copy vào Clipboard
// - Gặp lỗi 429 (Cloudflare giới hạn tạm thời): tự thử lại 3 lần (3s / 6s / 10s), nếu vẫn 429 tự chuyển sang dự phòng localhost.run (SSH)
"use strict";
const net = require("net");
const os = require("os");
const path = require("path");
const fs = require("fs");
const { spawn, execSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const PORT = +process.argv[2] || 8101;
const NODE_EXE = fs.existsSync(path.join(ROOT, "node", "node.exe")) ? path.join(ROOT, "node", "node.exe") : process.execPath;
const CF_EXE = path.join(ROOT, "node", "cloudflared.exe");

let serverProc = null;
let tunnelProc = null;
let shuttingDown = false;

function getLanIps() {
  const out = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list || []) {
      if (a.family === "IPv4" && !a.internal && !a.address.startsWith("169.254.")) {
        out.push({ name, ip: a.address });
      }
    }
  }
  return out;
}

function portOpen(port) {
  return new Promise((resolve) => {
    const s = net.connect({ host: "127.0.0.1", port }, () => { s.destroy(); resolve(true); });
    s.on("error", () => resolve(false));
    s.setTimeout(800, () => { s.destroy(); resolve(false); });
  });
}

function copyClipboard(text) {
  try { execSync("clip", { input: text, stdio: ["pipe", "ignore", "ignore"] }); return true; } catch { return false; }
}

function showUrlBanner(url, provider) {
  const copied = copyClipboard(url);
  console.log("\n====================================================================");
  console.log(`  LINK CHOI TREN IPHONE / IPAD (${provider}):`);
  console.log("");
  console.log(`    ${url}`);
  console.log("");
  console.log(copied ? "  (Da tu dong copy link vao Clipboard!)" : "  (Copy link tren de mo tren Safari iPhone/iPad)");
  console.log("  Giu cua so nay mo trong luc choi. Nhan Ctrl+C hoac dong cua so de tat.");
  console.log("====================================================================\n");
}

function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

function runCloudflared() {
  return new Promise((resolve) => {
    if (!fs.existsSync(CF_EXE)) return resolve({ ok: false, reason: "no-exe" });
    let saw429 = false, gotUrl = false;
    const p = spawn(CF_EXE, ["tunnel", "--url", `http://127.0.0.1:${PORT}`, "--no-autoupdate"], {
      cwd: ROOT,
      stdio: ["ignore", "pipe", "pipe"],
    });
    tunnelProc = p;
    const onData = (chunk) => {
      const s = chunk.toString("utf8");
      if (/status 429|Tunnelstore request failed/i.test(s)) saw429 = true;
      const m = s.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      if (m && !gotUrl) {
        gotUrl = true;
        showUrlBanner(m[0], "Cloudflare Tunnel");
      }
      if (/Registered tunnel connection/i.test(s)) {
        const loc = s.match(/location=([a-z0-9]+)/i);
        console.log(`[Cloudflare] Ket noi on dinh (${loc ? loc[1] : "ok"}).`);
      }
    };
    p.stdout.on("data", onData);
    p.stderr.on("data", onData);
    p.on("exit", (code) => {
      if (tunnelProc === p) tunnelProc = null;
      resolve({ ok: gotUrl, saw429, code });
    });
  });
}

function runSshFallback() {
  return new Promise((resolve) => {
    console.log("[Du phong] Dang mo kenh HTTPS qua localhost.run (SSH)...");
    let gotUrl = false;
    const p = spawn("ssh", [
      "-o", "StrictHostKeyChecking=no",
      "-o", "UserKnownHostsFile=NUL",
      "-o", "ServerAliveInterval=30",
      "-R", `80:127.0.0.1:${PORT}`,
      "nokey@localhost.run",
    ], { cwd: ROOT, stdio: ["ignore", "pipe", "pipe"] });
    tunnelProc = p;
    const onData = (chunk) => {
      const s = chunk.toString("utf8");
      const m = s.match(/https:\/\/[a-z0-9-]+\.lhr\.life/i);
      if (m && !gotUrl) {
        gotUrl = true;
        showUrlBanner(m[0], "localhost.run");
      }
    };
    p.stdout.on("data", onData);
    p.stderr.on("data", onData);
    p.on("exit", (code) => {
      if (tunnelProc === p) tunnelProc = null;
      resolve({ ok: gotUrl, code });
    });
  });
}

function cleanup() {
  if (shuttingDown) return;
  shuttingDown = true;
  try { if (tunnelProc) tunnelProc.kill(); } catch {}
  try { if (serverProc) serverProc.kill(); } catch {}
  setTimeout(() => process.exit(0), 200);
}
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, cleanup);

(async () => {
  const already = await portOpen(PORT);
  if (already) {
    console.log(`[Server] May chu JXOFFLINE da dang chay tai cong ${PORT} — dung chung luon.`);
  } else {
    console.log(`[Server] Dang khoi dong may chu JXOFFLINE tai cong ${PORT}...`);
    serverProc = spawn(NODE_EXE, [path.join(ROOT, "chay-game.js"), String(PORT), "--lan", "--no-open"], {
      cwd: ROOT,
      stdio: "inherit",
    });
    for (let i = 0; i < 20; i++) {
      if (await portOpen(PORT)) break;
      await wait(300);
    }
  }

  console.log(`\n  PC / Laptop : http://localhost:${PORT}/`);
  const lans = getLanIps();
  const wifi = lans.find((x) => /wi-?fi/i.test(x.name)) || lans[0];
  if (wifi) console.log(`  Cung Wi-Fi  : http://${wifi.ip}:${PORT}/  (${wifi.name})`);
  console.log("\nDang xin link HTTPS cong khai cho dien thoai / iPad...");

  const waits = [3000, 6000, 10000];
  for (let attempt = 0; attempt <= waits.length && !shuttingDown; attempt++) {
    const res = await runCloudflared();
    if (shuttingDown) return;
    if (res.ok) {
      console.log("[Cloudflare] Tunnel da dong. Nhan Ctrl+C hoac dong cua so.");
      return;
    }
    if (res.saw429 && attempt < waits.length) {
      console.log(`[Cloudflare] Bi gioi han 429 tam thoi — tu thu lai sau ${waits[attempt] / 1000} giay (lan ${attempt + 1}/${waits.length})...`);
      await wait(waits[attempt]);
      continue;
    }
    break;
  }

  if (!shuttingDown) {
    console.log("[Cloudflare] Khong lay duoc link — chuyen sang kenh du phong SSH...");
    await runSshFallback();
  }
})();
