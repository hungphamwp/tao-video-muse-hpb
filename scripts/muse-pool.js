// Pool nhiều tài khoản Muse cho nguồn museweb (23/12/2026 — Hưng: "nhiều tài khoản muse luân chuyển linh hoạt,
// tài khoản này hết hạn mức tuần thì tự chuyển tài khoản kia để tiếp tục làm video").
//
// Cách làm: museweb dùng 1 Chromium (cổng CDP 9345) đã đăng nhập muse.ai. Pool giữ nhiều BỘ COOKIE muse.ai
// (mỗi tài khoản 1 file trong KHO). Khi tài khoản đang dùng báo HET_LUOT (giới hạn video tuần), pool:
//   1) đánh dấu tài khoản đó limit tới mốc reset (mặc định +7 ngày),
//   2) nạp cookie tài khoản kế còn lượt vào CÙNG Chromium 9345 (clearCookies + addCookies + reload),
//   3) gọi lại taoVideo/taoAnh — xoay vòng tới khi xong hoặc hết tài khoản.
//
// Chỉ 1 việc chạy một lúc trên 9345 (museweb đã tự giữ nguyên tắc này). Cookie chỉ là dữ liệu phiên muse.ai,
// KHÔNG chứa mật khẩu. Đăng nhập lần đầu (lấy cookie) làm riêng bằng scripts/muse-dang-nhap.mjs.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import * as museweb from "./museweb.js";

const require = createRequire(import.meta.url);
const CONG = process.env.MUSE_WEB_PORT || "9345";
const KHO = process.env.MUSE_POOL_KHO || path.join(process.env.HOME, ".config/hpb/muse-tk");
const FILE_TT = path.join(KHO, "pool.json");
const RESET_MS = 7 * 24 * 3600e3; // giới hạn video Muse theo tuần
const cho = (ms) => new Promise((r) => setTimeout(r, ms));

function docTT() {
  try { return JSON.parse(fs.readFileSync(FILE_TT, "utf8")); } catch { return { dangDung: null, tk: {} }; }
}
function ghiTT(t) { fs.mkdirSync(KHO, { recursive: true }); fs.writeFileSync(FILE_TT, JSON.stringify(t, null, 1), { mode: 0o600 }); }

/** Danh sách tài khoản trong kho (có file cookie tk-*.json), kèm trạng thái limit. */
export function danhSach() {
  const tt = docTT();
  const now = Date.now();
  return fs.readdirSync(KHO)
    .filter((f) => /^tk-\d+\.json$/.test(f))
    .map((f) => {
      const ten = f.replace(/\.json$/, "");
      const s = tt.tk?.[ten] || {};
      const conLimit = s.limitDenKhi && s.limitDenKhi > now;
      return { ten, dangDung: tt.dangDung === ten, conLimit, limitDenKhi: s.limitDenKhi || null, loi: s.loi || null };
    })
    .sort((a, b) => a.ten.localeCompare(b.ten));
}

/** Tài khoản sẵn sàng (chưa limit, hoặc limit đã hết hạn); ưu tiên tài khoản đang dùng. */
function sanSang() {
  const ds = danhSach().filter((x) => !x.conLimit);
  ds.sort((a, b) => (b.dangDung ? 1 : 0) - (a.dangDung ? 1 : 0));
  return ds;
}

function danhDauLimit(ten, loi) {
  const tt = docTT();
  tt.tk ||= {};
  tt.tk[ten] = { limitDenKhi: Date.now() + RESET_MS, loi: String(loi || "").slice(0, 200), luc: Date.now() };
  ghiTT(tt);
}

async function tabMuse() {
  const l = await (await fetch(`http://127.0.0.1:${CONG}/json/list`, { signal: AbortSignal.timeout(5000) })).json();
  return l.find((t) => t.type === "page" && /muse\.ai/.test(t.url)) || l.find((t) => t.type === "page");
}

