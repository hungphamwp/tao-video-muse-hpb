// Thêm 1 tài khoản Muse vào pool (23/12/2026). Đăng nhập muse.ai bằng mã email (tempmail.plus)
// trong Chromium cổng 9345 (đã có VPN Mỹ), rồi lưu COOKIE phiên vào kho pool.
//
// Dùng:
//   node scripts/muse-them-tai-khoan.mjs <email> [tên-lưu]
//   node scripts/muse-them-tai-khoan.mjs --tep <file.txt>   # nhập loạt: mỗi dòng "email|...|..."
//
// Yêu cầu: Chromium Muse (9345) đang chạy và VPN Mỹ đang bật. Tài khoản phải xác minh QUA EMAIL
// (một số tài khoản bị Meta bắt xác minh qua SĐT → không tự động được, script sẽ báo và bỏ qua).
// Kho cookie: ~/.config/hpb/muse-tk (đổi bằng MUSE_POOL_KHO). Cookie KHÔNG chứa mật khẩu.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");
const CONG = process.env.MUSE_WEB_PORT || "9345";
const KHO = process.env.MUSE_POOL_KHO || path.join(process.env.HOME, ".config/hpb/muse-tk");
const cho = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(KHO, { recursive: true });

const docThu = async (email) =>
  (await (await fetch("https://tempmail.plus/api/mails?email=" + encodeURIComponent(email) + "&limit=5&epin=", { signal: AbortSignal.timeout(20000) })).json());

async function dangNhap(email, ten) {
  const b = await chromium.connectOverCDP(`http://127.0.0.1:${CONG}`);
  const chu = (p, n = 300) => p.evaluate((n) => document.body.innerText.slice(0, n).replace(/\n+/g, " | "), n).catch(() => "");
  try {
    const ctx = b.contexts()[0];
    await ctx.clearCookies();
    for (const x of ctx.pages()) if (/muse\.ai|auth\.meta/.test(x.url())) await x.close().catch(() => {});
    const truoc = (await docThu(email)).mail_list?.[0]?.mail_id || 0;
    const p = await ctx.newPage();
    await p.setViewportSize({ width: 1280, height: 900 });
    await p.goto("https://muse.ai/", { timeout: 90000, waitUntil: "domcontentloaded" });
    await p.waitForSelector('input[placeholder*="email" i], input[placeholder*="Mobile" i]', { timeout: 40000 });
    await p.locator('input[placeholder*="email" i], input[placeholder*="Mobile" i]').first().click();
    await p.keyboard.type(email, { delay: 50 });
    await cho(600);
    await p.getByRole("button", { name: "Continue" }).click();
    await cho(7000);
    if (!/Enter your code/i.test(await chu(p))) return { ok: false, ly_do: "không gửi mã qua email (tài khoản xác minh bằng SĐT?)" };
    let ma = null;
    for (let k = 0; k < 24 && !ma; k++) {
      const m = (await docThu(email)).mail_list?.[0];
      if (m && m.mail_id !== truoc) ma = (m.subject.match(/\b(\d{6})\b/) || [])[1];
      else await cho(5000);
    }
    if (!ma) return { ok: false, ly_do: "không nhận được mã email sau 2 phút" };
    await p.bringToFront();
    await p.mouse.click(490, 359);
    await p.keyboard.type(ma, { delay: 150 });
    await cho(2500);
    if (/Enter your code/i.test(await chu(p))) await p.getByRole("button", { name: "Next" }).click().catch(() => {});
    let ok = false;
    for (let k = 0; k < 15 && !ok; k++) { await cho(2000); ok = (await ctx.cookies()).some((c) => c.name === "hatch_sess" && /muse\.ai$/.test(c.domain)); }
    if (!ok) return { ok: false, ly_do: "đăng nhập không thành (" + (await chu(p)).slice(0, 80) + ")" };
    const ck = (await ctx.cookies()).filter((c) => /(^|\.)muse\.ai$/.test(c.domain));
    fs.writeFileSync(path.join(KHO, ten + ".json"), JSON.stringify(ck), { mode: 0o600 });
    return { ok: true, cookie: ck.length };
  } finally { await b.close().catch(() => {}); }
}

function tenMoi() {
  const co = fs.readdirSync(KHO).filter((f) => /^tk-\d+\.json$/.test(f)).map((f) => +f.match(/\d+/)[0]);
  return "tk-" + String((co.length ? Math.max(...co) : 0) + 1).padStart(2, "0");
}

const args = process.argv.slice(2);
let dsEmail = [];
if (args[0] === "--tep") dsEmail = fs.readFileSync(args[1], "utf8").split("\n").map((l) => l.trim().split("|")[0]).filter((e) => e.includes("@"));
else if (args[0]?.includes("@")) dsEmail = [args[0]];
else { console.log("Dùng: node scripts/muse-them-tai-khoan.mjs <email> [tên]  |  --tep <file.txt>"); process.exit(1); }

for (const email of dsEmail) {
  const ten = args[1] && !args[1].includes("@") && dsEmail.length === 1 ? args[1] : tenMoi();
  process.stdout.write(`${ten} <- ${email.replace(/(.{3}).*@/, "$1***@")} ... `);
  try { const r = await dangNhap(email, ten); console.log(r.ok ? `OK (${r.cookie} cookie)` : "BỎ QUA: " + r.ly_do); }
  catch (e) { console.log("LỖI: " + e.message.slice(0, 80)); }
}
process.exit(0);
