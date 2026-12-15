// 把網站 tv.js 裡「排節目」的那一段原封不動拿出來，在電腦上跑。
// 網站怎麼排，這裡就怎麼排，所以預覽和檢查看到的就是網站實際會播的內容。
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");

function load(dir = ROOT) {
  const src = fs.readFileSync(path.join(dir, "tv.js"), "utf8");
  const D = JSON.parse(fs.readFileSync(path.join(dir, "tv.json"), "utf8"));
  const a = src.indexOf("const esc="), b = src.indexOf("const now=()=>");
  if (a < 0 || b < 0) throw new Error("tv.js 的結構跟預期不同，找不到排節目的程式段落");
  const tr = k => { const q = (D.rk || {})[k]; return q == null ? 3 : q; };
  const T = new Function("D", "bad", "gf", "DAY", "TZ", "six", "tr",
    src.slice(a, b) + ";return{segs,slots,at,bday,hm,slotAt}")(D, new Set(), {}, 864e5, 288e5, 360, tr);
  return { D, T };
}

// 台灣時間某一天 06:00 的時間戳（電視的「一天」從早上 6 點開始）
function dayStart(dateStr) {
  const d = dateStr ? new Date(dateStr + "T06:00:00+08:00") : new Date();
  if (!dateStr) {
    const tw = new Date(d.getTime() + 8 * 36e5);
    let t = Date.UTC(tw.getUTCFullYear(), tw.getUTCMonth(), tw.getUTCDate(), 6) - 8 * 36e5;
    if (t > d.getTime()) t -= 864e5;
    return t;
  }
  return d.getTime();
}

const DOW = ["日", "一", "二", "三", "四", "五", "六"];
const clock = m => { m = Math.floor(m + 360) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };

module.exports = { load, dayStart, DOW, clock, ROOT };
