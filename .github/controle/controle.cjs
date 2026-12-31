// Contrôle automatique : ouvre l'app dans un navigateur, puis vérifie le vocabulaire et les écrans.
// Il ne juge pas le sens ni la grammaire : la relecture des phrases reste à faire.
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto");
const root = path.resolve(__dirname, "../..");

// Mots sans pluriel usuel (adverbes, masdars, noms de matière). Un mot nouveau sans pluriel fait échouer
// le contrôle : ajouter son pluriel, ou l'inscrire ici après vérification.
const SANS_PLURIEL = ["تَعارُفٌ", "جُلوسٌ", "شايٌ", "غَدًا", "الْيَوْمَ", "كُسْكُسِيٌّ", "أَداءٌ", "مَشْيًا", "اِخْتِلاطٌ",
  "اِزْدِحامٌ", "حِفْظٌ", "حُضورٌ", "مُسْتَقْبَلٌ", "مُواصَلَةٌ", "صَبْرٌ", "مُباشَرَةً", "وُصولٌ", "جِوارٌ", "رُبَّما",
  "بَعْضٌ ≠ كُلٌّ", "يَمينٌ ≠ شِمالٌ", "قَبْلَ ≠ بَعْدَ", "مَعَ ≠ بِدونِ", "مُبَكِّرًا ≠ مُتَأَخِّرًا", "صَباحٌ ≠ مَساءٌ", "تَقْريبًا ≠ بِالضَّبْطِ",
  "الرَّحْمٰنُ", "حَمْدٌ"];

// Onglet Coran : empreinte de chaque verset (texte Tanzil | traduction Hamidullah), copiés de la source.
// Si l'une change, le texte a été modifié : le recopier de la source, ne jamais adapter l'empreinte sans cette vérification.
const EMPREINTES = {
  "1:1": "c930c2aceb9cc761",
  "1:2": "654cc003799cea9e",
  "1:3": "2ee9f368bff65592",
  "1:4": "3f94f1db49a35485",
  "1:5": "31edea70a9974ccb",
  "1:6": "6a96688a72d94b7b",
  "1:7": "a531e5e7a25edca8",
  "37:182": "ba40711cc4581733",
  "37:118": "d534be70d85b7155",
  "36:61": "1d94cf4d614caca4",
  "83:6": "b9d3872cb36a17ab",
  "82:17": "b8aced7aa92f25d7"
};

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".webmanifest": "application/manifest+json", ".png": "image/png", ".woff2": "font/woff2" };
const erreurs = [];
const err = m => erreurs.push(m);

function fichiers() {
  const m = JSON.parse(fs.readFileSync(path.join(root, "manifest.webmanifest"), "utf8"));
  const core = fs.readFileSync(path.join(root, "sw.js"), "utf8").match(/const CORE = (\[[\s\S]*?\]);/);
  if (!core) err("sw.js : liste CORE introuvable");
  const liste = [...m.icons.map(i => i.src), ...(core ? JSON.parse(core[1]) : [])];
  for (const f of new Set(liste)) if (!fs.existsSync(path.join(root, f))) err(`Fichier manquant : ${f}`);
}

