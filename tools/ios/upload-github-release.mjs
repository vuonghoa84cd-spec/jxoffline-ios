#!/usr/bin/env node
// Upload toàn bộ ios-paks/ (manifest.json + *.pak) lên GitHub Releases (streaming, không nạp cả file 950 MB vào RAM)
// và tùy chọn kích hoạt workflow build-ios-ipa.yml kèm default_manifest_url.
//
// Chạy:
//   $env:GH_TOKEN="ghp_..."
//   node tools/ios/upload-github-release.mjs --repo owner/repo [--tag v1-paks] [--dir ios-paks]
//     [--trigger-ipa] [--code-repo owner/code-repo] [--ref main]
import fs from "node:fs";
import path from "node:path";
import https from "node:https";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_DIR = path.resolve(__dirname, "..", "..", "ios-paks");

function parseArgs(argv) {
  const opts = {
    token: process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "",
    repo: "",
    tag: "v1-paks",
    dir: DEFAULT_DIR,
    triggerIpa: false,
    codeRepo: "",
    ref: "main",
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--token" && argv[i + 1]) opts.token = argv[++i];
    else if (a === "--repo" && argv[i + 1]) opts.repo = argv[++i];
    else if (a === "--tag" && argv[i + 1]) opts.tag = argv[++i];
    else if (a === "--dir" && argv[i + 1]) opts.dir = path.resolve(argv[++i]);
    else if (a === "--trigger-ipa") opts.triggerIpa = true;
    else if (a === "--code-repo" && argv[i + 1]) opts.codeRepo = argv[++i];
    else if (a === "--ref" && argv[i + 1]) opts.ref = argv[++i];
  }
  return opts;
}

function ghHeaders(token, extra = {}) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "jxoffline-ios-uploader",
    ...extra,
  };
}

async function ghJson(token, url, init = {}) {
  const res = await fetch(url, { ...init, headers: ghHeaders(token, init.headers || {}) });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  return { ok: res.ok, status: res.status, json, text };
}

async function getOrCreateRelease(token, repo, tag) {
  const apiBase = `https://api.github.com/repos/${repo}/releases`;
  const existing = await ghJson(token, `${apiBase}/tags/${encodeURIComponent(tag)}`);
  if (existing.ok && existing.json) {
    console.log(`[release] Đã có release '${tag}' (id=${existing.json.id}).`);
    return existing.json;
  }
  if (existing.status !== 404) {
    throw new Error(`Không kiểm tra được release (${existing.status}): ${existing.text}`);
  }
  const created = await ghJson(token, apiBase, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tag_name: tag,
      name: `JXOffline iOS Data (${tag})`,
      body: "Gói dữ liệu .pak không nén + manifest.json cho bản iOS VLTK Offline.",
      draft: false,
      prerelease: false,
    }),
  });
  if (!created.ok || !created.json) {
    throw new Error(`Tạo release thất bại (${created.status}): ${created.text}`);
  }
  console.log(`[release] Đã tạo release mới '${tag}' (id=${created.json.id}).`);
  return created.json;
}

