import { useState, useEffect } from "react";

/* Creators.app dashboard: Bookings (first-time + calls), Availability & pricing,
   unsaved-changes guards, fan request side panel, decline + refund, cancel all,
   and "call soon / call started" notifications. Use the Demo bar (bottom-left) to
   trigger the call-window states. */

/* Call notifications fire automatically, ms after the page loads (edit to taste). */
const TIMING = { soon: 20000, live: 60000 };
const used = (r, t) => r.some(([a, b]) => mins(t) >= mins(a) && mins(t) < mins(b));
const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const TIMES = [];
for (let h = 6; h <= 23; h++)
  for (const m of [0, 30])
    TIMES.push(`${h % 12 || 12}:${m ? "30" : "00"} ${h < 12 ? "AM" : "PM"}`);
const mins = (t) => {
  const [a, p] = t.split(" ");
  let [h, m] = a.split(":").map(Number);
  if (p === "PM" && h !== 12) h += 12;
  if (p === "AM" && h === 12) h = 0;
  return h * 60 + m;
};
const day = (on, r) => ({ on, r });
const monOf = (iso) => new Date(iso + "T00:00:00").toLocaleString("en", { month: "short" }).toUpperCase();
const dayOf = (iso) => +iso.slice(8, 10);
const rangeLabel = (a, b) =>
  a === b ? `${dayOf(a)}` : a.slice(0, 7) === b.slice(0, 7) ? `${dayOf(a)}–${dayOf(b)}` : `${dayOf(a)} ${monOf(a)}–${dayOf(b)} ${monOf(b)}`;
const DEFAULT_HOURS = {
  Monday: day(true, [
    ["10:00 AM", "1:00 PM"],
    ["2:00 PM", "6:00 PM"],
  ]),
  Tuesday: day(true, [
    ["10:00 AM", "1:00 PM"],
    ["2:00 PM", "6:00 PM"],
  ]),
  Wednesday: day(true, [["10:00 AM", "2:00 PM"]]),
  Thursday: day(true, [["11:00 AM", "1:00 PM"]]),
  Friday: day(true, [["10:00 AM", "4:00 PM"]]),
  Saturday: day(true, [["11:00 AM", "2:00 PM"]]),
  Sunday: day(false, []),
};
const INIT = {
  hours: DEFAULT_HOURS,
  unavail: [{ id: 1, from: "2026-10-15", to: "2026-10-16", why: "Travelling" }],
  rules: { gap: "15 min", notice: "24 hours", ahead: "30 days ahead" },
  prices: { video: 800, audio: 500 },
};
const REQS = [
  {
    id: 1,
    name: "Priya Sharma",
    who: "@priya.wellness",
    hint: "First-time booking",
    since: "Aug 2026",
    other: "1 other request for this time · the first one you accept gets the slot",
    exp: "22h",
    price: 1500,
    kind: "Video · 30 min",
    when: "Thu, Oct 8 · 4:00 – 4:30 PM",
    note: "Excited to chat about my wellness routine — first time booking! I'd love tips on building a morning habit.",
  },
  {
    id: 2,
    name: "Rohan Mehta",
    who: "@rohan.lifts",
    hint: "Booked 2 calls before",
    exp: "40h",
    price: 800,
    kind: "Voice · 15 min",
    when: "Fri, Oct 9 · 11:00 – 11:15 AM",
    note: "Quick fitness Q&A, following up on your last reel.",
  },
];
const UPCOMING = [
  {
    id: 11,
    name: "Kabir Singh",
    d: "5",
    m: "TODAY",
    when: "4:00 – 4:30 PM",
    kind: "Video · 30 min",
    price: 1500,
  },
  {
    id: 12,
    name: "Ananya Rao",
    d: "7",
    m: "WED",
    when: "6:00 – 6:15 PM",
    kind: "Voice · 15 min",
    price: 800,
  },
  {
    id: 13,
    name: "Meera Iyer",
    d: "10",
    m: "SAT",
    when: "12:00 – 12:30 PM",
    kind: "Video · 30 min",
    price: 1500,
  },
];
const NAV = [
  [
    "Overview",
    [
      ["Home", "home"],
      ["Bookings", "bookings"],
      ["Messages", "x"],
      ["Analytics", "x"],
    ],
  ],
  [
    "Main",
    [
      ["Brands & Work", "x"],
      ["DM Automation", "x"],
      ["Scheduling Posts", "x"],
    ],
  ],
  [
    "More",
    [
      ["Wallet & Earnings", "x"],
      ["Learn & Earn", "x"],
    ],
  ],
];

const CSS = `
.db{color-scheme:light;font-family:Inter,system-ui,sans-serif;color:#18181b;background:#fff;min-height:100vh;display:grid;grid-template-columns:200px 1fr;font-size:12px}
.db *{box-sizing:border-box}.db button{font-family:inherit;cursor:pointer}
@media(max-width:800px){.db{grid-template-columns:1fr}.db .side{display:none}}
.side{background:#f7f7f8;border-right:1px solid #ececec;padding:14px 10px;display:flex;flex-direction:column;gap:4px;min-height:100vh}
.side .brand{font-weight:700;font-size:13px;padding:2px 8px 10px}
.side .site{background:#fff;border:1px solid #e4e4e7;border-radius:8px;padding:7px 8px;margin-bottom:6px;font-size:10.5px}
.side h6{margin:10px 8px 2px;font-size:9px;color:#a1a1aa;font-weight:600}
.side button.i{display:flex;justify-content:space-between;width:100%;text-align:left;border:0;background:none;padding:7px 8px;border-radius:6px;font-size:11.5px;color:#3f3f46}
.side button.i.on{background:#fff;box-shadow:0 0 0 1px #e4e4e7;font-weight:600}
.dot{width:7px;height:7px;border-radius:50%;background:#ef4444;margin-top:4px}
.me{margin-top:auto;padding:8px;font-size:11px;display:flex;gap:8px;align-items:center}
.me i{width:24px;height:24px;border-radius:50%;background:#18181b;color:#fff;display:grid;place-items:center;font-style:normal;font-size:9px}
.main{padding:22px 28px;position:relative;min-width:0}
.main h1{font-size:18px;margin:0 0 2px}.mut{color:#71717a}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px;flex-wrap:wrap}
.btn{border:1px solid #d4d4d8;background:#fff;border-radius:7px;padding:7px 12px;font-size:11.5px;font-weight:500}
.btn.dark{background:#4D4D4D;color:#fff;border-color:#18181b}.btn.red{background:#ef4444;color:#fff;border-color:#ef4444}
.btn:disabled{opacity:.45;cursor:not-allowed}
.lnk{background:none;border:0;padding:0;font-size:11px;color:#71717a}.lnk:hover{color:#18181b}
.hero{background:#fafafa;color:#fff;border-radius:14px;padding:28px;max-width:640px}
.hero h2{font-size:22px;line-height:1.2;margin:8px 0 10px}.hero p{color:#a1a1aa;max-width:420px;margin:0 0 16px}
.two{display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:640px;margin-top:12px}
.box{border:1px solid #e4e4e7;border-radius:10px;padding:14px;background:#fff}
.layout{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:14px;align-items:start}
@media(max-width:1000px){.layout{grid-template-columns:1fr}}
.tabs{display:flex;gap:6px;margin-bottom:14px}.tabs button{border:1px solid #e4e4e7;background:#fff;border-radius:6px;padding:6px 12px;font-size:11px}.tabs .on{background:#18181b;color:#fff}
.drow{display:grid;grid-template-columns:20px 84px 1fr 40px;gap:8px;align-items:center;padding:9px 0;border-top:1px solid #f1f1f1}
.drow:first-of-type{border-top:0}
.rngs{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.rng{display:inline-flex;gap:4px;align-items:center;border:1px solid #e4e4e7;border-radius:6px;padding:3px 6px}
.rng.bad{border-color:#dc2626}
.db select,.db input[type=date],.db input[type=number],.db textarea{color:#18181b;font-family:inherit;font-size:11px;border:1px solid #e4e4e7;border-radius:6px;padding:5px 6px;background:#fff}
.rng select{border:0;padding:2px}
.plus{border:1px solid #e4e4e7;background:#fff;border-radius:6px;width:24px;height:24px}
.ch{display:flex;justify-content:space-between;background:#f4f4f2;border-radius:8px;padding:8px 10px;margin:8px 0}
.rule{display:flex;justify-content:space-between;align-items:center;padding:6px 0}
.note{background:#f7f7f8;border-radius:8px;padding:9px 10px;margin-top:10px;color:#52525b;font-size:10.5px}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px}
@media(max-width:700px){.stats{grid-template-columns:1fr 1fr}}
.stat{background:#f4f4f2;border-radius:8px;padding:9px 10px}.stat b{display:block;font-size:15px}
.req{border:1px solid #e4e4e7;border-radius:10px;padding:12px;margin-bottom:10px}
.req .h{display:flex;justify-content:space-between;gap:8px}
.pill{background:#fff4e5;color:#b45309;border-radius:99px;padding:2px 8px;font-size:10px;white-space:nowrap}
.acts{display:flex;justify-content:flex-end;gap:8px;margin-top:10px}
.up{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #f1f1f1}
.date{width:36px;text-align:center;border-radius:6px;background:#f4f4f2;padding:3px 0;font-size:9px}.date b{display:block;font-size:13px}.date.t{background:#18181b;color:#fff}
.next{background:#18181b;color:#fff;border-radius:12px;padding:14px;margin-bottom:10px}
.next .btn{width:100%;margin-top:10px}
.menu{position:absolute;right:0;top:100%;background:#fff;border:1px solid #e4e4e7;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:4px;z-index:5;width:190px}
.menu button{width:100%;text-align:left;border:0;background:none;padding:8px;border-radius:6px;font-size:11px;color:#dc2626}
.ov{position:fixed;inset:0;background:rgba(0,0,0,.35);display:grid;place-items:center;z-index:30;padding:16px}
.modal{background:#fff;border-radius:14px;padding:20px;width:100%;max-width:380px;box-shadow:0 20px 60px rgba(0,0,0,.25)}
.modal h3{margin:0 0 4px;font-size:14px}.modal .btn{width:100%;margin-top:8px}
.drawer{position:fixed;right:0;top:0;bottom:0;width:340px;max-width:100%;background:#fff;box-shadow:-10px 0 40px rgba(0,0,0,.15);padding:20px;z-index:30;overflow:auto}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.chips button{border:1px solid #e4e4e7;background:#fff;border-radius:99px;padding:4px 10px;font-size:11px}.chips .on{background:#18181b;color:#fff}
.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#166534;color:#fff;padding:9px 14px;border-radius:8px;font-size:11.5px;z-index:50}
.notif{position:fixed;right:20px;top:20px;width:290px;background:#fff;border:1px solid #e4e4e7;border-radius:12px;box-shadow:0 12px 36px rgba(0,0,0,.18);padding:12px;z-index:40}
.notif .acts .btn{padding:6px 10px}
.demo{position:fixed;left:12px;bottom:12px;background:#fff;border:1px dashed #a1a1aa;border-radius:8px;padding:8px;z-index:60;font-size:10px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;max-width:230px}
.demo button{font-size:10px;padding:3px 6px;border:1px solid #d4d4d8;background:#fafafa;border-radius:5px}
.sk{height:10px;background:#ececec;border-radius:4px;margin:8px 0}
.err{color:#dc2626;font-size:10.5px;margin-top:6px}
`;


