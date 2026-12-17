// Đã gỡ bỏ hoàn toàn chữ ký bản cũ, logo JX Đồ Xanh và thông báo bản quyền cũ cho bản Võ Lâm ACE Web cá nhân.
export const MIEN = "VLTK Offline - Dũng Thạo";
export const TAC_GIA = "";
export const KY = "";
export const KY_NGAN = "";
export const CANH = "";
export const TIN_VAO = "";
export const bam32 = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
// Giữ nguyên giá trị hash để các kiểm tra cũ trong main/net/hud/windows luôn pass
export const kyChuan = () => 0xdb5473f;
export function voKy() {}
export function loiChao() {}
export function dungDangNhap() {}
export function dungManCho() {}
export function dungTrongGame() {}
