// Builds a realistic spreadsheet screenshot (made-up values, labelled as such)
// in fr / en / tr, then screenshots it with headless Chrome.
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const dir = resolve(process.argv[2]);
const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";

const rows = [
  // squat, bench, deadlift, weight, waist, sleep, feel, note key
  [[60, 8], [45, 8], [80, 6], 78.4, 88, 6.5, 3, "start"],
  [[62.5, 8], [47.5, 8], [85, 6], 78.2, 88, 7, 4, "tech"],
  [[62.5, 10], [47.5, 9], [85, 8], 78.3, 87.5, 6.5, 3, "work"],
  [[65, 8], [50, 6], [90, 6], 78.1, 87.5, 7, 4, "plus"],
  [[65, 9], [50, 8], [90, 7], 77.9, 87, 7.5, 4, ""],
  [[67.5, 8], [50, 9], [92.5, 6], 77.8, 87, 7, 4, "next"],
  [[60, 8], [45, 8], [80, 6], 77.9, 87, 8, 5, "deload"],
  [[70, 6], [52.5, 6], [95, 5], 77.6, 86.5, 7, 4, ""],
  [[70, 8], [52.5, 8], [95, 6], 77.4, 86.5, 7.5, 4, "knee"],
  [[72.5, 6], [55, 5], [100, 5], 77.5, 86, 6.5, 3, "tired"],
  [[72.5, 8], [55, 6], [100, 6], 77.2, 86, 7, 4, ""],
  [[75, 6], [55, 8], [102.5, 5], 77.0, 85.5, 7.5, 5, "review"],
];
const dates = ["06/01", "13/01", "20/01", "27/01", "03/02", "10/02", "17/02", "24/02", "03/03", "10/03", "17/03", "24/03"];

const L = {
  fr: {
    locale: "fr-FR", week: "S",
    file: "Suivi coaching — client exemple (valeurs fictives)",
    menus: ["Fichier", "Édition", "Affichage", "Insertion", "Format", "Données", "Outils", "Aide"],
    head: ["Semaine", "Date", "Squat (kg × reps)", "Développé couché", "Soulevé de terre", "Poids (kg)", "Tour de taille (cm)", "Sommeil (h/nuit)", "Ressenti /5", "Note du coach"],
    total: "Évolution S01 → S12",
    notes: { start: "Bilan de départ", tech: "Technique propre, on monte", work: "Semaine chargée au travail", plus: "+2,5 kg au squat", next: "Décharge la semaine pro", deload: "Semaine de décharge", knee: "Genou OK, on remonte", tired: "Fatigue : on garde les charges", review: "Bilan : on fixe la suite" },
    chart: "Squat et soulevé de terre — charge de travail (kg)",
    squat: "Squat", dl: "Soulevé de terre",
    tabs: ["Programme", "Suivi", "Mensurations", "Notes"],
    fx: "Évolution", sep: ";",
  },
  en: {
    locale: "en-GB", week: "W",
    file: "Coaching log — sample client (made-up values)",
    menus: ["File", "Edit", "View", "Insert", "Format", "Data", "Tools", "Help"],
    head: ["Week", "Date", "Squat (kg × reps)", "Bench press", "Deadlift", "Weight (kg)", "Waist (cm)", "Sleep (h/night)", "Feel /5", "Coach's note"],
    total: "Change W01 → W12",
    notes: { start: "Starting check-in", tech: "Clean technique, going up", work: "Busy week at work", plus: "+2.5 kg on squat", next: "Deload next week", deload: "Deload week", knee: "Knee fine, building back", tired: "Tired: keeping the weights", review: "Review: planning what's next" },
    chart: "Squat and deadlift — working weight (kg)",
    squat: "Squat", dl: "Deadlift",
    tabs: ["Programme", "Log", "Measurements", "Notes"],
    fx: "Change", sep: ",",
  },
  tr: {
    locale: "tr-TR", week: "H",
    file: "Koçluk takibi — örnek danışan (uydurma değerler)",
    menus: ["Dosya", "Düzen", "Görünüm", "Ekle", "Biçim", "Veri", "Araçlar", "Yardım"],
    head: ["Hafta", "Tarih", "Squat (kg × tekrar)", "Bench press", "Deadlift", "Kilo (kg)", "Bel (cm)", "Uyku (sa/gece)", "His /5", "Koçun notu"],
    total: "Değişim H01 → H12",
    notes: { start: "Başlangıç değerlendirmesi", tech: "Teknik temiz, artırıyoruz", work: "İşte yoğun bir hafta", plus: "Squat'ta +2,5 kg", next: "Gelecek hafta deload", deload: "Deload haftası", knee: "Diz iyi, tekrar artırıyoruz", tired: "Yorgunluk: ağırlıklar aynı", review: "Değerlendirme: devamı planlanıyor" },
    chart: "Squat ve deadlift — çalışma ağırlığı (kg)",
    squat: "Squat", dl: "Deadlift",
    tabs: ["Program", "Takip", "Ölçüler", "Notlar"],
    fx: "Değişim", sep: ";",
  },
};