/* Styles for the redesigned sidebar + first-time Bookings screen. Added as a separate sheet; the CSS above is untouched. */
const DB_CSS = `
@media(min-width:801px){.db{grid-template-columns:260px 1fr}}
.db .side{background:#f6f5f3;border-right:1px solid #ebe9e5;padding:24px 16px;gap:2px}
.db .side .brand{display:flex;align-items:center;gap:8px;font-size:15px;font-weight:700;padding:0 6px 24px;color:#18171d}
.db .side .lab{font-size:10px;letter-spacing:.08em;color:#8a8a93;margin:0 6px 8px;text-transform:uppercase}
.db .side .site{display:flex;align-items:center;gap:10px;border-radius:12px;padding:10px;font-size:12px;margin-bottom:10px;color:#353241}
.db .side .site .av,.db .side .me i{width:26px;height:26px;border-radius:50%;background:#18171d;color:#fff;display:grid;place-items:center;font-size:10px;font-style:normal;flex:none}
.db .side .site .tx{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.db .side h6{margin:18px 6px 6px;font-size:10px;letter-spacing:.08em;color:#8a8a93;font-weight:500}
.db .side button.i{align-items:center;justify-content:flex-start;gap:10px;padding:9px 10px;border-radius:8px;font-size:13px;color:#4b4a55}
.db .side button.i svg{flex:none;color:#6c6c77}
.db .side button.i.on{background:#fff;box-shadow:0 0 0 1px #e4e4e7;color:#18171d;font-weight:600}
.db .side button.i.on svg{color:#18171d}
.db .side button.i .bd{margin-left:auto;background:#ef4444;color:#fff;border-radius:99px;min-width:16px;height:16px;padding:0 4px;font-size:9px;font-weight:600;display:grid;place-items:center}
.db .side .me{background:#fff;border:1px solid #e4e4e7;border-radius:12px;padding:10px 12px;gap:10px}
.db .side .me .nm{flex:1;min-width:0;font-size:12px;font-weight:600;color:#18171d}
.db .side .me .nm span{display:block;font-weight:400;font-size:9.5px;color:#8a8a93;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.db .main.bk0{padding:48px 40px 64px}
.bk-h1{font-size:28px;font-weight:700;color:#353241;margin:0}
.bk-sub{font-size:13px;color:#5f5f69;margin:4px 0 28px}
.bk-hero{position:relative;overflow:hidden;background:#19181c;color:#fff;border-radius:20px;padding:56px 64px;min-height:400px;display:flex;align-items:center;justify-content:space-between;gap:32px}
.bk-copy{position:relative;z-index:1;max-width:520px}
.bk-eye{display:block;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:#a1a1aa}
.bk-hero h2{font-size:38px;line-height:1.15;font-weight:700;margin:18px 0 16px;color:#fff}
.bk-hero p{font-size:13.5px;line-height:1.6;color:#b4b4bb;margin:0 0 24px;max-width:470px}
.bk-cta{display:inline-flex;align-items:center;gap:8px;background:#fff;color:#18171d;border:0;border-radius:8px;padding:12px 18px;font-size:13px;font-weight:600}
.bk-hero small{display:block;font-size:11px;color:#8a8a93;margin-top:22px}
.bk-vis{position:relative;flex:none;width:400px;height:340px}
.bk-vis .r{position:absolute;top:50%;left:50%;border-radius:50%;border:1px solid rgba(255,255,255,.12);transform:translate(-50%,-50%)}
.bk-vis .r1{width:360px;height:360px}.bk-vis .r2{width:280px;height:280px}.bk-vis .r3{width:200px;height:200px}
.bk-req{position:absolute;top:70px;left:20px;width:270px;background:#fff;color:#18171d;border-radius:14px;padding:14px;transform:rotate(5deg);box-shadow:0 18px 40px rgba(0,0,0,.35)}
.bk-req .tp{display:flex;align-items:center;gap:8px}
.bk-req .av{width:22px;height:22px;border-radius:50%;background:#ececec;display:grid;place-items:center;font-size:10px;flex:none}
.bk-req .tp div{flex:1;min-width:0}
.bk-req b{font-size:12px}
.bk-req small{display:block;font-size:9.5px;color:#71717a;margin:0}
.bk-req .btns{display:flex;gap:8px;margin-top:12px}
.bk-req .btns span{flex:1;text-align:center;border:1px solid #e4e4e7;border-radius:8px;padding:8px 0;font-size:11px;font-weight:600}
.bk-req .btns .dk{background:#19181c;color:#fff;border-color:#19181c}
.bk-tag{position:absolute;left:150px;top:228px;display:flex;align-items:center;gap:6px;background:#fff;color:#18171d;border-radius:99px;padding:7px 12px;font-size:10.5px;font-weight:600;box-shadow:0 10px 24px rgba(0,0,0,.3);white-space:nowrap}
.bk-start{margin-top:24px;border:1px solid #e4e4e7;border-radius:16px;background:#fff;overflow:hidden}
.bk-start header{display:flex;justify-content:space-between;align-items:center;padding:16px 24px;border-bottom:1px solid #ececec;font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#71717a}
.bk-prog{display:flex;align-items:center;gap:8px;letter-spacing:0;text-transform:none;font-size:11px}
.bk-prog i{display:block;width:22px;height:3px;border-radius:2px;background:#e4e4e7}
.bk-steps{display:grid;grid-template-columns:1fr 1fr}
.bk-steps>div{padding:28px 28px 32px}
.bk-steps>div+div{border-left:1px solid #ececec}
.bk-n{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;background:#f1f0ee;font-size:11px;color:#353241}
.bk-steps h3{margin:14px 0 6px;font-size:16px;font-weight:600;color:#353241;display:flex;align-items:center;gap:8px}
.bk-opt{font-size:9.5px;font-weight:500;color:#71717a;background:#f4f4f2;border:1px solid #e4e4e7;border-radius:99px;padding:2px 8px}
.bk-steps p{margin:0 0 16px;font-size:13px;line-height:1.55;color:#71717a;max-width:420px}
.bk-dk{display:inline-flex;align-items:center;gap:8px;background:#19181c;color:#fff;border:0;border-radius:8px;padding:9px 14px;font-size:12px;font-weight:600}
/* desktop-size text for the whole dashboard */
.db{font-size:14px}
.db .main{padding:48px 40px 96px}
.db .main h1{font-size:28px;font-weight:700;color:#353241}
.db .btn{font-size:13px;padding:9px 14px;border-radius:8px}
.db .lnk{font-size:13px}
.db .stat{padding:14px 16px}.db .stat b{font-size:22px}
.db .box,.db .req{padding:18px}
.db .pill{font-size:11px}
.db select,.db input[type=number],.db input[type=date],.db textarea{font-size:13px}
.db .up{padding:12px 0}.db .date{width:44px;font-size:10px}.db .date b{font-size:15px}
.db .next{padding:18px}
.db .modal h3,.db .drawer b{font-size:16px}
/* availability page (Figma) */
.av-back{display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:0;font-size:13px;color:#71717a;margin-bottom:14px}
.av-top{margin-bottom:22px;align-items:flex-start}
.av-top p{font-size:14px;margin:4px 0 0}
.av-actions{display:flex;gap:12px;align-items:center}
.av-tz{display:inline-flex;align-items:center;gap:8px;border:1px solid #e4e4e7;border-radius:8px;padding:9px 14px;font-size:13px;background:#fff;color:#353241}
.av-save{background:#353241;color:#fff;border:0;border-radius:8px;padding:10px 18px;font-size:13px;font-weight:600}
.av-save:disabled{background:#ececea;color:#9a9aa3;cursor:not-allowed}
.av-save.busy:disabled{background:#353241;color:#fff}
.av-tabs{display:flex;gap:8px;margin-bottom:18px}
.av-tabs button{border:1px solid #e4e4e7;background:#fff;border-radius:8px;padding:8px 16px;font-size:13px;color:#4b4a55}
.av-tabs .on{background:#353241;border-color:#353241;color:#fff}
.av-card{background:#fff;border:1px solid #e4e4e7;border-radius:14px;padding:24px 28px}
.av-card h3{margin:0 0 6px;font-size:15px;font-weight:600;color:#353241}
.av-d{margin:0 0 18px;font-size:13px;line-height:1.55;color:#71717a}
.av-row{display:grid;grid-template-columns:22px 110px minmax(0,1fr) auto;gap:14px;align-items:center;padding:14px 0;border-top:1px solid #f0efed}
.av-d+.av-row{border-top:0}
.av-row input[type=checkbox]{width:18px;height:18px;accent-color:#18171d;margin:0}
.av-row b{font-size:14px;color:#353241}
.av-rng{display:inline-flex;align-items:center;gap:2px;border:1px solid #e4e4e7;border-radius:8px;padding:6px 10px;background:#fff}
.db .av-rng select{appearance:none;-webkit-appearance:none;border:0;background:none;padding:0 2px;font-size:13px;color:#353241;cursor:pointer}
.av-rng.bad{border-color:#dc2626}
.av-plus{width:30px;height:30px;border:1px solid #e4e4e7;background:#fff;border-radius:8px;font-size:16px;color:#4b4a55;line-height:1}
.av-copy{background:none;border:0;font-size:12px;color:#8a8a93}
.av-copy:disabled{opacity:.4;cursor:not-allowed}
.av-note{display:flex;gap:10px;align-items:flex-start;background:#f6f5f3;border-radius:10px;padding:14px 16px;margin-top:16px;font-size:12.5px;line-height:1.5;color:#52525b}
.av-note svg{flex:none;margin-top:2px}
.av-side{display:flex;flex-direction:column;gap:14px}
.av-chip{display:flex;align-items:center;gap:12px;background:#f6f5f3;border-radius:10px;padding:10px 12px;margin:14px 0}
.av-date{width:44px;text-align:center;background:#fff;border:1px solid #ebe9e5;border-radius:8px;padding:4px 0;font-size:9px;letter-spacing:.04em;color:#71717a}
.av-date b{display:block;font-size:12px;letter-spacing:0;color:#18171d}
.av-chip .tx{flex:1;font-size:13px}.av-chip .tx b{display:block;color:#353241}.av-chip .tx span{font-size:12px;color:#71717a}
.av-full{width:100%;background:#fff;border:1px solid #e4e4e7;border-radius:8px;padding:10px;font-size:13px;font-weight:500;color:#353241}
.av-rule{display:flex;justify-content:space-between;align-items:center;padding:8px 0;font-size:13px;color:#353241}
.db .av-rule select{appearance:none;-webkit-appearance:none;border:1px solid #e4e4e7;border-radius:8px;padding:6px 30px 6px 12px;font-size:12.5px;color:#353241;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2371717a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 10px center}
.av-bullet{display:flex;align-items:center;gap:8px;font-weight:600;font-size:13px;margin:12px 0 8px;color:#353241}
.av-bullet i{width:7px;height:7px;border-radius:50%;background:#18171d;flex:none}
.bpage{position:fixed;right:28px;bottom:24px;display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #e4e4e7;border-radius:99px;padding:8px 8px 8px 18px;box-shadow:0 8px 24px rgba(0,0,0,.1);z-index:20}
.bpage span{display:block;line-height:1.3}
.bpage small{display:block;font-size:10.5px;color:#8a8a93}
.bpage b{font-size:13px;color:#18171d}
.bpage .cp{border:1px solid #e4e4e7;background:#fff;border-radius:99px;padding:7px 14px;font-size:12px;font-weight:600;color:#353241}
.bpage .op{background:#18171d;color:#fff;border:0;border-radius:99px;padding:8px 14px;font-size:12px;font-weight:600;display:inline-flex;gap:6px;align-items:center}
@media(max-width:1000px){.av-row{grid-template-columns:22px 90px minmax(0,1fr) auto}}
@media(max-width:1000px){.bk-hero{flex-direction:column;align-items:flex-start;padding:32px}.bk-vis{display:none}.bk-steps{grid-template-columns:1fr}.bk-steps>div+div{border-left:0;border-top:1px solid #ececec}}
/* bookings dashboard + copy popover (Figma) */
.lg{display:inline-block;width:16px;height:16px;border-radius:4px;background:#18171d}
.db .btn.mg{display:inline-flex;align-items:center;gap:8px;font-weight:600;color:#353241}
.db .stats{gap:14px;margin-bottom:0}
.db .stat{background:#fff;border:1px solid #ebe9e5;border-radius:12px;padding:8px}
.db .stat .sv{display:block;background:#f4f4f2;border-radius:8px;padding:12px 14px;font-size:13px;color:#71717a}
.db .stat .sv b{display:block;font-size:26px;color:#18171d;margin-top:6px}
.db .stat .g{display:flex;align-items:center;gap:6px;color:#16a34a;font-size:13px;padding:12px 8px 4px}
.bk-hr{border:0;border-top:1px solid #ebe9e5;margin:28px 0 8px}
.pc{display:flex;justify-content:flex-end;margin-bottom:4px}
.sec{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:12px 0 10px;font-size:11.5px;letter-spacing:.08em;font-weight:600;color:#52525b;text-transform:uppercase}
.sec em{font-style:normal;background:#f1f0ee;border-radius:5px;padding:1px 7px;margin-left:8px;letter-spacing:0}
.sec .mut{text-transform:none;letter-spacing:0;font-weight:400;font-size:12.5px}
.req2{border:1px solid #e4e4e7;border-radius:12px;padding:18px 20px;margin-bottom:12px;background:#fff}
.req2 .h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.req2 .who{display:flex;gap:12px;align-items:flex-start}
.av2{width:30px;height:30px;border-radius:50%;background:#f1f0ee;display:grid;place-items:center;font-size:12px;font-weight:600;flex:none;color:#353241}
.req2 b{font-size:15px;color:#353241}
.req2 .mut{display:inline-flex;gap:5px;align-items:center;margin-left:10px;font-size:13px}
.req2 small{display:block;font-size:13px;color:#71717a;margin-top:3px}
.req2 .pr{display:flex;flex-direction:column;gap:8px;align-items:flex-end}
.req2 .wh{display:flex;gap:8px;align-items:center;font-size:13.5px;color:#52525b;margin:14px 0}
.req2 .ft{align-items:center;border-top:1px solid #f0efed;padding-top:14px}
.upl{position:relative;border:1px solid #e4e4e7;border-radius:12px;background:#fff}
.up2{display:flex;align-items:center;gap:14px;padding:14px 18px;border-top:1px solid #f0efed}
.up2:first-child{border-top:0}
.up2 .tx{flex:1;min-width:0}
.up2 .tx b{font-size:14.5px;color:#353241;display:block}
.up2 .tx span{display:flex;gap:6px;align-items:center;font-size:13px;color:#71717a;margin-top:3px}
.db .pill.gr{background:#e8f7ee;color:#15803d}.db .pill.rd{background:#fee2e2;color:#b91c1c}
.mini{display:inline-flex;gap:6px;align-items:center;border:1px solid #e4e4e7;background:#fff;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:600;color:#353241}
.mini.dk{background:#19181c;color:#fff;border-color:#19181c}.mini:disabled{opacity:.45;cursor:not-allowed}
.dots{background:none;border:0;color:#71717a;padding:4px}
.next2{background:#19181c;color:#fff;border-radius:14px;padding:18px;margin-bottom:12px}
.next2 .nh{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#d4d4d8}
.next2 .chip{background:rgba(255,255,255,.14);border-radius:6px;padding:3px 9px}
.next2 .nm{display:flex;gap:12px;align-items:center;margin:20px 0}
.next2 .av2{background:#3a3942;color:#fff}
.next2 b{font-size:16px}.next2 small{display:block;color:#a1a1aa;font-size:13px;margin-top:2px}
.db .next2 .btn{width:100%;background:#fff;color:#18171d;font-weight:600;border-color:#fff}
.next2 p{font-size:12.5px;color:#a1a1aa;margin:12px 0 0;line-height:1.5}
.aiag{display:flex;align-items:center;gap:10px;border:1px solid #e4e4e7;border-radius:12px;padding:14px 16px;font-size:13px;color:#353241;background:#fff}
.aiag span{flex:1;line-height:1.4}
.pv-bg{position:fixed;inset:0;z-index:24}
.pv{position:absolute;right:0;top:calc(100% + 6px);z-index:25;width:290px;background:#fff;border:1px solid #e4e4e7;border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.16);padding:16px;text-align:left}
.pv b{font-size:14px;color:#353241}.pv small{display:block;color:#71717a;font-size:12px;margin:3px 0 10px}
.pv label{display:flex;align-items:center;gap:10px;padding:6px 0;font-size:13px;color:#353241}
.pv label em{margin-left:auto;font-style:normal;font-size:11px;color:#8a8a93}
.pv p{font-size:11.5px;color:#8a8a93;margin:8px 0 0}
.pv .ft{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
.pv .btn{margin:0;width:auto}
/* modals + notifications (Figma) */
.row2{display:flex;gap:10px;margin-top:14px}.db .row2 .btn{flex:1;margin:0;width:auto}
.db input[type=text]{font-family:inherit;font-size:13px;border:1px solid #e4e4e7;border-radius:8px;padding:9px 10px;width:100%}
.cal{border:1px solid #e4e4e7;border-radius:10px;padding:12px}
.cal .hd{display:flex;justify-content:space-between;align-items:center;font-size:13.5px;font-weight:600;margin-bottom:8px}
.cal .g{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
.cal .wd{font-size:11px;color:#8a8a93;padding:4px 0}
.cal button.d{border:0;background:none;border-radius:6px;padding:8px 0;font-size:13px;color:#18171d}
.cal button.d:disabled{color:#c4c4cc;cursor:not-allowed}
.cal button.d.in{background:#f1f0ee}.cal button.d.end{background:#18171d;color:#fff}
.cal small{display:block;margin-top:8px;font-size:11.5px;color:#8a8a93}
.sum{background:#f4f4f2;border-radius:8px;padding:9px 12px;font-size:13px;margin:12px 0;font-weight:500}
.warn{background:#fff4e5;border:1px solid #fde4bf;border-radius:10px;padding:12px 14px;font-size:12.5px;color:#92400e;margin-top:12px;line-height:1.6}
.warn b{display:block;margin-bottom:4px}.warn p{margin:6px 0 0}
.db .notif{width:340px;padding:14px 16px}
.notif small{font-size:11px;letter-spacing:.06em;color:#71717a}.notif small.lv{color:#dc2626;font-weight:600}
.notif .x{position:absolute;top:10px;right:12px;background:none;border:0;color:#8a8a93}
.notif .nrow{display:flex;gap:10px;align-items:flex-start;margin:8px 0 12px}
.notif .nrow b{display:block;font-size:14px;margin-bottom:2px}.notif .nrow .mut{font-size:12px}
.db .notif .acts .btn{flex:1;display:inline-flex;gap:6px;justify-content:center;align-items:center;padding:8px 10px;font-size:12.5px}
/* round 3 */
.db .x{position:absolute;top:14px;right:16px;background:none;border:0;color:#8a8a93;font-size:14px}
.modal{position:relative}
.clk{display:inline-flex;gap:6px;align-items:center;font-size:12.5px;color:#52525b}
.mini.rdb{background:#dc4a4a;color:#fff;border-color:#dc4a4a}
.db .next2 .btn.red{background:#dc4a4a;color:#fff;border-color:#dc4a4a}
.db .next2 .btn:disabled{background:#2c2b31;color:#a1a1aa;border-color:#2c2b31;opacity:1}
.oth{display:flex;gap:8px;align-items:center;background:#f6f5f3;border-radius:8px;padding:8px 10px;font-size:12.5px;color:#52525b;margin:-4px 0 14px}
.addrow{display:flex;flex-basis:100%;flex-wrap:wrap;align-items:center;gap:6px;background:#f6f5f3;border-radius:10px;padding:8px 10px}
.db .addrow select{border:1px solid #18171d;border-radius:8px;padding:6px 8px;font-size:13px}
.addrow .ok{background:#18171d;color:#fff;border:0;border-radius:6px;width:28px;height:28px}.addrow .ok:disabled{opacity:.4}
.same{background:#f4f4f2;border-radius:8px;padding:8px 10px;font-size:12px;color:#52525b;margin:0 0 8px}
.toast .ul{background:none;border:0;color:#fff;text-decoration:underline;font-weight:600;margin-left:12px;font-size:12.5px}
.db .drawer{width:400px;padding:24px}
.dh{display:flex;gap:14px;align-items:flex-start;padding-right:24px}.av2.big{width:44px;height:44px;font-size:16px}
.dh b{font-size:17px}.dh small{display:block;color:#71717a;font-size:12.5px;margin:2px 0 8px}
.chips2{display:flex;gap:6px;flex-wrap:wrap}.db .pill.g0{background:#f1f0ee;color:#52525b}
.drawer hr{border:0;border-top:1px solid #ececec;margin:18px 0}
.dr{display:flex;gap:14px;margin-bottom:18px;color:#71717a}.dr small{display:block;font-size:12px;color:#8a8a93}
.db .drawer .dr b{display:block;font-size:14px;color:#18171d;margin:2px 0}
.msg{background:#f6f5f3;border-radius:10px;padding:14px}.msg small{color:#71717a;font-size:12px}.msg p{margin:6px 0 0;font-size:13.5px;line-height:1.5}
.dft{position:absolute;left:24px;right:24px;bottom:20px;display:flex;justify-content:flex-end;gap:10px}
.db .btn.rdo{border-color:#dc2626;color:#dc2626}
`;