/** Nạp cookie 1 tài khoản vào Chromium 9345 và xác nhận đã đăng nhập. */
export async function nap(ten, onTienDo = () => {}) {
  const file = path.join(KHO, ten + ".json");
  const ck = JSON.parse(fs.readFileSync(file, "utf8"));
  const { chromium } = require("playwright-core");
  const b = await chromium.connectOverCDP(`http://127.0.0.1:${CONG}`);
  try {
    const ctx = b.contexts()[0];
    onTienDo(`Nạp tài khoản ${ten}`);
    await ctx.clearCookies();
    await ctx.addCookies(ck.map((c) => ({ ...c, url: undefined })).map((c) => ({
      name: c.name, value: c.value, domain: c.domain, path: c.path || "/",
      expires: c.expires && c.expires > 0 ? c.expires : undefined,
      httpOnly: !!c.httpOnly, secure: c.secure !== false, sameSite: ["Strict", "Lax", "None"].includes(c.sameSite) ? c.sameSite : "Lax",
    })));
    let p = ctx.pages().find((x) => /muse\.ai/.test(x.url()));
    if (!p) { p = await ctx.newPage(); }
    await p.goto("https://muse.ai/", { timeout: 60000, waitUntil: "domcontentloaded" }).catch(() => {});
    await p.reload({ timeout: 60000, waitUntil: "domcontentloaded" }).catch(() => {});
    await cho(5000);
    const dangNhap = (await ctx.cookies()).some((c) => c.name === "hatch_sess" && /muse\.ai$/.test(c.domain));
    const chu = await p.evaluate(() => document.body.innerText.slice(0, 400)).catch(() => "");
    const ok = dangNhap && !/Log in or create an account|Mobile number or email/i.test(chu);
    if (ok) { const tt = docTT(); tt.dangDung = ten; ghiTT(tt); }
    return ok;
  } finally { await b.close().catch(() => {}); }
}

/** Đảm bảo đang có 1 tài khoản còn lượt được nạp; trả tên tài khoản hoặc ném nếu hết. */
export async function damBao(onTienDo = () => {}) {
  const tt = docTT();
  const ss = sanSang();
  if (!ss.length) throw new Error("HET_TAT_CA: mọi tài khoản Muse đều đã hết hạn mức tuần — chờ reset hoặc thêm tài khoản");
  if (tt.dangDung && ss.some((x) => x.ten === tt.dangDung)) return tt.dangDung; // đang dùng tài khoản còn lượt
  for (const x of ss) { if (await nap(x.ten, onTienDo)) return x.ten; danhDauLimit(x.ten, "nạp cookie thất bại (phiên hết hạn?)"); }
  throw new Error("HET_TAT_CA: không nạp được tài khoản Muse nào còn lượt");
}

function bocXoay(fn) {
  return async (opts = {}) => {
    const onTienDo = opts.onTienDo || (() => {});
    let lanCuoi;
    for (let vong = 0; vong < 12; vong++) {
      const ten = await damBao(onTienDo);
      try {
        onTienDo(`Dùng tài khoản ${ten}`);
        return await fn({ ...opts, onTienDo });
      } catch (e) {
        lanCuoi = e;
        if (/HET_LUOT/.test(e.message)) {
          danhDauLimit(ten, e.message);
          const tt = docTT(); tt.dangDung = null; ghiTT(tt);
          onTienDo(`Tài khoản ${ten} hết hạn mức tuần → chuyển tài khoản khác`);
          continue;
        }
        throw e;
      }
    }
    throw lanCuoi || new Error("HET_TAT_CA: hết tài khoản Muse còn lượt");
  };
}

export const taoVideo = bocXoay((opts) => museweb.taoVideo(opts));
export const taoAnh = bocXoay((opts) => museweb.taoAnh(opts));

// thông tin nguồn: y như museweb nhưng tên khác, để xưởng chọn riêng nếu muốn
export const thongTin = { ...museweb.thongTin, id: "musepool", ten: "Muse (pool nhiều tài khoản)" };
export async function trangThai() {
  const base = await museweb.trangThai();
  const ss = sanSang().length;
  return { ...base, ok: base.ok && ss > 0, taiKhoan: danhSach().length, sanSang: ss };
}