function uploadAssetStreaming(token, uploadUrlBase, filePath, name, size) {
  return new Promise((resolve, reject) => {
    const cleanBase = uploadUrlBase.replace(/\{.*$/, "");
    const u = new URL(`${cleanBase}?name=${encodeURIComponent(name)}`);
    const contentType = name.endsWith(".json") ? "application/json" : "application/octet-stream";
    let sent = 0;
    let lastLog = 0;

    const req = https.request({
      hostname: u.hostname,
      port: u.port || 443,
      path: u.pathname + u.search,
      method: "POST",
      headers: ghHeaders(token, {
        "Content-Type": contentType,
        "Content-Length": size,
      }),
    }, (res) => {
      const chunks = [];
      res.on("data", (c) => chunks.push(c));
      res.on("end", () => {
        const body = Buffer.concat(chunks).toString("utf8");
        if (res.statusCode >= 200 && res.statusCode < 300) {
          process.stdout.write(`\r  [OK] ${name} (${(size / 1048576).toFixed(1)} MB)                    \n`);
          resolve(body ? JSON.parse(body) : {});
        } else {
          process.stdout.write("\n");
          reject(new Error(`Upload ${name} lỗi HTTP ${res.statusCode}: ${body.slice(0, 300)}`));
        }
      });
    });

    req.on("error", (err) => {
      process.stdout.write("\n");
      reject(err);
    });

    const rs = fs.createReadStream(filePath, { highWaterMark: 1024 * 1024 });
    rs.on("data", (chunk) => {
      sent += chunk.length;
      const now = Date.now();
      if (now - lastLog >= 2000 || sent === size) {
        lastLog = now;
        const pct = size > 0 ? ((sent * 100) / size).toFixed(1) : "100.0";
        process.stdout.write(`\r  [UP] ${name}: ${(sent / 1048576).toFixed(1)} / ${(size / 1048576).toFixed(1)} MB (${pct}%)`);
      }
    });
    rs.on("error", (err) => req.destroy(err));
    rs.pipe(req);
  });
}

async function uploadWithRetry(token, uploadUrlBase, repo, releaseId, filePath, name, size, maxTries = 4) {
  for (let attempt = 1; attempt <= maxTries; attempt++) {
    try {
      return await uploadAssetStreaming(token, uploadUrlBase, filePath, name, size);
    } catch (err) {
      console.warn(`  [WARN] Lần ${attempt}/${maxTries} upload ${name} lỗi: ${err.message}`);
      if (attempt === maxTries) throw err;
      // Xóa asset dở dang trên Release nếu có trước khi thử lại
      const relInfo = await ghJson(token, `https://api.github.com/repos/${repo}/releases/${releaseId}`);
      if (relInfo.ok && relInfo.json && Array.isArray(relInfo.json.assets)) {
        const partial = relInfo.json.assets.find((a) => a.name === name);
        if (partial) {
          if (partial.size === size) {
            console.log(`  [OK] ${name} thực tế đã đủ trên Release (${(size / 1048576).toFixed(1)} MB).`);
            return partial;
          }
          await ghJson(token, `https://api.github.com/repos/${repo}/releases/assets/${partial.id}`, { method: "DELETE" });
        }
      }
      await new Promise((r) => setTimeout(r, 3000 * attempt));
    }
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.token) {
    console.error("Thiếu token GitHub! Đặt biến môi trường GH_TOKEN hoặc truyền --token <PAT>.");
    process.exit(1);
  }
  if (!/^[^/]+\/[^/]+$/.test(opts.repo)) {
    console.error("Thiếu hoặc sai --repo <owner/repo>.");
    process.exit(1);
  }
  const manifestPath = path.join(opts.dir, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    console.error(`Không tìm thấy ${manifestPath}. Hãy chạy build-paks.mjs trước.`);
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const files = [...(manifest.packs || []).map((p) => p.name), "manifest.json"];
  for (const f of files) {
    const full = path.join(opts.dir, f);
    if (!fs.existsSync(full)) throw new Error(`Thiếu file trong ${opts.dir}: ${f}`);
  }

  const rel = await getOrCreateRelease(opts.token, opts.repo, opts.tag);
  const byName = new Map((rel.assets || []).map((a) => [a.name, a]));

  for (const name of files) {
    const full = path.join(opts.dir, name);
    const st = fs.statSync(full);
    const old = byName.get(name);
    if (old) {
      if (old.size === st.size) {
        console.log(`  [SKIP] ${name} đã có trên Release và khớp dung lượng (${(st.size / 1048576).toFixed(1)} MB).`);
        continue;
      }
      console.log(`  [DEL] ${name} cũ khác dung lượng (${old.size} != ${st.size}), xóa để upload lại...`);
      const del = await ghJson(opts.token, `https://api.github.com/repos/${opts.repo}/releases/assets/${old.id}`, { method: "DELETE" });
      if (!del.ok) throw new Error(`Không xóa được asset cũ ${name}: HTTP ${del.status}`);
    }
    await uploadWithRetry(opts.token, rel.upload_url, opts.repo, rel.id, full, name, st.size, 4);
  }

  const manifestUrl = `https://github.com/${opts.repo}/releases/download/${encodeURIComponent(opts.tag)}/manifest.json`;
  console.log(`\n[HOÀN TẤT] Manifest URL:\n  ${manifestUrl}`);

  if (opts.triggerIpa) {
    const codeRepo = opts.codeRepo || opts.repo;
    console.log(`\n[workflow] Đang kích hoạt build-ios-ipa.yml trên ${codeRepo} (ref=${opts.ref})...`);
    const disp = await ghJson(
      opts.token,
      `https://api.github.com/repos/${codeRepo}/actions/workflows/build-ios-ipa.yml/dispatches`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ref: opts.ref, inputs: { default_manifest_url: manifestUrl } }),
      }
    );
    if (!disp.ok) {
      throw new Error(`Không kích hoạt được workflow (${disp.status}): ${disp.text}`);
    }
    console.log(`[workflow] Đã gửi lệnh build IPA! Theo dõi tại: https://github.com/${codeRepo}/actions`);
  }
}

main().catch((e) => {
  console.error(`[LỖI] ${e.message}`);
  process.exit(1);
});