const ICONS = {
  Home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  Bookings: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  Messages: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/>',
  Analytics: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  "Brands & Work": '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  "DM Automation": '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  "Scheduling Posts": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  "Wallet & Earnings": '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M3 7a2 2 0 0 1 2-2h13v2M16 13.5h2"/>',
  "Learn & Earn": '<path d="M4 5a2 2 0 0 1 2-2h6v17H6a2 2 0 0 0-2 2z"/><path d="M20 5a2 2 0 0 0-2-2h-6v17h6a2 2 0 0 1 2 2z"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  updown: '<path d="m7 9 5-5 5 5M7 15l5 5 5-5"/>',
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  video: '<rect x="2" y="6" width="14" height="12" rx="2"/><path d="m22 8-6 4 6 4z"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8M15 7h6v6"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  live: '<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4"/>',
  handshake: '<path d="m11 17 2 2a1.4 1.4 0 0 0 2-2M14 14l2.5 2.5a1.4 1.4 0 0 0 2-2L15 11M3 9l5-4 4 3 3-2 6 5-3 3"/>',
};
const Ic = ({ n, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[n] || "" }} />
);

function Sel({ v, on, opts }) {
  return (
    <select value={v} onChange={(e) => on(e.target.value)}>
      {opts.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}
const Overlay = ({ children, onClose, w }) => (
  <div className="ov" onClick={onClose}>
    <div className="modal" style={{ maxWidth: w || 380 }} onClick={(e) => e.stopPropagation()}>
      {children}
    </div>
  </div>
);

function CopyModal({ from, all, onApply, onClose }) {
  const [sel, setSel] = useState([]);
  const tog = (d) => setSel(sel.includes(d) ? sel.filter((x) => x !== d) : [...sel, d]);
  const same = (d) => JSON.stringify(all[d]) === JSON.stringify(all[from]);
  const sm = DAYS.filter((d) => d !== from && same(d)).map((d) => d.slice(0, 3));
  const list = sm.length > 1 ? sm.slice(0, -1).join(", ") + " and " + sm[sm.length - 1] : sm[0];
  return (
    <>
      <div className="pv-bg" onClick={onClose} />
      <div className="pv">
        <b>Copy {from}'s hours to</b>
        <small>{all[from].r.map((r) => r.join(" – ")).join(", ")}</small>
        {sm.length > 0 && <div className="same">{list} already {sm.length > 1 ? "have" : "has"} these hours — nothing to copy there.</div>}
        {DAYS.filter((d) => d !== from).map((d) => (
          <label key={d} style={same(d) ? { opacity: 0.5 } : null}>
            <input type="checkbox" disabled={same(d)} checked={same(d) || sel.includes(d)} onChange={() => tog(d)} />
            {d}
            {same(d) ? <em>Same hours</em> : !all[d].on && <em>Turns it on</em>}
          </label>
        ))}
        <p>Replaces the hours on the days you pick.</p>
        <div className="ft">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn dark" disabled={!sel.length} onClick={() => onApply(sel)}>
            Copy to {sel.length === 1 ? sel[0] : `${sel.length || ""} days`}
          </button>
        </div>
      </div>
    </>
  );
}
const BOOKED = [
  { name: "Ananya Rao", iso: "2026-10-21", label: "Wed, Oct 21 · 6:00 PM · Voice" },
  { name: "Meera Iyer", iso: "2026-10-22", label: "Thu, Oct 22 · 2:00 PM · Video" },
];
const TODAY = "2026-10-12";
const fmt = (iso) => new Date(iso + "T00:00:00").toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" });
const cap = (t) => t[0] + t.slice(1).toLowerCase();

function UnavailModal({ existing, onAdd, onClose }) {
  const [off, setOff] = useState(0);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const base = new Date(2026, 9 + off, 1);
  const y = base.getFullYear(), m = base.getMonth();
  const lead = (base.getDay() + 6) % 7;
  const total = new Date(y, m + 1, 0).getDate();
  const iso = (d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const blocked = (i) => i < TODAY || existing.some((u) => i >= u.from && i <= u.to);
  const pick = (i) => {
    if (!from || to || i < from) { setFrom(i); setTo(""); }
    else setTo(i);
  };
  const end = to || from;
  const n = from ? Math.round((new Date(end) - new Date(from)) / 864e5) + 1 : 0;
  const hits = from ? BOOKED.filter((c) => c.iso >= from && c.iso <= end) : [];
  return (
    <Overlay onClose={onClose} w={440}>
      <h3>Add unavailable days</h3>
      <p className="mut" style={{ margin: "0 0 12px" }}>Pick the days you're not available. No one can book you on these days.</p>
      <div className="cal">
        <div className="hd">
          <button className="lnk" disabled={off <= 0} onClick={() => setOff(off - 1)}>‹</button>
          {base.toLocaleDateString("en", { month: "long", year: "numeric" })}
          <button className="lnk" onClick={() => setOff(off + 1)}>›</button>
        </div>
        <div className="g">
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((w) => <span className="wd" key={w}>{w}</span>)}
          {Array.from({ length: lead }).map((_, i) => <span key={"e" + i} />)}
          {Array.from({ length: total }, (_, i) => i + 1).map((d) => {
            const k = iso(d);
            const ends = k === from || k === end;
            const mid = from && k > from && k < end;
            return (
              <button key={d} disabled={blocked(k)} className={"d" + (ends && from ? " end" : mid ? " in" : "")} onClick={() => pick(k)}>{d}</button>
            );
          })}
        </div>
        {existing.length > 0 && (
          <small>{existing.map((u) => `${cap(monOf(u.from))} ${rangeLabel(u.from, u.to)} (${u.why})`).join(", ")} is already unavailable</small>
        )}
      </div>
      {from && <div className="sum">{from === end ? fmt(from) : `${fmt(from)} – ${fmt(end)}`} · {n} {n === 1 ? "day" : "days"} unavailable</div>}
      <label style={{ display: "block", margin: "12px 0 6px", fontSize: 12.5, fontWeight: 600 }}>Note for yourself (optional)</label>
      <input type="text" placeholder="e.g. Goa shoot" value={note} onChange={(e) => setNote(e.target.value)} />
      {hits.length > 0 && (
        <div className="warn">
          <b>⚠ {hits.length} booked {hits.length === 1 ? "call falls" : "calls fall"} on these days</b>
          {hits.map((c) => <div key={c.name}><strong>{c.name}</strong> · {c.label}</div>)}
          <p>These calls stay booked. If you can't make one, cancel it from Upcoming — they'll get your booking link to pick another time.</p>
        </div>
      )}
      <div className="row2">
        <button className="btn" onClick={onClose}>Cancel</button>
        <button className="btn dark" disabled={!from} onClick={() => onAdd({ id: Date.now(), from, to: end, why: note.trim() || "Unavailable" })}>Add unavailable days</button>
      </div>
    </Overlay>
  );
}

export default function Dashboard({
  user = { first: "Aanya", username: "aanya", name: "Karina Dang", email: "karinadang.design@gmail.com" },
}) {
  const [page, setPage] = useState("bookings");
  const [tab, setTab] = useState("availability");
  const [setup, setSetup] = useState(false); // false = first-time landing
  const [data, setData] = useState(INIT);
  const [saved, setSaved] = useState(JSON.stringify(INIT));
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [reqs, setReqs] = useState(REQS);
  const [ups, setUps] = useState(UPCOMING);
  const [panel, setPanel] = useState(null);
  const [reason, setReason] = useState("I'm not available then");
  const [msg, setMsg] = useState("");
  const [refund, setRefund] = useState(true);
  const [menu, setMenu] = useState(false);
  const [refunded, setRefunded] = useState(0);
  const [call, setCall] = useState("waiting"); // waiting | window | live
  const [notif, setNotif] = useState(null); // soon | live
  const [add, setAdd] = useState(null);
  const [undo, setUndo] = useState(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => { setToast(""); setUndo(null); }, 3200);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const a = setTimeout(() => { setCall("window"); setNotif("soon"); }, TIMING.soon);
    const b = setTimeout(() => { setCall("live"); setNotif("live"); }, TIMING.live);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  const dirty = JSON.stringify(data) !== saved;
  const rangesBad = Object.values(data.hours).some(
    (d) => d.on && d.r.some(([a, b]) => mins(b) <= mins(a)),
  );
  const upd = (fn) => setData((d) => fn(JSON.parse(JSON.stringify(d))));

  const leave = (target) => {
    setModal(null);
    if (target.tab) setTab(target.tab);
    else setPage(target.page);
  };
  const guard = (target) => {
    if (
      page === "availability" &&
      dirty &&
      (target.tab ? target.tab !== tab : target.page !== "availability")
    )
      setModal({ type: "unsaved", target });
    else leave(target);
  };
  const save = (after) => {
    if (rangesBad || saving) return;
    setSaving(true);
    setTimeout(() => {
      setSaved(JSON.stringify(data));
      setSaving(false);
      setSetup(true);
      setToast("Availability saved · Your booked calls stay as they are");
      if (after) leave(after);
    }, 1100);
    setModal(null);
  };
  const discard = (after) => {
    setData(JSON.parse(saved));
    leave(after);
  };

  const decline = () => {
    const r = modal.req;
    setReqs(reqs.filter((x) => x.id !== r.id));
    setPanel(null);
    setModal(null);
    setUndo(r);
    setRefunded((n) => n + r.price);
    setToast(
      `Request declined · ${r.name.split(" ")[0]} is refunded ₹${r.price.toLocaleString()}`,
    );
    setMsg("");
  };
  const accept = (r) => {
    setReqs(reqs.filter((x) => x.id !== r.id));
    setPanel(null);
    setUps([
      ...ups,
      {
        id: r.id,
        name: r.name,
        d: "4",
        m: "THU",
        when: r.when.split("· ")[1],
        kind: r.kind,
        price: r.price,
      },
    ]);
    setToast(`Accepted ${r.name.split(" ")[0]}'s request.`);
  };

  const nextCall = ups[0];

  /* ---------------- pages ---------------- */
  let content;
  if (page === "home")
    content = (
      <>
        <h1>Good afternoon, {user.first}</h1>
        <p className="mut" style={{ marginBottom: 16 }}>
          Here's what's happening with your page today.
        </p>
        <div className="stats">
          {[1, 2, 3, 4].map((i) => (
            <div className="stat" key={i}>
              <div className="sk" style={{ width: "50%" }} />
              <div className="sk" />
            </div>
          ))}
        </div>
        <div className="two" style={{ maxWidth: "none" }}>
          {[1, 2].map((i) => (
            <div className="box" key={i}>
              {[1, 2, 3, 4, 5].map((j) => (
                <div
                  className="sk"
                  key={j}
                  style={{ width: `${95 - j * 8}%` }}
                />
              ))}
            </div>
          ))}
        </div>
      </>
    );
  else if (page === "x")
    content = (
      <>
        <h1>Coming soon</h1>
        <p className="mut">
          This section isn't part of the assignment screens.
        </p>
      </>
    );
  else if (page === "bookings" && !setup)
    content = (
      <>
        <h1 className="bk-h1">Bookings</h1>
        <p className="bk-sub">Get booked for 1:1 calls by fans and brands.</p>
        <section className="bk-hero">
          <div className="bk-copy">
            <span className="bk-eye">Bookings · 1:1 calls</span>
            <h2>
              Get paid for your time,
              <br />
              and let brands come to you
            </h2>
            <p>
              Fans book paid video or voice calls with you. Brands book calls to talk collabs. You set the hours and prices — and approve every request.
            </p>
            <button className="bk-cta" onClick={() => guard({ page: "availability" })}>
              Set up bookings <Ic n="arrow" size={14} />
            </button>
            <small>Takes about 3 minutes. Nothing goes live until you share your link.</small>
          </div>
          <div className="bk-vis" aria-hidden="true">
            <i className="r r1" /><i className="r r2" /><i className="r r3" />
            <div className="bk-req">
              <div className="tp">
                <span className="av">P</span>
                <div><b>Priya Sharma</b><small>Video · 30 min · Thu 4:00 PM</small></div>
                <b>₹1,500</b>
              </div>
              <div className="btns"><span>Decline</span><span className="dk">Accept</span></div>
            </div>
            <div className="bk-tag"><Ic n="handshake" size={13} /> Nike wants a collab call</div>
          </div>
        </section>
        <section className="bk-start">
          <header>
            <span>Get started · 2 steps + 1 optional</span>
            <span className="bk-prog"><i /><i />0 of 2 done</span>
          </header>
          <div className="bk-steps">
            <div>
              <span className="bk-n">1</span>
              <h3>Set your hours &amp; prices</h3>
              <p>Pick when people can book you and what each call costs — all on one page.</p>
              <button className="bk-dk" onClick={() => guard({ page: "availability" })}>
                <Ic n="Bookings" size={13} /> Set hours &amp; prices
              </button>
            </div>
            <div>
              <span className="bk-n">2</span>
              <h3>Let AI take brand calls <span className="bk-opt">Optional</span></h3>
              <p>Your AI agent talks in your voice, finds out budget and timeline, and sends you a summary.</p>
            </div>
          </div>
        </section>
      </>
    );
  else if (page === "bookings")
    content = (
      <>
        <div className="top">
          <div>
            <h1>Bookings</h1>
            <p className="mut" style={{ margin: "4px 0 0", fontSize: 14 }}>
              Manage 1:1 call requests from fans and brands, and your upcoming calls.
            </p>
          </div>
          <button className="btn mg" onClick={() => guard({ page: "availability" })}>
            <Ic n="Scheduling Posts" size={14} /> Manage availability &amp; Pricing
          </button>
        </div>
        <div className="stats">
          {[["live", "Total live streams"], ["video", "Total video calls"], ["phone", "Total audio calls"], ["Bookings", "Total bookings"]].map(([ic, s]) => (
            <div className="stat" key={s}>
              <span className="sv"><Ic n={ic} size={13} /> {s}<b>1,000</b></span>
              <span className="g"><Ic n="trend" size={14} /> +12 from last week</span>
            </div>
          ))}
        </div>
        <hr className="bk-hr" />
        <div className="layout">
          <div>
            <div className="pc">
              <button className="lnk" onClick={() => setToast("Past calls aren't part of this prototype.")}>Past calls ›</button>
            </div>
            <div className="sec">
              <span>Needs your response<em>{reqs.length}</em></span>
              <span className="mut">Unanswered requests expire after 48h, or 2h before the call</span>
            </div>
            {reqs.length === 0 && <div className="box mut">You're all caught up. New requests show up here.</div>}
            {reqs.map((r) => (
              <div className="req2" key={r.id}>
                <div className="h">
                  <div className="who">
                    <span className="av2">{r.name[0]}</span>
                    <div>
                      <b>{r.name}</b>
                      <span className="mut"><Ic n={r.kind.startsWith("Video") ? "video" : "phone"} size={13} /> {r.kind}</span>
                      <small>{r.who} · {r.hint}</small>
                    </div>
                  </div>
                  <div className="pr">
                    <b>₹{r.price.toLocaleString()}</b>
                    <span className="pill">Respond in {r.exp}</span>
                  </div>
                </div>
                <div className="wh"><Ic n="Bookings" size={14} /> {r.when}</div>
                {r.other && <div className="oth"><Ic n="Scheduling Posts" size={12} /> {r.other}</div>}
                <div className="h ft">
                  <button className="lnk" onClick={() => setPanel(r)}>View details ›</button>
                  <div className="acts" style={{ margin: 0 }}>
                    <button className="btn" onClick={() => setModal({ type: "decline", req: r })}>Decline</button>
                    <button className="btn dark" onClick={() => accept(r)}>Accept</button>
                  </div>
                </div>
              </div>
            ))}
            <div className="sec" style={{ marginTop: 26 }}>
              <span>Upcoming<em>{ups.length}</em></span>
            </div>
            {ups.length === 0 && <div className="box mut">No upcoming calls.</div>}
            <div className="upl">
                            {ups.map((u) => (
                <div className="up2" key={u.id}>
                  <div className={"date" + (u.m === "TODAY" ? " t" : "")}>{u.m}<b>{u.d}</b></div>
                  <span className="av2">{u.name[0]}</span>
                  <div className="tx">
                    <b>{u.name}</b>
                    <span><Ic n={u.kind.startsWith("Video") ? "video" : "phone"} size={13} /> {u.when} · {u.kind} · ₹{u.price.toLocaleString()}</span>
                  </div>
                  {u.id === nextCall?.id ? (
                    <>
                      {call === "waiting" ? (
                        <span className="clk"><Ic n="Scheduling Posts" size={13} /> Starts in 2h 15m</span>
                      ) : (
                        <span className={"pill " + (call === "live" ? "rd" : "gr")}>{call === "live" ? "● Live" : "Starts in 8 min"}</span>
                      )}
                      {call !== "waiting" && (
                        <button className={"mini " + (call === "live" ? "rdb" : "dk")} onClick={() => setToast("Joining call…")}>
                          <Ic n="video" size={13} /> {call === "live" ? "Join now" : "Join"}
                        </button>
                      )}
                    </>
                  ) : (
                    <button className="mini" onClick={() => setPanel(u)}>Details</button>
                  )}
                  <button className="dots" aria-label="More" onClick={() => setMenu(!menu)}><Ic n="dots" size={16} /></button>
                </div>
              ))}
            </div>
            {menu && (
              <div style={{ textAlign: "center", marginTop: 24 }}>
                <button className="btn red" onClick={() => { setMenu(false); setModal({ type: "cancelAll" }); }}>Cancel all upcoming calls</button>
              </div>
            )}
          </div>
          <div style={{ paddingTop: 34 }}>
            {nextCall && (
              <div className="next2">
                <div className="nh">
                  <span className="chip">{call === "live" ? "Live now" : "Next call"}</span>
                  <span>{call === "live" ? "Started 2 min ago" : call === "window" ? "in 8 min" : "in 2h 15m"}</span>
                </div>
                <div className="nm">
                  <span className="av2">{nextCall.name[0]}</span>
                  <div>
                    <b>{nextCall.name}</b>
                    <small>Today · {nextCall.when.split(" – ")[0]} {nextCall.when.slice(-2)} · {nextCall.kind}</small>
                  </div>
                </div>
                <button className={"btn" + (call === "live" ? " red" : "")} disabled={call === "waiting"} onClick={() => setToast("Joining call…")}>
                  {call === "waiting" ? "Opens at 3:50 PM" : call === "live" ? "Join now" : "Join call"}
                </button>
                <p>
                  {call === "waiting" ? "You can join 10 minutes before the call." : call === "live" ? `${nextCall.name.split(" ")[0]} is waiting for you.` : `Check your camera and mic in the lobby before ${nextCall.name.split(" ")[0]} joins.`}
                </p>
              </div>
            )}
            <div className="aiag">
              <Ic n="spark" size={15} />
              <span>Your AI agent spoke with 2 brands — Zomato and Lenskart</span>
              <button className="lnk">View all ›</button>
            </div>
            {refunded > 0 && <p className="mut" style={{ marginTop: 10 }}>₹{refunded.toLocaleString()} refunded this session</p>}
          </div>
        </div>
      </>
    );
  else if (page === "availability")
    content = (
      <>
        <button className="av-back" onClick={() => guard({ page: "bookings" })}>
          <Ic n="back" size={13} /> Bookings
        </button>
        <div className="top av-top">
          <div>
            <h1>Availability &amp; pricing</h1>
            <p className="mut">Set when people can book you, and what your calls cost.</p>
          </div>
          <div className="av-actions">
            <span className="av-tz"><Ic n="globe" size={14} /> Asia/Kolkata (IST) <Ic n="down" size={13} /></span>
            <button
              className={"av-save" + (saving ? " busy" : "")}
              disabled={(!dirty && setup) || saving || rangesBad}
              onClick={() => save()}
            >
              {saving ? "Saving…" : "Save availability"}
            </button>
          </div>
        </div>
        <div className="av-tabs">
          <button className={tab === "availability" ? "on" : ""} onClick={() => guard({ tab: "availability" })}>Availability</button>
          <button className={tab === "pricing" ? "on" : ""} onClick={() => guard({ tab: "pricing" })}>Pricing</button>
        </div>
        {tab === "pricing" ? (
          <div className="av-card" style={{ maxWidth: 460 }}>
            <h3>Call prices</h3>
            {[
              ["video", "Video call (30 min)"],
              ["audio", "Voice call (15 min)"],
            ].map(([k, l]) => (
              <div className="av-rule" key={k}>
                <span>{l}</span>
                <span>
                  ₹{" "}
                  <input
                    type="number"
                    min="0"
                    style={{ width: 90 }}
                    value={data.prices[k]}
                    onChange={(e) =>
                      upd((d) => {
                        d.prices[k] = +e.target.value;
                        return d;
                      })
                    }
                  />
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="layout">
            <div className="av-card">
              <h3>Weekly hours</h3>
              <p className="av-d">Set when you're free. Fans and brands book from these hours — you approve every request. Brand calls follow your AI agent's hours while it's on.</p>
              {DAYS.map((d) => {
                const h = data.hours[d];
                return (
                  <div className="av-row" key={d}>
                    <input
                      type="checkbox"
                      checked={h.on}
                      aria-label={d}
                      onChange={(e) =>
                        upd((x) => {
                          x.hours[d].on = e.target.checked;
                          if (e.target.checked && !x.hours[d].r.length) x.hours[d].r = [["10:00 AM", "1:00 PM"]];
                          return x;
                        })
                      }
                    />
                    <b>{d}</b>
                    {h.on ? (
                      <div className="rngs">
                        {h.r.map(([a, b], i) => (
                          <span key={i} className={"av-rng" + (mins(b) <= mins(a) ? " bad" : "")}>
                            <Sel
                              v={a}
                              opts={TIMES}
                              on={(v) =>
                                upd((x) => {
                                  x.hours[d].r[i][0] = v;
                                  return x;
                                })
                              }
                            />
                            –
                            <Sel
                              v={b}
                              opts={TIMES}
                              on={(v) =>
                                upd((x) => {
                                  x.hours[d].r[i][1] = v;
                                  return x;
                                })
                              }
                            />
                            {h.r.length > 1 && (
                              <button
                                className="lnk"
                                aria-label="Remove"
                                onClick={() =>
                                  upd((x) => {
                                    x.hours[d].r.splice(i, 1);
                                    return x;
                                  })
                                }
                              >
                                ✕
                              </button>
                            )}
                          </span>
                        ))}
                        <button className="av-plus" aria-label="Add hours" onClick={() => setAdd({ d, a: "7:00 PM", b: "9:00 PM" })}>+</button>
                        {add?.d === d && (
                          <div className="addrow">
                            {["a", "b"].map((k, n) => (
                              <span key={k}>
                                {n === 1 && <span style={{ margin: "0 8px" }}>–</span>}
                                <select value={add[k]} onChange={(e) => setAdd({ ...add, [k]: e.target.value })}>
                                  {TIMES.map((t) => (
                                    <option key={t} value={t} disabled={used(h.r, t)}>{t}{used(h.r, t) ? " · in use" : ""}</option>
                                  ))}
                                </select>
                              </span>
                            ))}
                            <button className="ok" aria-label="Add" disabled={mins(add.b) <= mins(add.a)} onClick={() => { upd((x) => { x.hours[d].r.push([add.a, add.b]); return x; }); setAdd(null); }}>✓</button>
                            <button className="lnk" aria-label="Cancel" onClick={() => setAdd(null)}>✕</button>
                            <small className="mut" style={{ flexBasis: "100%" }}>Times already in your hours are greyed out.</small>
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="mut">Unavailable</span>
                    )}
                    <span style={{ position: "relative" }}>
                      <button className="av-copy" disabled={!h.on} onClick={() => setModal({ type: "copy", day: d })}>
                        Copy
                      </button>
                      {modal?.type === "copy" && modal.day === d && (
                        <CopyModal
                          from={d}
                          all={data.hours}
                          onClose={() => setModal(null)}
                          onApply={(sel) => {
                            upd((x) => {
                              sel.forEach((t) => {
                                x.hours[t] = JSON.parse(JSON.stringify(x.hours[d]));
                              });
                              return x;
                            });
                            setModal(null);
                          }}
                        />
                      )}
                    </span>
                  </div>
                );
              })}
              {rangesBad && <p className="err">⚠ An end time must be after its start time.</p>}
              <div className="av-note">
                <Ic n="shield" size={15} />
                <span>Changes to your hours only apply to new bookings — calls already booked won't change. Every request needs your approval, and unanswered requests expire after 48h or 2h before the call.</span>
              </div>
            </div>
            <div className="av-side">
              <div className="av-card">
                <h3>Unavailable days</h3>
                <p className="av-d" style={{ margin: 0 }}>No one can book you on these days. If your AI agent is on, it still takes brand calls.</p>
                {data.unavail.map((u) => (
                  <div className="av-chip" key={u.id}>
                    <div className="av-date">{monOf(u.from)}<b>{rangeLabel(u.from, u.to)}</b></div>
                    <div className="tx"><b>{u.why}</b><span>Unavailable all day</span></div>
                    <button
                      className="lnk"
                      aria-label="Remove"
                      onClick={() =>
                        upd((x) => {
                          x.unavail = x.unavail.filter((y) => y.id !== u.id);
                          return x;
                        })
                      }
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button className="av-full" style={{ marginTop: data.unavail.length ? 0 : 14 }} onClick={() => setModal({ type: "unavail" })}>
                  Add unavailable days
                </button>
              </div>
              <div className="av-card">
                <h3>Booking rules</h3>
                <p className="av-d" style={{ margin: "0 0 8px" }}>Recommended settings — most creators keep these.</p>
                {[
                  ["gap", "Break between calls", ["0 min", "5 min", "15 min", "30 min"]],
                  ["notice", "Notice before a booking", ["1 hour", "12 hours", "24 hours", "48 hours"]],
                  ["ahead", "Book up to", ["7 days ahead", "30 days ahead", "60 days ahead"]],
                ].map(([k, l, o]) => (
                  <div className="av-rule" key={k}>
                    <span>{l}</span>
                    <Sel
                      v={data.rules[k]}
                      opts={o}
                      on={(v) =>
                        upd((x) => {
                          x.rules[k] = v;
                          return x;
                        })
                      }
                    />
                  </div>
                ))}
                <button
                  className="lnk"
                  style={{ fontWeight: 600, color: "#353241", marginTop: 6 }}
                  onClick={() =>
                    upd((x) => {
                      x.rules = { gap: "15 min", notice: "24 hours", ahead: "30 days ahead" };
                      return x;
                    })
                  }
                >
                  Reset to recommended
                </button>
              </div>
              <div className="av-card">
                <h3>Barter collaborations</h3>
                <p className="av-d" style={{ margin: 0 }}>Whether brands can offer you a product-exchange deal instead of a paid one — based on your Instagram follower count.</p>
                <div className="av-bullet"><i />Available to you — under 10,000 Instagram followers</div>
                <p className="av-d" style={{ margin: 0 }}>AI never takes a barter call, even if your AI agent is on. You'll handle those yourself.</p>
              </div>
            </div>
          </div>
        )}
      </>
    );

  return (
    <div className="db">
      <style>{CSS}</style>
      <style>{DB_CSS}</style>
      <aside className="side">
        <div className="brand"><span className="lg" />Creators.app</div>
        <div className="lab">Your website</div>
        <div className="site">
          <span className="av">AK</span>
          <span className="tx">creators.app/{user.username}</span>
          <Ic n="chev" size={14} />
        </div>
        {NAV.map(([title, items]) => (
          <div key={title}>
            <h6>{title.toUpperCase()}</h6>
            {items.map(([label, p]) => (
              <button
                key={label}
                className={
                  "i" +
                  (page === p || (p === "x" && page === "x" && false)
                    ? " on"
                    : "")
                }
                onClick={() => guard({ page: p })}
              >
                <Ic n={label} />
                {label}
                {label === "Brands & Work" && <span className="bd">3</span>}
              </button>
            ))}
          </div>
        ))}
        <div className="me">
          <i>{(user.name || user.first).split(" ").map((w) => w[0]).join("").slice(0, 2)}</i>
          <span className="nm">
            {user.name || user.first}
            <span>{user.email || `creators.app/${user.username}`}</span>
          </span>
          <Ic n="updown" size={14} />
        </div>
      </aside>
      {page === "availability" && (
        <div className="bpage">
          <span><small>Your booking page</small><b>creator.link/{user.username}</b></span>
          <button
            className="cp"
            onClick={() => {
              try { navigator.clipboard?.writeText(`creator.link/${user.username}`); } catch (e) { /* ignore */ }
              setToast("Booking page link copied.");
            }}
          >
            Copy
          </button>
          <button className="op" onClick={() => setToast("Opening your booking page…")}>
            <Ic n="arrow" size={12} /> Open
          </button>
        </div>
      )}
      <main className={"main" + (page === "bookings" && !setup ? " bk0" : "")}>{content}</main>

      {/* modals */}
      {modal?.type === "unsaved" && (
        <Overlay onClose={() => setModal(null)}>
          <h3>Save changes to availability?</h3>
          <p className="mut">
            {modal.target.tab
              ? "You changed your weekly hours. Save them before you switch to Pricing, or they'll be lost."
              : "You changed your weekly hours. If you leave now, these changes won't be saved."}
          </p>
          <div className="row2">
            <button className="btn" onClick={() => discard(modal.target)}>Discard</button>
            <button className="btn dark" onClick={() => save(modal.target)}>
              {modal.target.tab ? "Save availability" : "Save and leave"}
            </button>
          </div>
          <button className="lnk" style={{ display: "block", margin: "12px auto 0" }} onClick={() => setModal(null)}>
            {modal.target.tab ? "Stay on Availability" : "Keep editing"}
          </button>
        </Overlay>
      )}
      {modal?.type === "unavail" && (
        <UnavailModal
          existing={data.unavail}
          onClose={() => setModal(null)}
          onAdd={(u) => {
            upd((x) => {
              x.unavail.push(u);
              return x;
            });
            setModal(null);
          }}
        />
      )}
      {modal?.type === "decline" && (
        <Overlay onClose={() => setModal(null)} w={460}>
          <button className="x" aria-label="Close" onClick={() => setModal(null)}>✕</button>
          <h3>Decline {modal.req.name.split(" ")[0]}'s request?</h3>
          <p className="mut" style={{ margin: "2px 0 16px", fontSize: 12.5 }}>
            {modal.req.when.split(" – ")[0]} {modal.req.when.slice(-2)} · {modal.req.kind} · ₹{modal.req.price.toLocaleString()}
          </p>
          <b style={{ fontSize: 12.5 }}>Reason</b>
          <div className="chips">
            {["I'm not available then", "Not something I offer", "Fully booked this week", "Other"].map((r) => (
              <button key={r} className={reason === r ? "on" : ""} onClick={() => setReason(r)}>{r}</button>
            ))}
          </div>
          <b style={{ fontSize: 12.5 }}>Message for {modal.req.name.split(" ")[0]} <span className="mut" style={{ fontWeight: 400 }}>(optional)</span></b>
          <p className="mut" style={{ margin: "2px 0 6px", fontSize: 11.5 }}>{modal.req.name.split(" ")[0]} will see this. A short note on why helps.</p>
          <textarea rows={3} maxLength={300} style={{ width: "100%" }} placeholder={`e.g. “So sorry ${modal.req.name.split(" ")[0]}, I'm travelling that day — would love to chat another time!”`} value={msg} onChange={(e) => setMsg(e.target.value)} />
          <div className="mut" style={{ textAlign: "right", fontSize: 11 }}>{msg.length} / 300</div>
          <label style={{ display: "flex", gap: 10, margin: "8px 0 0", alignItems: "flex-start" }}>
            <input type="checkbox" checked={refund} onChange={(e) => setRefund(e.target.checked)} style={{ marginTop: 3 }} />
            <span>
              <b style={{ fontSize: 13 }}>Send my booking link so {modal.req.name.split(" ")[0]} can pick another time</b>
              <span className="mut" style={{ display: "block", fontSize: 11.5 }}>They'll see your open times for the next 30 days.</span>
            </span>
          </label>
          <div className="note">{modal.req.name.split(" ")[0]} gets ₹{modal.req.price.toLocaleString()} back automatically. The slot opens up for others.</div>
          <div className="row2" style={{ justifyContent: "flex-end" }}>
            <button className="btn" style={{ flex: "none" }} onClick={() => setModal(null)}>Cancel</button>
            <button className="btn red" style={{ flex: "none" }} onClick={decline}>Decline request</button>
          </div>
        </Overlay>
      )}
      {modal?.type === "cancelAll" && (
        <Overlay onClose={() => setModal(null)}>
          <h3>Cancel all upcoming calls?</h3>
          <p className="mut">
            {ups.length} calls will be cancelled and every fan is refunded in
            full. This can't be undone.
          </p>
          <button
            className="btn red"
            onClick={() => {
              setRefunded((n) => n + ups.reduce((s, u) => s + u.price, 0));
              setUps([]);
              setModal(null);
              setToast("All upcoming calls cancelled and refunded.");
            }}
          >
            Cancel all upcoming calls
          </button>
          <button className="btn" onClick={() => setModal(null)}>
            Keep calls
          </button>
        </Overlay>
      )}
      {panel && (
        <aside className="drawer">
          <button className="x" aria-label="Close" onClick={() => setPanel(null)}>✕</button>
          <div className="dh">
            <span className="av2 big">{panel.name[0]}</span>
            <div>
              <b>{panel.name}</b>
              <small>{panel.who ? `${panel.who}${panel.since ? ` · Fan since ${panel.since}` : ""}` : "Upcoming call"}</small>
              {panel.exp && (
                <div className="chips2">
                  <span className="pill g0">{panel.hint}</span>
                  <span className="pill">Respond in {panel.exp}</span>
                </div>
              )}
            </div>
          </div>
          <hr />
          <div className="dr">
            <Ic n={panel.kind.startsWith("Video") ? "video" : "phone"} size={15} />
            <div><small>Call</small><b>{panel.kind.replace(/^(Video|Voice)/, "$1 call")}</b></div>
          </div>
          <div className="dr">
            <Ic n="Bookings" size={15} />
            <div><small>When</small><b>{panel.when} IST</b>{panel.other && <small>{panel.other}</small>}</div>
          </div>
          <div className="dr">
            <Ic n="Wallet & Earnings" size={15} />
            <div>
              <small>Payment</small><b>₹{panel.price.toLocaleString()} paid</b>
              <small>Held safely until you accept. Refunded to {panel.name.split(" ")[0]} automatically if you decline.</small>
            </div>
          </div>
          {panel.note && (
            <div className="msg"><small>Message from {panel.name.split(" ")[0]}</small><p>“{panel.note}”</p></div>
          )}
          {panel.exp && (
            <div className="dft">
              <button className="btn rdo" onClick={() => setModal({ type: "decline", req: panel })}>Decline</button>
              <button className="btn dark" onClick={() => accept(panel)}>Accept</button>
            </div>
          )}
        </aside>
      )}
      {/* notifications (show on any page) */}
      {notif && (
        <div className="notif">
          <button className="x" aria-label="Dismiss" onClick={() => setNotif(null)}>✕</button>
          <small className={notif === "live" ? "lv" : ""}>{notif === "live" ? "● LIVE NOW" : "STARTS IN 10 MIN"}</small>
          <div className="nrow">
            <span className="av2">{(nextCall?.name || "Kabir")[0]}</span>
            <div>
              <b>
                {notif === "live"
                  ? `${nextCall?.name.split(" ")[0] || "Kabir"} is waiting — your call has started`
                  : `Your call with ${nextCall?.name.split(" ")[0] || "Kabir"} is coming up`}
              </b>
              <span className="mut">{nextCall?.name || "Kabir Singh"} · {nextCall?.kind || "Video · 30 min"}</span>
            </div>
          </div>
          <div className="acts" style={{ marginTop: 0 }}>
            {notif === "live" ? (
              <>
                <button className="btn" onClick={() => setNotif(null)}>Dismiss</button>
                <button className="btn red" onClick={() => { setNotif(null); setToast("Joining call…"); }}>
                  <Ic n="video" size={13} /> Join now
                </button>
              </>
            ) : (
              <>
                <button className="btn" onClick={() => { setNotif(null); setToast("We'll remind you in 5 min."); }}>Remind me in 5 min</button>
                <button className="btn dark" onClick={() => { setNotif(null); setToast("Opening lobby…"); }}>
                  <Ic n="video" size={13} /> Open lobby
                </button>
              </>
            )}
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          ✓ {toast}
          {undo && (
            <button className="ul" onClick={() => { setReqs((rs) => [...rs, undo].sort((a, b) => a.id - b.id)); setRefunded((n) => n - undo.price); setUndo(null); setToast(""); }}>Undo</button>
          )}
        </div>
      )}
    </div>
  );
}
