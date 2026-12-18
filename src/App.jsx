import { useState, useRef } from "react";
import Dashboard from "./Dashboard";

/* Creators.app onboarding flow (from Figma "Assignment")
   Demo data:  existing account  -> aanya@example.com  (password: Secret@123)
               OTP code          -> 482916
               taken username    -> aanya
   Any other email = new account.  Upload > 5MB or non-PNG/JPG = error. */

const EXISTING_EMAIL = "aanya@example.com";
const GOOD_PASSWORD = "Secret@123";
const GOOD_OTP = "482916";
const TAKEN_USERNAME = "aanya";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STRONG_RE = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

const COLORS = [
  ["Purple", "#5b2ff5"],
  ["Charcoal", "#18181b"],
  ["Orange", "#f25c05"],
  ["Red", "#e5322d"],
];
const FONTS = [
  ["Geist", "'Geist', 'Inter', system-ui, sans-serif"],
  ["Figtree", "'Figtree', system-ui, sans-serif"],
  ["DM Sans", "'DM Sans', system-ui, sans-serif"],
  ["Urbanist", "'Urbanist', system-ui, sans-serif"],
];

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Figtree:wght@400;600&family=DM+Sans:wght@400;600&family=Unbounded:wght@400;600&display=swap');
.ca{color-scheme:light;font-family:Inter,system-ui,sans-serif;color:#18181b;min-height:100vh;background:#fafafa;position:relative}
.ca *{box-sizing:border-box}
.ca button{font-family:inherit;cursor:pointer}
.nav{display:flex;align-items:center;justify-content:space-between;padding:14px 32px;border-bottom:1px solid #eee;background:#f5f5f5}
.logo{width:110px;height:24px;background:#bfbfbf;}
.links{display:flex;gap:32px;font-size:14px;color:#737373; background:#ffffff;font-weight:400;}
.navr{display:flex;align-items:center;gap:16px;font-size:14px;color:#000100;font-weight:400;}
.hero{text-align:center;padding:56px 24px}
.hero small{font-size:12px;color:#8c8c8c;letter-spacing:.08em;font-weight:400;}
.hero h1{font-size:48px;max-width:760px;margin:12px auto;line-height:1.2; color:#333333; font-weight:700}
.hero p{font-size:14px;color:#737373;max-width:560px;margin:0 auto 16px}
.ph{margin:28px auto 0;max-width:1000px;height:460px;background:#d9d9d9;display:grid;place-items:center;font-size:14px;color:#8c8c8c;letter-spacing:.1em;font-weight:400;}
.btn{border:1px solid #b3b3b3;background:#b3b3b3;border-radius:6px;padding:8px 14px;font-size:12px;font-weight:400;color:#4d4d4d}
.btn.dark{background:#4d4d4d;border-color:#4d4d4d;color:#ffffff;}
.btn.hl{background:#1E1E1E;border:2px solid  #1E1E1E;color:#ffffff;font-size:14px;padding:4px 8px;border-radius:2px;font-weight:400;}
.blur{filter:blur(3px);opacity:.55;pointer-events:none;user-select:none}
.overlay{position:fixed;inset:0;display:grid;place-items:center;padding:16px;background:rgba(255,255,255,.35);z-index:10;}
.card{width:100%;max-width:558px;background:#fff;border:1px solid #ececec;border-radius:14px;padding:35px;box-shadow:0 12px 40px rgba(0,0,0,.12);font-size:14px}
.card.wide{max-width:440px}
.card h2{font-size:18px;margin:0 0 8px;text-align:center;color:#353241;font-weight:600;}
.sub{font-size:14px;color:#5f5f69;text-align:center;}
.left{text-align:left}
.avatar0{width:72px;height:72px;border-radius:36px;background:#ececec;margin:0 auto 12px}
.row{display:flex;justify-content:space-between;align-items:center;margin:0 0 6px}
.lbl{font-size:13px;font-weight:500; color:#5f5f69;}
.lnk{background:none;border:0;color:#5f5f69;font-size:14px;padding:0;text-decoration:none}
.lnk.u{text-decoration:underline}
.lnk.b{font-weight:400;color:#18171d}
.inp{color:#18181b;caret-color:#6c6c77;width:100%;border:1px solid #e2e0e6;border-radius:6px;padding:14px 12px;font-size:14px;background:#ffffff;outline:none;font-family:inherit}
.inp:focus{border-color:#18181b}
.inp.bad{border-color:#dc2626}
.wrap{position:relative}
.eye{z-index:1;position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:0;font-size:12px;color:#71717a}
.err{display:flex;gap:6px;align-items:center;color:#dc2626;font-size:10.5px;margin:6px 0 0}
.hint{font-size:12px;color:#6c6c77;margin:25px 0 14px;font-weight:400;}
.cta{width:100%;margin-top:14px;padding:12px;border-radius:6px;border:0;font-size:14px;font-weight:600;background:#18171d;color:#ffffff}
.save-btn{width:50%;padding:12px;border-radius:6px;border:0;font-size:14px;font-weight:600;background:#18171d;color:#ffffff}
.cta:disabled{background:#e5e5e8;color:#a6a6ad;cursor:not-allowed;}
.cta.acc{background:var(--acc,#5b2ff5)}
.div{height:1px;background:#eee;margin:32px 0}
.soc{width:100%;margin-top:8px;display:flex;align-items:center;justify-content:center;gap:10px;padding:12px;border:1px solid #e4e4e7;background:#e2e0e6;border-radius:6px;font-size:14px;font-weight:400;color:$353241;}
.chip{display:flex;justify-content:space-between;background:#f0f1ec;border-radius:6px;padding:12px 12px;font-size:14px;margin:12px 0 16px;color:#353241;}
.back{background:none;border:0;font-size:14px;padding:0;color:#52525b}
.otp{display:flex;gap:28px;margin:20px 0}
.otp input{color:#18181b;background:#fff;width:100%;aspect-ratio:1;text-align:center;font-size:15px;border:1px solid #e4e4e7;border-radius:6px;padding:0;min-width:0;outline:none}
.otp input.bad{border-color:#dc2626;color:#dc2626}.ca textarea,.ca select{color:#18181b;background:#fff}
.names{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
.av{position:relative;width:90px;height:90px;margin:0 auto 6px;border-radius:50%;background:#ececec;display:grid;place-items:center;border:2px solid transparent;overflow:visible;cursor:pointer}
.av.bad{border-color:#dc2626}
.av .pic{width:100%;height:100%;border-radius:50%;overflow:hidden}
.av .pic img{width:100%;height:100%;object-fit:cover}
.av .plus{position:absolute;right:-2px;bottom:-2px;width:18px;height:18px;border-radius:50%;background:#18181b;color:#fff;font-size:12px;display:grid;place-items:center}
.sug{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;font-size:10px;align-items:center}
.sug button{border:1px solid #e4e4e7;background:#fff;border-radius:99px;padding:2px 8px;font-size:10px}
.crop{position:relative;height:376px;border-radius:6px;background:#27272a;overflow:hidden;display:grid;place-items:center}
.crop img{width:100%;height:100%;object-fit:cover}
.crop .ring{position:absolute;inset:0;margin:auto;width:270px;height:270px;border-radius:50%;box-shadow:0 0 0 999px rgba(0,0,0,.4);border:1.5px solid #fff}
.crop.fail{background:#f4f4f2;color:#71717a;font-size:11px;flex-direction:column;gap:6px}
.sl{display:flex;gap:8px;align-items:center;margin:12px 0;font-size:10px}
.sl input{flex:1}
.acts{display:flex;justify-content:space-between;align-items:center;margin-top:8px}
.acts .btn{padding:9px 16px}
.site{padding:28px 20px;text-align:center;font-family:var(--font)}
.site h1{font-size:30px;margin:0;color:#353241;font-weight:700}
.site .s{font-size:11px;color:#5f5f69;margin:4px 0 18px;font-weight:400}
.grid{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:16px;margin:0 auto;text-align:left}
@media(max-width:760px){.grid{grid-template-columns:1fr}.links{display:none}}
.panel{background:#fff;border:1px solid #ececec;border-radius:10px;padding:16px;font-size:16px;!important}
.browser{background:#fff;border:1px solid #e4e4e7;border-radius:10px;overflow:hidden}
.bar{display:flex;gap:6px;align-items:center;padding:8px 12px;border-bottom:1px solid #eee;font-size:9px;color:#a1a1aa}
.bar i{width:7px;height:7px;border-radius:50%;background:#e4e4e7}
.pv{display:grid;grid-template-columns:150px 1fr;gap:14px;padding:14px;font-size:10px}
@media(max-width:560px){.pv{grid-template-columns:1fr}}
.cover{height:130px;border-radius:8px;background:linear-gradient(160deg,var(--acc),#f5a97a)}
.pa{width:36px;height:36px;border-radius:50%;background:#ddd;margin:-18px auto 4px;border:2px solid #fff;overflow:hidden}
.pa img{width:100%;height:100%;object-fit:cover}
.post{background:#e4e4e7;height:90px;border-radius:6px;margin-bottom:8px}
.sub-btn{background:var(--acc);color:#fff;border:0;border-radius:5px;padding:5px 10px;font-size:10px;font-weight:600}
.sw{display:flex;gap:14px;margin:8px 0 14px}
.sw button{background:none;border:0;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;color:#52525b}
.sw span{width:22px;height:22px;border-radius:50%;display:block;}
.sw .on span{outline:2px solid #17171C;outline-offset:5px}
.fo{width:100%;text-align:left;padding:9px 10px;border:1px solid #e4e4e7;background:#f4f4f2;border-radius:6px;margin-bottom:6px;font-size:11px}
.fo.on{border-color:#18181b;background:#ececec}
.foot{display:flex;gap:10px;max-width:980px;margin:16px auto 0}
.foot .cta{width:auto;margin:0;padding:10px 16px}
`;

/* Styles for the "Here's your website" page only. Every rule is scoped under .site; no other page's CSS is touched. */
const SITE_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;600&family=Urbanist:wght@400;600&display=swap');
.site .xb{background:#fff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden}
.site .xbar{display:flex;align-items:center;gap:6px;padding:10px 12px;background:#f0eeea;border-bottom:1px solid #e4e4e7}
.site .xbar i{width:8px;height:8px;border-radius:50%;background:#d1d1d1}
.site .xurl{margin-left:8px;background:#ffffff;border-radius:10px;padding:6px 12px;font-size:14px;color:#6C6C77}
.site .xnav{display:flex;align-items:center;gap:14px;padding:7px 16px;border-bottom:1px solid #eee;font-size:14px;color:#5F5F69}
.site .xnav .l{display:flex;gap:14px;flex:1}
.site .xnav .on{border-bottom:1.5px solid #353241;padding-bottom:2px;color:#353241;font-weight:600;}
.site .xnav .join{background:var(--acc);color:#fff;border-radius:4px;padding:10px 13px;font-weight:600;font-size:14px}
.site .xnav .ic{width:10px;height:10px;border:1px solid #a1a1aa;border-radius:2px}
.site .xpv{display:grid;grid-template-columns:170px minmax(0,1fr) 135px;gap:14px;padding:16px;font-size:8.5px;line-height:1.45;color:#3f3f46}
@media(max-width:620px){.site .xpv{grid-template-columns:1fr}}
.site .xcover{width:219px;height:219px;border-radius:8px;background:linear-gradient(180deg,#8a7aa8 0%,#e58a6a 42%,#f3b57c 62%,#2b2230 63%,#1a1520 100%)}
.site .xav{width:34px;height:34px;border-radius:50%;margin:-17px auto 4px;border:2px solid var(--acc);background:#ddd;overflow:hidden;position:relative}
.site .xav img{width:100%;height:100%;object-fit:cover}
.site .xname{text-align:center;font-weight:600;font-size:10px;color:#18181b}
.site .xbio{text-align:center;margin:4px 0 8px;color:#71717a}
.site .xbtns{display:flex;gap:6px}
.site .xbtns button{flex:1;border-radius:5px;padding:5px 4px;font-size:8.5px;font-weight:600}
.site .xprim{background:var(--acc);color:#fff;border:0}
.site .xsec{background:#fff;color:#27272a;border:1px solid #e4e4e7}
.site .xhl{margin-top:10px;background:#f4f4f2;border-radius:8px;padding:8px}
.site .xhl b{font-size:9px;color:#18181b}
.site .xhl div{display:flex;gap:5px;margin-top:6px}
.site .xhl span{flex:1;text-align:center;font-size:6.5px;color:#71717a}
.site .xhl i{display:block;width:100%;aspect-ratio:1;border-radius:50%;background:#e4e4e1;margin-bottom:2px}
.site .xtabs{display:flex;gap:4px;margin-bottom:8px}
.site .xtabs span{padding:3px 8px;border-radius:12px;border:1px solid #e4e4e7;font-size:8px}
.site .xtabs .on{background:#353241;color:#fff;border-color:#18181b}
.site .xmuted{color:#a1a1aa;font-size:7px;margin:5px 0 3px}
.site .xm{display:grid;gap:3px;height:120px;margin:4px 0 6px}
.site .xm1{grid-template-columns:2fr 1fr 1fr;grid-template-rows:1fr 1fr}
.site .xm2{grid-template-columns:3fr 2fr;grid-template-rows:1fr 1fr}
.site .xm div{background:#d9d7d3}
.site .xm .big{grid-row:1/3}
.site .xm .more{background:#4b4a48;color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px}
.site .xev{border-radius:10px;padding:10px;color:#fff;background:radial-gradient(circle at 85% 8%,rgba(255,255,255,.22) 0,rgba(255,255,255,0) 38%),linear-gradient(160deg,#1c1052,var(--acc));margin-bottom:10px}
.site .xev small{display:inline-block;font-size:6px;letter-spacing:.06em;background:rgba(255,255,255,.2);padding:2px 5px;border-radius:3px}
.site .xev b{display:block;font-size:11px;line-height:1.25;margin:22px 0 8px}
.site .xev button{background:#fff;color:#18181b;border:0;border-radius:4px;font-size:8px;padding:3px 8px;font-weight:600}
.site .xsubs{display:flex;justify-content:space-between;font-weight:600;color:#18181b;margin-bottom:5px}
.site .xsubs span+span{font-weight:400;color:#71717a}
.site .xplan{border:1px solid #e4e4e7;border-radius:8px;padding:8px;margin-bottom:6px;background:#fff}
.site .xplan b{font-size:9px;color:#18181b}
.site .xplan .p{display:block;font-weight:700;font-size:12px;color:#18181b;margin:2px 0}
.site .xplan .p small{font-weight:400;font-size:7px;color:#71717a}
.site .xplan button{width:100%;margin-top:6px;background:var(--acc);color:#fff;border:0;border-radius:5px;padding:5px;font-size:8.5px;font-weight:600}
.site .xt{font-size:13px;font-weight:600;color:#18181b}
.site .xsub{font-size:9px;color:#71717a;margin:4px 0 14px}
.site .xl{font-size:9px;color:#52525b}
.site .xskip{background:#fff;border:1px solid #e4e4e7;color:#27272a;border-radius:6px;padding:10px 16px;font-size:12px}
/* full desktop page (1440 frame): white page, wide centered content */
.ca.site{background:#fff}
@media(min-width:1100px){
.ca.site{padding:56px 64px 72px}
.site h1{font-size:30px}
.site .s{font-size:14px;margin:6px 0 32px}
.site .grid{grid-template-columns:minmax(0,2.2fr) minmax(0,1fr);gap:24px}
.site .foot{max-width:1312px;margin-top:28px}
.site .foot .cta{font-size:14px;padding:14px 22px}
.site .xskip{font-size:14px;padding:14px 22px}
.site .xbar{padding:12px 16px}
.site .xbar i{width:9px;height:9px}
.site .xurl{font-size:14px;padding:6px 16px}
.site .xnav{padding:10px 24px;font-size:14px;gap:20px}
.site .xnav .join{padding:10px 14px}
.site .xpv{grid-template-columns:230px minmax(0,1fr) 220px;gap:22px;padding:24px 40px 28px;font-size:11px}
.site .xcover{height:218px}
.site .xav{width:52px;height:52px;margin:-26px auto 6px}
.site .xname{font-size:14px}
.site .xbtns button{font-size:12px;padding:7px 4px}
.site .xhl b{font-size:14px}
.site .xhl span{font-size:10px}
.site .xtabs span{font-size:10px;padding:4px 10px}
.site .xmuted{font-size:10px}
.site .xm{height:184px}
.site .xm .more{font-size:13px}
.site .xev{padding:14px}
.site .xev small{font-size:10px}
.site .xev b{font-size:14px;margin:34px 0 10px}
.site .xev button{font-size:10px;padding:4px 10px}
.site .xsubs{font-size:11px}
.site .xplan{padding:10px}
.site .xplan b{font-size:11px}
.site .xplan .p{font-size:15px}
.site .xplan .p small{font-size:9px}
.site .xplan button{font-size:10px;padding:7px}
.site .panel{padding:24px}
.site .xt{font-size:24px; color:#353241;font-weight:700}
.site .xsub{font-size:14px;margin:6px 0 20px}
.site .xl{font-size:16px}
.site .sw{gap:25px;margin:10px 0 20px}
.site .sw button{font-size:14px;}
.site .sw span{width:48px;height:48px}
.site .fo{padding:13px 12px;font-size:15px}
}
.site .xdots{display:flex;gap:4px;justify-content:center;margin-top:12px}
.site .xdots i{width:4px;height:4px;border-radius:50%;background:rgba(255,255,255,.4)}
.site .xdots .on{width:14px;border-radius:3px;background:#fff}
/* desktop: browser and right column share one height; the preview scrolls inside its frame */
@media(min-width:1100px){
.site .xb{display:flex;flex-direction:column;height:760px}
.site .xscroll{flex:1;min-height:0;overflow-y:auto}
.site .grid>div:last-child{display:flex;flex-direction:column;gap:10px}
.site .grid>div:last-child>.panel:first-child{flex:1}
}
.site .xcover{overflow:hidden}
.site .xcover svg,.site .xav svg{display:block;width:100%;height:100%}
.site .xm div{display:flex;align-items:center;justify-content:center}
/* event card: gradient + big bubble, date line, dots under the card */
.site .xev{position:relative;overflow:hidden;background:linear-gradient(160deg,var(--acc) 0%,#2a1a78 70%,#1c1052 100%)}
.site .xev::before{content:"";position:absolute;top:-36px;right:-48px;width:150px;height:150px;border-radius:50%;background:rgba(15,6,60,.34)}
.site .xev>*{position:relative}
.site .xev small{background:rgba(255,255,255,.2)}
.site .xev small svg{color:#ff8a9b}
.site .xev b{margin:30px 0 4px}
.site .xevd{display:block;font-size:8px;opacity:.7;margin-bottom:10px}
.site .xdots{margin:6px 0 12px}
.site .xdots i{background:#d4d4d8}
.site .xdots .on{background:#27272a}
.site .xplan{background:#f2f0ec;border-color:#ebe8e3;border-radius:10px}
`;

const GoogleLogo = () => (
  <svg width="14" height="14" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);
const AppleLogo = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="#18181b" aria-hidden="true">
    <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
  </svg>
);

const Err = ({ children }) => <p className="err">⚠ {children}</p>;

function Field({ label, right, children }) {
  return (
    <div>
      <div className="row">
        <span className="lbl">{label}</span>
        {right}
      </div>
      {children}
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder, bad }) {
  const [show, setShow] = useState(false);
  return (
    <div className="wrap">
      <input
        className={"inp" + (bad ? " bad" : "")}
        type={show ? "text" : "password"}
        name="password"
        autoComplete="off"
        autoFocus
        style={{ paddingRight: 38 }}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      <button className="eye" type="button" aria-label="Toggle password" onClick={() => setShow(!show)}>
        {show ? "🙈" : "👁"}
      </button>
    </div>
  );
}

function EmailChip({ email, onEdit }) {
  return (
    <>
      <button className="back" onClick={onEdit} aria-label="Back"><svg
  width="18"
  height="18"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="2"
  strokeLinecap="round"
  strokeLinejoin="round"
>
  <path d="M19 12H5" />
  <path d="m12 19-7-7 7-7" />
</svg></button>
      <div className="chip">
        <span>{email}</span>
        <button className="lnk b" onClick={onEdit}>Edit</button>
      </div>
    </>
  );
}

function Landing({ onOpen, blurred }) {
  return (
    <div className={blurred ? "blur" : ""}>
      <div className="nav">
        <div className="logo" />
        <div className="links"><span>Nav 1</span><span>Nav 2</span><span>Nav 3</span><span>Nav 4</span></div>
        <div className="navr">
          <span onClick={onOpen}>Sign in</span>
          <button className="btn hl" onClick={onOpen}>join as a Creator</button>
        </div>
      </div>
      <div className="hero">
        <small>PLACEHOLDER EYEBROW TEXT</small>
        <h1>Lo-Fi Dummy Headline Goes Here</h1>
        <p>Placeholder supporting copy for the dummy landing page. This text stands in for real messaging until content is finalized.</p>
        <button className="btn dark">Get Started</button> <button className="btn">Learn More</button>
        <div className="ph">IMAGE PLACEHOLDER</div>
      </div>
    </div>
  );
}

/* Illustrations for the website preview (drawn in SVG; swap in real photos any time) */
const ImgIc = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8a8884" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.5" /><path d="m21 16-5-5L5 20" />
  </svg>
);
const PinIc = () => (
  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-1px", marginRight: 3 }} aria-hidden="true">
    <path d="M12 17v5" /><path d="M9 3h6l-1 6 3 4H7l3-4z" />
  </svg>
);
const CalIc = () => (
  <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" style={{ verticalAlign: "-1px", marginRight: 3 }} aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" />
  </svg>
);
function CoverArt() {
  return (
    <svg viewBox="0 0 200 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="cvSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d5a8f" /><stop offset=".45" stopColor="#d9728a" /><stop offset=".72" stopColor="#f6a06b" />
        </linearGradient>
        <radialGradient id="cvSun" cx=".72" cy=".66" r=".38">
          <stop offset="0" stopColor="#ffd9a0" stopOpacity=".95" /><stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="220" fill="url(#cvSky)" />
      <rect width="200" height="220" fill="url(#cvSun)" />
      <path d="M0 150 Q50 138 100 148 T200 142 V220 H0Z" fill="#3b2c45" opacity=".55" />
      <path d="M0 174 Q60 160 112 170 T200 165 V220 H0Z" fill="#1d1522" />
      <g stroke="#14101a" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M92 130 L68 152 L42 168" strokeWidth="11" />
        <path d="M97 126 L124 144 L120 170" strokeWidth="12" />
        <path d="M97 126 Q88 100 104 80" strokeWidth="15" />
        <path d="M108 78 Q130 64 152 46" strokeWidth="7" />
        <path d="M103 82 Q124 74 142 62" strokeWidth="6" />
      </g>
      <circle cx="116" cy="66" r="8" fill="#14101a" />
    </svg>
  );
}
function FaceArt() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" fill="#d9cdf5" />
      <path d="M8 40c0-9 5-13 12-13s12 4 12 13z" fill="#2a2330" />
      <ellipse cx="20" cy="19" rx="8" ry="9.5" fill="#e9c3a2" />
      <path d="M11.5 18c-1-8 4-11 8.5-11s9.5 3 8.5 11c-1-4-4-6-8.5-6s-7.5 2-8.5 6z" fill="#1c1620" />
      <circle cx="16.8" cy="20" r=".9" fill="#2a2330" /><circle cx="23.2" cy="20" r=".9" fill="#2a2330" />
      <path d="M17.5 24.5q2.5 1.8 5 0" stroke="#a5624f" strokeWidth=".8" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export default function App() {
  // step: closed | email | phone | otp | login | signup | forgot | sent | profile | site
  const [step, setStep] = useState("closed");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [username, setUsername] = useState("");
  const [avatar, setAvatar] = useState(null); // {url, zoom}
  const [crop, setCrop] = useState(null); // {url, zoom, failed}
  const [accent, setAccent] = useState(COLORS[0][1]);
  const [font, setFont] = useState(FONTS[0][1]);
  const [done, setDone] = useState("");
  const fileRef = useRef(null);
  const otpRefs = useRef([]);

  const go = (s) => { setErr(""); setPw(""); setStep(s); };

  /* ---------- sign in / sign up ---------- */
  const submitEmail = () => {
    if (!EMAIL_RE.test(email.trim())) return setErr("Please enter a valid email address.");
    go(email.trim().toLowerCase() === EXISTING_EMAIL ? "login" : "signup");
  };
  const phoneDigits = phone.replace(/\D/g, "");
  const sendCode = () => { setOtp(["", "", "", "", "", ""]); go("otp"); };

  const setDigit = (i, v) => {
    const d = v.replace(/\D/g, "").slice(-1);
    const next = [...otp]; next[i] = d; setOtp(next); setErr("");
    if (d && i < 5) otpRefs.current[i + 1]?.focus();
  };
  const verify = () => {
    if (otp.join("") === GOOD_OTP) go("profile");
    else setErr("That code didn't match. Try again.");
  };

  const login = () => (pw === GOOD_PASSWORD ? go("profile") : setErr("Incorrect password. Try again or reset it."));
  const createAccount = () =>
    STRONG_RE.test(pw) ? go("profile") : setErr("Password must be 8+ characters and include a letter, a number, and a symbol.");

  /* ---------- profile ---------- */
  const pickFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/^image\/(png|jpe?g)$/.test(f.type)) return setErr("avatar:This file type isn't supported. Please use a PNG or JPG under 5MB.");
    if (f.size > 5 * 1024 * 1024) return setErr("avatar:This file is too large. Please use a PNG or JPG under 5MB.");
    setErr("");
    const rd = new FileReader();
    rd.onload = () => setCrop({ url: rd.result, zoom: 1, failed: false });
    rd.onerror = () => setCrop({ url: "", zoom: 1, failed: true });
    rd.readAsDataURL(f);
  };
  const profileReady = first.trim() && last.trim() && username.trim();
  const submitProfile = () => {
    if (!avatar) return setErr("avatar:A profile photo is required.");
    if (username.trim().toLowerCase() === TAKEN_USERNAME) return setErr("username:This username is already taken.");
    go("site");
  };
  const errFor = (k) => (err.startsWith(k + ":") ? err.slice(k.length + 1) : "");

  /* ---------- screens inside the modal card ---------- */
  let card = null;
  if (step === "email")
    card = (
      <div className="card">
        <div className="avatar0" />
        <h2>Welcome to Creators.app</h2>
        <p className="sub">Please sign in or sign up below.</p>
        <Field label="Email" right={<button className="lnk" onClick={() => go("phone")} style={{
        display: "flex",
        alignItems: "center",
        gap: "6px",
      }}><svg
  width="16"
  height="16"
  viewBox="0 0 24 24"
  fill="none"
  className="icon-phone"
  stroke="currentColor"
  strokeWidth="1.8"
  strokeLinecap="round"
  strokeLinejoin="round"
>
  <rect x="5" y="2" width="14" height="20" rx="2" />
  <line x1="12" y1="18" x2="12" y2="18" />
</svg> Use Mobile Number</button>}>
          <input className={"inp" + (err ? " bad" : "")} type="text" placeholder="you@email.com" value={email}
            onChange={(e) => { setEmail(e.target.value); setErr(""); }}
            onKeyDown={(e) => e.key === "Enter" && email && submitEmail()} />
        </Field>
        {err && <Err>{err}</Err>}
        <button className="cta" disabled={!email.trim()} onClick={submitEmail}>Continue with Email</button>
        <div className="div" />
        <button className="soc"><GoogleLogo /> Sign in with Google</button>
        <button className="soc"><AppleLogo /> Sign in with Apple</button>
      </div>
    );

  if (step === "phone")
    card = (
      <div className="card">
        <div className="avatar0" />
        <h2>Welcome to Creators.app</h2>
        <p className="sub">Please sign in or sign up below.</p>
        <Field label="Mobile number" right={<button className="lnk" onClick={() => go("email")}>✉ Use Email</button>}>
          <input className="inp" inputMode="tel" placeholder="+91 00000 00000" value={phone}
            onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <button className="cta" disabled={phoneDigits.length < 10} onClick={sendCode}>Send Code</button>
      </div>
    );

  if (step === "otp")
    card = (
      <div className="card left">
        <button className="back" onClick={() => go("phone")}><svg
  width="18"
  height="18"
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  strokeWidth="2"
  strokeLinecap="round"
  strokeLinejoin="round"
>
  <path d="M19 12H5" />
  <path d="m12 19-7-7 7-7" />
</svg></button>
        <h2 className="left" style={{ textAlign: "left",marginTop:'20px'}}>Enter verification code</h2>
        <p className="sub" style={{ textAlign: "left", marginBottom:'20px'}}>We sent a 6-digit code to {phone || "your phone"}.</p>
        <div className="otp">
          {otp.map((d, i) => (
            <input key={i} ref={(el) => (otpRefs.current[i] = el)} className={err ? "bad" : ""} inputMode="numeric"
              value={d} onChange={(e) => setDigit(i, e.target.value)}
              onKeyDown={(e) => e.key === "Backspace" && !d && i > 0 && otpRefs.current[i - 1]?.focus()} />
          ))}
        </div>
        {err && <Err>{err}</Err>}
        <p className="hint" style={{ textAlign: "center", marginTop: 12 }}>
          Didn't get a code? <button className="lnk " onClick={() => setOtp(["", "", "", "", "", ""])}>Resend in 00:30</button>
        </p>
        <button className="cta" disabled={otp.join("").length < 6} onClick={verify}>Verify</button>
      </div>
    );

  if (step === "login")
    card = (
      <div className="card">
        <EmailChip email={email} onEdit={() => go("email")} />
        <h2 style={{ textAlign: "left", fontSize: 13 }}>Enter your password</h2>
        <p className="sub" style={{ textAlign: "left" }}>Welcome back! Enter your password to continue.</p>
        <PasswordInput value={pw} bad={!!err} placeholder="Enter your password" onChange={(v) => { setPw(v); setErr(""); }} />
        {err && <Err>{err}</Err>}
        <div style={{ textAlign: "right", marginTop: 8 }}>
          <button className="lnk b" onClick={() => go("sent")}>Forgot password?</button>
        </div>
        <button className="cta" disabled={!pw} onClick={login}>Log In</button>
      </div>
    );

  if (step === "signup")
    card = (
      <div className="card">
        <EmailChip email={email} onEdit={() => go("email")} />
        <h2 style={{ textAlign: "left", fontSize: 13 }}>Create a password</h2>
        <p className="sub" style={{ textAlign: "left" }}>You're creating a new Creators.app account.</p>
        <PasswordInput value={pw} bad={!!err} placeholder="Create a password" onChange={(v) => { setPw(v); setErr(""); }} />
        {err ? <Err>{err}</Err> : <p className="hint">Use 8+ characters with a mix of letters, numbers & symbols.</p>}
        <button className="cta" disabled={!pw || !!err} onClick={createAccount}>Create Account</button>
      </div>
    );

  if (step === "forgot" || step === "sent")
    card = (
      <div className="card">
        <EmailChip email={email} onEdit={() => go("email")} />
        {step === "forgot" ? (
          <>
            <h2 style={{ textAlign: "left", fontSize: 13 }}>Reset your password</h2>
            <p className="sub" style={{ textAlign: "left" }}>We'll send a reset link to the email above.</p>
            <button className="cta" onClick={() => go("sent")}>Send Reset Link</button>
          </>
        ) : (
          <>
            <h2 style={{ textAlign: "left", fontSize: 13 }}>Check your inbox</h2>
            <p className="sub" style={{ textAlign: "left" }}>We've sent a password reset link to {email}.</p>
            <button className="cta" onClick={() => go("login")}>Back to Log In</button>
            <p className="hint" style={{ textAlign: "left", marginTop: 10 }}>
              Didn't get it? <button className="lnk b" onClick={() => go("forgot")}>Resend email</button>
            </p>
          </>
        )}
      </div>
    );

  if (step === "profile")
    card = (
      <div className="card wide">
        <h2>Complete your profile</h2>
        <p className="sub">This is how fans will see you.</p>
        <div className={"av" + (errFor("avatar") ? " bad" : "")} onClick={() => fileRef.current?.click()}>
          {avatar ? (
            <div className="pic"><img alt="Profile" src={avatar.url} style={{ transform: `scale(${avatar.zoom})` }} /></div>
          ) : "👤"}
          {!avatar && <span className="plus">+</span>}
        </div>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" hidden onChange={pickFile} />
        {avatar && (
          <p style={{ textAlign: "center", margin: "0 0 4px" }}>
            <button className="lnk u" onClick={() => fileRef.current?.click()}>Replace Photo</button>
          </p>
        )}
        {errFor("avatar") && <div style={{ textAlign: "center" }}><Err>{errFor("avatar")}</Err></div>}
        <div className="names">
          <Field label="First Name"><input className="inp" placeholder="First name" value={first} onChange={(e) => setFirst(e.target.value)} /></Field>
          <Field label="Last Name"><input className="inp" placeholder="Last name" value={last} onChange={(e) => setLast(e.target.value)} /></Field>
        </div>
        <div style={{ marginTop: 12 }}>
          <Field label="Username">
            <input className={"inp" + (errFor("username") ? " bad" : "")} placeholder="Choose a username" value={username}
              onChange={(e) => { setUsername(e.target.value.replace(/\s/g, "")); setErr(""); }} />
          </Field>
          {errFor("username") && (
            <>
              <Err>{errFor("username")}</Err>
              <div className="sug">Try:
                {(last.trim() ? [`${username}.${last.trim().toLowerCase()}`, `${username}_${last.trim()[0].toLowerCase()}`, `${username}01`] : [`${username}_1`, `${username}.official`, `${username}01`]).map((s) => (
                  <button key={s} onClick={() => { setUsername(s); setErr(""); }}>{s}</button>
                ))}
              </div>
            </>
          )}
        </div>
        <p className="hint" style={{ textAlign: "center" }}>creators.app/{username || "username"}</p>
        <button className={"cta" + (avatar ? " acc" : "")} style={avatar ? { "--acc": "#592EFF" } : null}
          disabled={!profileReady} onClick={submitProfile}>Continue</button>
      </div>
    );

  /* ---------- crop modal (stacked above the profile card) ---------- */
  const cropModal = crop && (
    <div className="overlay" style={{ zIndex: 20, background: "rgba(0,0,0,.25)" }}>
      <div className="card wide">
        <h2>{crop.failed ? "Upload failed" : "Crop your photo"}</h2>
        <p className="sub">{crop.failed ? "Check your connection and try again." : "For best results, use a PNG or JPG image at least 300 × 300px."}</p>
        {crop.failed ? (
          <div className="crop fail"><span style={{ fontSize: 22 }}>⚠</span>Upload failed</div>
        ) : (
          <>
            <div className="crop">
              <img alt="Crop preview" src={crop.url} style={{ transform: `scale(${crop.zoom})` }}
                onError={() => setCrop({ ...crop, failed: true })} />
              <div className="ring" />
            </div>
            <div className="sl">▫
              <input type="range" min="1" max="3" step="0.05" value={crop.zoom} aria-label="Zoom"
                onChange={(e) => setCrop({ ...crop, zoom: +e.target.value })} />▣
            </div>
          </>
        )}
        <div className="acts">
          <button className="lnk" onClick={() => setCrop(null)}>Cancel</button>
          {crop.failed ? (
            <button className="btn dark" onClick={() => { setCrop(null); fileRef.current?.click(); }}>Try Again</button>
          ) : (
            <button className="save-btn" onClick={() => { setAvatar({ url: crop.url, zoom: crop.zoom }); setErr(""); setCrop(null); }}>Save Photo</button>
          )}
        </div>
      </div>
    </div>
  );

  if (step === "dashboard") return <Dashboard user={{ first: first || "Aanya", username: username || "aanya" }} />;

  /* ---------- final: website preview + customize ---------- */
  if (step === "site")
    return (
      <div className="ca site" style={{ "--acc": accent, "--font": font }}>
        <style>{CSS}</style>
        <style>{SITE_CSS}</style>
        <h1>Here's your website</h1>
        <p className="s">Preview and customize the look — you can always change this later.</p>
        <div className="grid">
          <div className="xb">
            <div className="xbar"><i /><i /><i /><span className="xurl">creators.app/{username || "aanya"}</span></div>
            <div className="xnav">
              <div className="l"><span className="on">Home</span><span>Exclusive</span></div>
              <span>Log in</span><span className="join">Join</span><span><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" className="bi bi-send" viewBox="0 0 16 16">
  <path d="M15.854.146a.5.5 0 0 1 .11.54l-5.819 14.547a.75.75 0 0 1-1.329.124l-3.178-4.995L.643 7.184a.75.75 0 0 1 .124-1.33L15.314.037a.5.5 0 0 1 .54.11ZM6.636 10.07l2.761 4.338L14.13 2.576zm6.787-8.201L1.591 6.602l4.339 2.76z"/>
</svg></span>

            </div>
            <div className="xscroll">
            <div className="xpv">
              <div>
                <div className="xcover"><CoverArt /></div>
                <div className="xav">{avatar ? <img alt="" src={avatar.url} style={{ transform: `scale(${avatar.zoom})` }} /> : <FaceArt />}</div>
                <div className="xname">{first || last ? `${first} ${last}` : "Maya Chen"} ✓</div>
                <div className="xbio">Yoga teacher &amp; wellness coach · slow living advocate. Sharing what's helping me build a life that feels good, one mindful step at a time. <b style={{ color: "var(--acc)", fontWeight: 500 }}>see more</b></div>
                <div className="xbtns"><button className="xprim">Send Enquiry</button><button className="xsec">Connect ⌄</button></div>
                <div className="xhl"><b>Highlights</b>
                  <div>{["Yoga", "Retreats", "Studio", "Q&A", "Travel"].map((h) => <span key={h}><i />{h}</span>)}</div>
                </div>
              </div>
              <div>
                <div className="xtabs"><span className="on">All</span><span>Members Only</span><span>Public</span></div>
                <b style={{ color: "#18181b" }}>Recent</b>
                <div className="xmuted"><PinIc />Pinned · 1h ago</div>
                <div className="xm xm1"><div className="big"><ImgIc /></div><div><ImgIc /></div><div><ImgIc /></div><div><ImgIc /></div><div className="more">+3</div></div>
                <div>Sunday market haul + what's in my studio bag this week</div>
                <div className="xmuted">2h ago</div>
                <div>Three things I wish someone told me before my first year of teaching yoga: your body will not look like your students' bodies, rest is a practice not a reward, and the… <b>see more</b></div>
                <div className="xmuted">5h ago</div>
                <div className="xm xm2"><div className="big"><ImgIc /></div><div><ImgIc /></div><div><ImgIc /></div></div>
                <div>Studio shoot</div>
                <div className="xmuted">18h ago</div>
              </div>
              <div>
                <div className="xev">
                  <small><CalIc />UPCOMING EVENT</small>
                  <b>Live Q&amp;A: Building a Slow Morning Routine</b>
                  <span className="xevd">Sat, 21 Dec · 7:00 PM</span>
                  <button>Set Reminder</button>
                </div>
                <div className="xdots"><i className="on" /><i /><i /></div>
                <div className="xsubs"><span>Subscriptions</span><span>View all ›</span></div>
                <div className="xplan"><b>Community</b><span className="p">₹199 <small>/mo</small></span>Community posts &amp; Lives<button>Subscribe</button></div>
                <div className="xplan"><b>Inner Circle</b><span className="p">₹599 <small>/mo</small></span>Everything + all access<button>Subscribe</button></div>
              </div>
            </div>
            </div>
          </div>
          <div>
            <div className="panel">
              <b className="xt">Make it yours</b>
              <p className="xsub">Pick a look for your site. You can change this anytime.</p>
              <span className="xl">Color</span>
              <div className="sw">
                {COLORS.map(([n, c]) => (
                  <button key={n} className={accent === c ? "on" : ""} onClick={() => setAccent(c)}>
                    <span style={{ background: c }} />{n}
                  </button>
                ))}
              </div>
              <span className="xl">Font</span>
              <div style={{ marginTop: 8 }}>
                {FONTS.map(([n, f]) => (
                  <button key={n} className={"fo" + (font === f ? " on" : "")} style={{ fontFamily: f }} onClick={() => setFont(f)}>Aa&nbsp; {n}</button>
                ))}
              </div>
            </div>
            <div className="panel" style={{ fontSize: 12, color: "#52525b" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.5" /><path d="m21 16-5-5L5 20" /></svg><span>Post exclusive content for your subscribers</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /></svg><span>Sell memberships &amp; one-off unlocks</span></div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ flex: "none" }}><path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5" /><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5" /></svg><span>Replace every other bio link with this one</span></div>
              </div>
            </div>
          </div>
        </div>
        <div className="foot">
          <button className="cta acc" onClick={() => setStep("dashboard")}>Complete Building the Website</button>
          <button className="xskip" onClick={() => setStep("dashboard")}>Skip to Dashboard</button>
        </div>
        {done && <p className="hint" style={{ marginTop: 12 }}>{done}</p>}
      </div>
    );

  return (
    <div className="ca">
      <style>{CSS}</style>
      <Landing blurred={step !== "closed"} onOpen={() => go("email")} />
      {step !== "closed" && <div className="overlay">{card}</div>}
      {cropModal}
    </div>
  );
}
