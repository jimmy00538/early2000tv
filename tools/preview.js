#!/usr/bin/env node
// 預覽某一台某一天實際會播什麼（節目、廣告、台呼，一段一段列出來）
//
// 用法：
//   node tools/preview.js 9                 今天的 9 台
//   node tools/preview.js 9 2026-12-20      指定日期（電視的一天從早上 6 點算起）
//   node tools/preview.js 9 2026-12-20 -v   每一段都列出影片 ID
//   node tools/preview.js all               所有頻道今天的節目表（只列節目名稱）
const { load, dayStart, DOW, clock } = require("./engine");

const args = process.argv.slice(2);
if (!args.length) {
  console.log("用法：node tools/preview.js <頻道號碼|all> [YYYY-MM-DD] [-v]");
  process.exit(1);
}
const verbose = args.includes("-v");
const rest = args.filter(a => a !== "-v");
const which = rest[0], date = rest[1];
const { D, T } = load();
const t0 = dayStart(date);
const B = T.bday(t0 + 1000);
const KIND = { pg: "節目", ad: "廣告", clip: "台呼", gap: "空白", off: "收播" };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

const chans = which === "all" ? D.ch : D.ch.filter(c => String(c.n) === String(which));
if (!chans.length) { console.log(`找不到 ${which} 台。現有頻道：${D.ch.map(c => c.n).join(" ")}`); process.exit(1); }

for (const c of chans) {
  console.log(`\n== ${c.n} ${c.name}　週${DOW[B.dow]}`);
  for (const s of T.slots(c, B.dow)) {
    const sl = T.slotAt(c, t0 + s.s * 6e4 + 1000);
    if (which === "all") { console.log(`  ${clock(s.s)}  ${sl.t}`); continue; }
    const S = T.segs(c, sl);
    const cnt = {};
    for (const x of S) cnt[x.k] = (cnt[x.k] || 0) + x.len;
    const sum = Object.entries(cnt).map(([k, v]) => `${KIND[k] || k} ${mmss(v)}`).join("、");
    console.log(`  ${clock(s.s)}-${clock(s.e)}  ${sl.t}  [${s.k}]　${sum}`);
    if (verbose) for (const x of S) {
      const g = x.g && x.g !== s.k ? `(${x.g}) ` : "";
      console.log(`      ${mmss(x.at).padStart(6)}  ${(KIND[x.k] || x.k).padEnd(2, "　")} ${mmss(x.len).padStart(6)}  ${g}${x.id || ""} ${x.t || ""}`);
    }
  }
}