// S'exécute dans la page, où les données de l'app sont accessibles.
function verifierDonnees(sansPluriel) {
  const out = [], vide = s => typeof s !== "string" || !s.trim();
  // « ماذا », « كيلو » : chaque lettre est portée par une voyelle longue, aucun signe n'est attendu.
  const longues = /^(?:آ|[\u0621-\u064A][اوي]+)+[\u0621-\u064A]?$/;
  const sansVoyelles = s => (s.match(/[\u0621-\u064A\u0671]+[\u0621-\u0652\u0670\u0671]*/g) || []).filter(w => w.length > 2 && !/[\u064B-\u0652\u0670]/.test(w) && !longues.test(w));
  const ids = new Set();
  const ar = (s, ou) => { if (vide(s)) out.push(`${ou} : arabe manquant`); else sansVoyelles(s).forEach(w => out.push(`${ou} : « ${w} » sans voyelles`)); };
  for (const L of LESSONS) {
    const ou = `Leçon « ${L.title} »`;
    if (ids.has(L.id)) out.push(`${ou} : identifiant « ${L.id} » en double`);
    ids.add(L.id);
    for (const [a, pl, fr] of L.n) {
      ar(a, ou);
      if (vide(fr)) out.push(`${ou} : « ${a} » sans traduction`);
      if (!vide(pl)) ar(pl, ou);
      else if (!sansPluriel.includes(a)) out.push(`${ou} : « ${a} » (${fr}) sans pluriel`);
    }
    for (const [a, fr] of [...L.a, ...L.e]) { ar(a, ou); if (vide(fr)) out.push(`${ou} : « ${a} » sans traduction`); }
    for (const [a, fr, pl] of L.a) {
      if (!vide(pl)) ar(pl, ou);
      else if (!sansPluriel.includes(a)) out.push(`${ou} : « ${a} » (${fr}) sans pluriel`);
    }
    for (const v of L.v) {
      ["passé", "présent", "impératif", "masdar"].forEach((n, i) => vide(v[i]) ? out.push(`${ou} : verbe « ${v[0] || v[5]} » sans ${n}`) : ar(v[i], ou));
      if (vide(v[5])) out.push(`${ou} : verbe « ${v[0]} » sans traduction`);
    }
    // L'app ajoute SENT2 à la fin de SENT au démarrage : BASE_N donne le nombre de phrases de base.
    const base = { [L.id]: (SENT[L.id] || []).slice(0, BASE_N[L.id]) };
    for (const [nom, S] of [["phrases", base], ["phrases avancées", SENT2]]) {
      if (!S[L.id] || !S[L.id].length) { out.push(`${ou} : aucune ${nom}`); continue; }
      for (const [a, fr, mot] of S[L.id]) {
        ar(a, `${ou}, ${nom}`);
        if (vide(fr)) out.push(`${ou} : phrase « ${a} » sans traduction`);
        if (vide(mot) || !tokAr(a).includes(mot)) out.push(`${ou} : mot à trouver « ${mot} » absent de « ${a} »`);
      }
    }
  }
  for (const L of CORAN) {
    const ou = `Coran, ${L.title}`;
    for (const ref of [...L.verses, ...L.ailleurs]) {
      if (!VERSES[ref]) { out.push(`${ou} : verset ${ref} absent`); continue; }
      const g = VERSES[ref][2];
      if (qToks(ref).length !== g.length) out.push(`${ou} : mot à mot du verset ${ref} incomplet`);
      for (const [fr, id] of g) { if (vide(fr)) out.push(`${ou} : mot sans sens dans ${ref}`); if (id && !QBY[id]) out.push(`${ou} : mot « ${id} » inconnu dans ${ref}`); }
    }
    for (const w of L.words) {
      ar(w.ar, ou);
      if (vide(w.fr)) out.push(`${ou} : « ${w.ar} » sans traduction`);
      if (w.cat === "nom") { if (!vide(w.pl)) ar(w.pl, ou); else if (!sansPluriel.includes(w.ar)) out.push(`${ou} : « ${w.ar} » sans pluriel`); }
      if (w.cat === "verbe") ["pa", "pr", "imp", "msd"].forEach(k => vide(w[k]) ? out.push(`${ou} : verbe « ${w.fr} » incomplet`) : ar(w[k], ou));
      if (((VERSES[w.at[0]] || [])[2] || [])[w.at[1]]?.[1] !== w.id) out.push(`${ou} : « ${w.ar} » mal placé dans son verset`);
    }
  }
  const versets = Object.fromEntries(Object.entries(VERSES).map(([k, v]) => [k, v[0] + "|" + v[1]]));
  return { versets, out: [...new Set(out)], lecons: LESSONS.length, cartes: CARDS.length };
}

async function main() {
  fichiers();
  const serveur = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html"));
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" });
    fs.createReadStream(f).pipe(r);
  });
  await new Promise(ok => serveur.listen(0, "127.0.0.1", ok));
  const { chromium } = require("playwright-core");
  const nav = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: "chrome" });
  try {
    const page = await nav.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(10000);
    page.on("pageerror", e => err(`Erreur dans l'app : ${e.message}`));
    await page.goto(`http://127.0.0.1:${serveur.address().port}/`, { waitUntil: "load" });
    const d = await page.evaluate(verifierDonnees, SANS_PLURIEL);
    d.out.forEach(err);
    for (const [k, v] of Object.entries(d.versets)) if (crypto.createHash("sha256").update(v).digest("hex").slice(0, 16) !== EMPREINTES[k]) err(`Coran : le verset ${k} ou sa traduction ne correspond pas à la source`);
    for (const t of ["fiches", "cartes", "quiz", "parcours", "coran"]) {
      await page.click(`#tab-${t}`);
      const texte = await page.locator(`#panel-${t}`).innerText();
      if (texte.trim().length < 40) err(`Onglet « ${t} » vide`);
    }
    await page.click("#tab-fiches");
    await page.click("#lessonBtn");
    if (await page.locator("#sheetList input").count() !== d.lecons) err("Le choix des leçons n'affiche pas toutes les leçons");
    console.log(`${d.lecons} leçons et ${d.cartes} cartes contrôlées.`);
  } finally { await nav.close(); serveur.close(); }
}

main().catch(e => err(`L'app ne s'ouvre pas correctement : ${e.message}`)).then(() => {
  if (!erreurs.length) return console.log("Tout est bon.");
  console.log(`${erreurs.length} problème(s) :`);
  erreurs.forEach(e => console.log((process.env.GITHUB_ACTIONS ? "::error::" : "- ") + e.replace(/\r?\n/g, " ")));
  process.exitCode = 1;
});
