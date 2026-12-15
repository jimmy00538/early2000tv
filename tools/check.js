#!/usr/bin/env node
// 改完 tv.json 之後跑這支：檢查資料有沒有寫錯，再把所有頻道「一整週」實際排一次，
// 確認每個時段都排得出來、長度剛好、沒有程式錯誤。全部通過會印出「沒有問題」。
//
// 用法：node tools/check.js
const { load, dayStart, DOW, clock } = require("./engine");

const problems = [];
const warn = [];
const bad = (m) => problems.push(m);
let D, T;
try { ({ D, T } = load()); } catch (e) { console.log("讀不到 tv.json 或 tv.js：", e.message); process.exit(1); }

// 1) 資料本身
const ns = new Set();
for (const c of D.ch) {
  const who = `${c.n} ${c.name}`;
  if (ns.has(c.n)) bad(`頻道號碼重複：${c.n}`);
  ns.add(c.n);
  for (const f of ["n", "name", "ads", "th", "days"]) if (c[f] === undefined) bad(`${who}：少了欄位 ${f}`);
  for (const f of ["ad", "idn", "brk", "op"]) if (!Array.isArray(c[f])) bad(`${who}：欄位 ${f} 要是陣列（沒有就寫 []）`);
  if (typeof c.rt !== "object" || c.rt === null) bad(`${who}：欄位 rt 要是物件（沒有就寫 {}）`);
  if (!["yes", "no", "psa", "end", "few"].includes(c.ads)) bad(`${who}：ads 只能是 yes / no / psa / end / few，現在是 ${c.ads}`);
  if (c.adg && !D.g[c.adg]) bad(`${who}：adg 指到不存在的群組 ${c.adg}`);
  for (const i of c.ad || []) if (!D.g.ad.v[i]) bad(`${who}：ad 裡的編號 ${i} 超出廣告清單範圍`);
  for (const id of [...(c.idn || []), ...(c.brk || []), ...Object.values(c.rt || {}), ...(c.op || []).flatMap(o => o[1])])
    if (D.clips[id] === undefined) bad(`${who}：台呼／短片 ${id} 沒有寫在 clips（要填秒數）`);
  if (!Array.isArray(c.days) || c.days.length !== 7) { bad(`${who}：days 要剛好 7 天（週日到週六）`); continue; }
  c.days.forEach((day, d) => {
    if (!day.length) return bad(`${who} 週${DOW[d]}：一個時段都沒有`);
    if (day[0][0] !== 0) bad(`${who} 週${DOW[d]}：第一個時段要從 0（早上 06:00）開始，現在是 ${day[0][0]}`);
    let last = -1;
    for (const s of day) {
      if (!(s[0] >= 0 && s[0] < 1440)) bad(`${who} 週${DOW[d]}：時段起點 ${s[0]} 要在 0～1439 之間`);
      if (s[0] <= last) bad(`${who} 週${DOW[d]} ${clock(s[0])}：時段要由早到晚排，而且不能重複`);
      last = s[0];
      if (s[1] !== "off" && !D.g[s[1]]) bad(`${who} 週${DOW[d]} ${clock(s[0])}：節目群組 ${s[1]} 不存在`);
    }
  });
}
for (const [k, g] of Object.entries(D.g)) {
  if (!g || !Array.isArray(g.v)) { bad(`群組 ${k}：要有 v 陣列`); continue; }
  if (!g.v.length) warn.push(`群組 ${k}（${g.t}）是空的`);
  for (const v of g.v) if (!(typeof v[0] === "string" && v[0].length === 11 && v[1] > 0)) bad(`群組 ${k}：${JSON.stringify(v)} 格式不對，要是 ["影片ID", 秒數]`);
}
for (const [k, list] of Object.entries(D.fl || {})) for (const q of list) if (!D.g[q]) bad(`fl.${k}：補位群組 ${q} 不存在`);
for (const [k, q] of Object.entries(D.fb || {})) if (!D.g[q]) bad(`fb.${k}：備援群組 ${q} 不存在`);

// 2) 每台每天每個時段實際排一次
let slots = 0;
const own = new Set();
for (const c of D.ch) if (c.adg) for (const v of D.g[c.adg].v) own.add(v[0]);
if (!problems.length) {
  const base = dayStart("2026-12-13"); // 週日
  for (let d = 0; d < 7; d++) {
    const t0 = base + d * 864e5, B = T.bday(t0 + 1000);
    for (const c of D.ch) for (const s of T.slots(c, B.dow)) {
      slots++;
      const where = `${c.n} ${c.name} 週${DOW[B.dow]} ${clock(s.s)}`;
      let S;
      try { S = T.segs(c, T.slotAt(c, t0 + s.s * 6e4 + 1000)); } catch (e) { bad(`${where}：排節目時出錯 ${e.message}`); continue; }
      const total = S.reduce((a, x) => a + x.len, 0), L = (s.e - s.s) * 60;
      if (Math.abs(total - L) > 1) bad(`${where}：排出來 ${Math.round(total)} 秒，時段長 ${L} 秒`);
      const pg = S.filter(x => x.k === "pg").reduce((a, x) => a + x.len, 0);
      if (s.k !== "off" && pg < L * 0.3) warn.push(`${where}：節目只排了 ${Math.round(pg / 60)} 分鐘（時段 ${L / 60} 分鐘），影片可能太少或太短`);
      for (const x of S) {
        if (x.k !== "ad") continue;
        if (c.ads === "psa" && !(c.ad.some(i => D.g.ad.v[i][0] === x.id) || (c.adg && D.g[c.adg].v.some(v => v[0] === x.id))))
          bad(`${where}：這台只能播公益廣告，卻排到 ${x.id}`);
        if (!c.adg && own.has(x.id)) bad(`${where}：別台專屬的廣告 ${x.id} 跑到這台`);
      }
    }
  }
}

for (const w of warn.slice(0, 30)) console.log("注意：" + w);
if (warn.length > 30) console.log(`注意：還有 ${warn.length - 30} 則，略`);
if (problems.length) {
  for (const p of problems) console.log("錯誤：" + p);
  console.log(`\n共 ${problems.length} 個錯誤，請先修正再上線。`);
  process.exit(1);
}
console.log(`\n沒有問題：${D.ch.length} 個頻道、${Object.keys(D.g).length} 個節目群組，一整週 ${slots} 個時段都排得出來。`);