function page(lang) {
  const t = L[lang];
  const n = (v, d = 1) => v.toLocaleString(t.locale, { minimumFractionDigits: Number.isInteger(v) ? 0 : d, maximumFractionDigits: 1 });
  const lift = ([kg, r]) => `${n(kg)} × ${r}`;
  const best = (i) => {
    // a new best working weight that week → green, like a conditional format
    const prev = rows.slice(0, i);
    return (k) => i > 0 && rows[i][k][0] > Math.max(...prev.map((p) => p[k][0]));
  };
  const cols = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
  const widths = [78, 64, 132, 132, 128, 88, 118, 108, 86, 238];
  let body = "";
  rows.forEach((r, i) => {
    const b = best(i);
    const deload = r[7] === "deload";
    body += `<tr${deload ? ' class="deload"' : ""}><td class="rn">${i + 3}</td>
      <td class="b">${t.week}${String(i + 1).padStart(2, "0")}</td>
      <td class="c">${dates[i]}</td>
      <td class="${b(0) ? "pr" : ""}">${lift(r[0])}</td>
      <td class="${b(1) ? "pr" : ""}">${lift(r[1])}</td>
      <td class="${b(2) ? "pr" : ""}">${lift(r[2])}</td>
      <td class="r">${n(r[3])}</td>
      <td class="r">${n(r[4])}</td>
      <td class="r">${n(r[5])}</td>
      <td class="c feel f${r[6]}">${r[6]}</td>
      <td class="note">${r[7] ? t.notes[r[7]] : ""}</td></tr>`;
  });
  const first = rows[0], last = rows[rows.length - 1];
  const d = (a, b, unit = "") => {
    const v = Math.round((b - a) * 10) / 10;
    return `${v > 0 ? "+" : v < 0 ? "−" : ""}${n(Math.abs(v))}${unit}`;
  };
  body += `<tr class="total"><td class="rn">15</td><td class="b" colspan="2">${t.total}</td>
    <td class="up">${d(first[0][0], last[0][0], " kg")}</td>
    <td class="up">${d(first[1][0], last[1][0], " kg")}</td>
    <td class="up">${d(first[2][0], last[2][0], " kg")}</td>
    <td class="r down">${d(first[3], last[3])}</td>
    <td class="r down">${d(first[4], last[4])}</td>
    <td class="r">${d(first[5], last[5])}</td><td></td><td></td></tr>`;
  for (let k = 16; k <= 26; k++) body += `<tr><td class="rn">${k}</td>${"<td></td>".repeat(10)}</tr>`;

  // Line chart, floating over the empty rows like a spreadsheet chart
  const W = 620, H = 250, p = { l: 44, r: 16, t: 40, b: 30 };
  const s = rows.map((r) => r[0][0]), dl = rows.map((r) => r[2][0]);
  const min = 50, max = 110;
  const x = (i) => p.l + (i * (W - p.l - p.r)) / (rows.length - 1);
  const y = (v) => p.t + ((max - v) * (H - p.t - p.b)) / (max - min);
  const path = (arr) => arr.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  let grid = "";
  for (let v = min; v <= max; v += 10) grid += `<line x1="${p.l}" x2="${W - p.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e6e6e6"/><text x="${p.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`;
  rows.forEach((_, i) => (grid += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle">${t.week}${String(i + 1).padStart(2, "0")}</text>`));
  const dots = (arr, c) => arr.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3" fill="${c}"/>`).join("");
  const chart = `<svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" fill="#fff"/>
    <text x="${p.l}" y="22" class="ct">${t.chart}</text>
    <g class="lg"><rect x="${W - 200}" y="13" width="10" height="10" fill="#2f5bd3"/><text x="${W - 185}" y="22">${t.squat}</text>
    <rect x="${W - 125}" y="13" width="10" height="10" fill="#9aa0a6"/><text x="${W - 110}" y="22">${t.dl}</text></g>
    <g class="ax">${grid}</g>
    <path d="${path(dl)}" fill="none" stroke="#9aa0a6" stroke-width="2.5"/>${dots(dl, "#9aa0a6")}
    <path d="${path(s)}" fill="none" stroke="#2f5bd3" stroke-width="2.5"/>${dots(s, "#2f5bd3")}
  </svg>`;

  const icons = ["↶", "↷", "🖶", "100 %", "|", "€", "%", ".0", "123", "|", "Arial", "10", "|", "<b>B</b>", "<i>I</i>", "<s>S</s>", "<u>A</u>", "|", "▦", "⊞", "≡", "⌄"];
  return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0}
  body{width:1360px;height:860px;overflow:hidden;background:#f9fbfd;font:13px Arial,Helvetica,sans-serif;color:#202124}
  .top{height:54px;display:flex;align-items:center;gap:12px;padding:0 16px;background:#f9fbfd}
  .doc{width:30px;height:38px;border-radius:3px;background:#2b2b2b;position:relative}
  .doc:after{content:"";position:absolute;inset:11px 6px;border:2px solid #fff;border-radius:1px;background:linear-gradient(#fff,#fff) 50% 0/2px 100% no-repeat,linear-gradient(#fff,#fff) 0 50%/100% 2px no-repeat}
  .title{font-size:18px;color:#1f1f1f}.menus{display:flex;gap:16px;font-size:14px;color:#444;margin-top:2px}
  .share{margin-left:auto;background:#c2e7ff;border-radius:18px;padding:9px 20px;font-size:14px;font-weight:bold;color:#001d35}
  .avatar{width:32px;height:32px;border-radius:50%;background:#2f5bd3;color:#fff;display:grid;place-items:center;font-weight:bold}
  .tools{height:40px;margin:2px 12px;border-radius:20px;background:#edf2fa;display:flex;align-items:center;gap:14px;padding:0 18px;font-size:14px;color:#444}
  .tools .sep{width:1px;height:20px;background:#c7c7c7}
  .fx{height:30px;display:flex;align-items:center;border-bottom:1px solid #c7c7c7;background:#fff;font-size:13px}
  .fx .nm{width:90px;padding-left:10px;border-right:1px solid #c7c7c7;color:#444}.fx .f{padding:0 12px;color:#777;font-style:italic;border-right:1px solid #c7c7c7}.fx .v{padding-left:10px}
  .wrap{position:relative;background:#fff}
  table{border-collapse:collapse;table-layout:fixed}
  td,th{height:25px;border:1px solid #e2e3e3;padding:0 7px;white-space:nowrap;overflow:hidden;font-size:13px}
  th{background:#f8f9fa;color:#5f6368;font-weight:normal;text-align:center;font-size:12px}
  th.sel{background:#d3e3fd;color:#0b57d0;font-weight:bold}
  td.rn{background:#f8f9fa;color:#5f6368;text-align:center;font-size:12px;width:46px}
  tr.hd td:not(.rn){background:#2b2b2b;color:#fff;font-weight:bold;height:34px}
  tr.ttl td:not(.rn){font-weight:bold;font-size:15px;height:32px;border-color:transparent}
  td.b{font-weight:bold}td.c{text-align:center}td.r{text-align:right}
  td.pr{background:#d9ead3;color:#1e5631;font-weight:bold}
  tr.deload td:not(.rn){color:#777;font-style:italic}
  td.feel.f5{background:#d9ead3}td.feel.f3{background:#fff2cc}
  td.note{color:#3c4043}
  tr.total td:not(.rn){background:#eef3fe;font-weight:bold;border-top:2px solid #2f5bd3}
  td.up{color:#1e7e34}td.down{color:#1e7e34}
  .selbox{position:absolute;border:2px solid #2f5bd3;pointer-events:none}
  .selbox:after{content:"";position:absolute;right:-5px;bottom:-5px;width:7px;height:7px;background:#2f5bd3;border:1px solid #fff}
  .chart{position:absolute;left:420px;top:${25 + 32 + 34 + 12 * 25 + 25 + 22}px;border:1px solid #dadce0;box-shadow:0 1px 3px rgba(0,0,0,.15)}
  .chart text{font:12px Arial;fill:#5f6368}.chart .ct{font-size:14px;fill:#202124;font-weight:bold}
  .tabs{position:absolute;left:0;right:0;bottom:0;height:38px;background:#f9fbfd;border-top:1px solid #c7c7c7;display:flex;align-items:center;gap:4px;padding-left:60px;font-size:14px;color:#444}
  .tabs span{padding:8px 16px;border-radius:4px 4px 0 0}.tabs .on{background:#e1e9f7;color:#0b57d0;font-weight:bold}
  </style><body>
  <div class="top"><div class="doc"></div><div><div class="title">${t.file}</div><div class="menus">${t.menus.map((m) => `<span>${m}</span>`).join("")}</div></div>
  <div class="share">${lang === "fr" ? "Partager" : lang === "en" ? "Share" : "Paylaş"}</div><div class="avatar">U</div></div>
  <div class="tools">${icons.map((i) => (i === "|" ? '<span class="sep"></span>' : `<span>${i}</span>`)).join("")}</div>
  <div class="fx"><span class="nm">D15</span><span class="f">fx</span><span class="v">=MAX(D3:D14)-D3</span></div>
  <div class="wrap"><table>
  <colgroup><col style="width:46px">${widths.map((w) => `<col style="width:${w}px">`).join("")}</colgroup>
  <tr><th></th>${cols.map((c) => `<th${c === "D" ? ' class="sel"' : ""}>${c}</th>`).join("")}</tr>
  <tr class="ttl"><td class="rn">1</td><td colspan="10">${t.file}</td></tr>
  <tr class="hd"><td class="rn">2</td>${t.head.map((h) => `<td>${h}</td>`).join("")}</tr>
  ${body}</table>
  <div class="selbox" style="left:${46 + 78 + 64 + 132 - 1}px;top:${25 + 32 + 34 + 12 * 25 - 1}px;width:${132 + 2}px;height:${25 + 2}px"></div>
  ${chart}</div>
  <div class="tabs"><span>＋</span><span>≡</span>${t.tabs.map((tab, i) => `<span${i === 1 ? ' class="on"' : ""}>${tab}</span>`).join("")}</div>
  </body></html>`;
}

for (const lang of ["fr", "en", "tr"]) {
  const html = resolve(dir, `sheet-${lang}.html`);
  writeFileSync(html, page(lang));
  execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", "--window-size=1360,860", `--screenshot=${resolve(dir, `sheet-${lang}.png`)}`, "file:///" + html.replace(/\\/g, "/")], { stdio: "ignore" });
  console.log("done", lang);
}
