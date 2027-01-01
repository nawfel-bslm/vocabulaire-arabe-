// Contrôle automatique : ouvre l'app dans un navigateur, puis vérifie le vocabulaire et les écrans.
// Il ne juge pas le sens ni la grammaire : la relecture des phrases reste à faire.
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto");
const root = path.resolve(__dirname, "../..");

// Mots sans pluriel usuel (adverbes, masdars, noms de matière). Un mot nouveau sans pluriel fait échouer
// le contrôle : ajouter son pluriel, ou l'inscrire ici après vérification.
const SANS_PLURIEL = ["تَعارُفٌ", "جُلوسٌ", "شايٌ", "غَدًا", "الْيَوْمَ", "كُسْكُسِيٌّ", "أَداءٌ", "مَشْيًا", "اِخْتِلاطٌ",
  "اِزْدِحامٌ", "حِفْظٌ", "حُضورٌ", "مُسْتَقْبَلٌ", "مُواصَلَةٌ", "صَبْرٌ", "مُباشَرَةً", "وُصولٌ", "جِوارٌ", "رُبَّما",
  "بَعْضٌ ≠ كُلٌّ", "يَمينٌ ≠ شِمالٌ", "قَبْلَ ≠ بَعْدَ", "مَعَ ≠ بِدونِ", "مُبَكِّرًا ≠ مُتَأَخِّرًا", "صَباحٌ ≠ مَساءٌ", "تَقْريبًا ≠ بِالضَّبْطِ",
  "الرَّحْمٰنُ", "حَمْدٌ", "عَذابٌ", "ناسٌ", "خَيْرٌ"];

// Onglet Coran : empreinte de chaque verset (texte Tanzil | traduction Hamidullah), copiés de la source.
// Si l'une change, le texte a été modifié : le recopier de la source, ne jamais adapter l'empreinte sans cette vérification.
const EMPREINTES = {
  "1:1": "c930c2aceb9cc761",
  "1:2": "654cc003799cea9e",
  "1:4": "3f94f1db49a35485",
  "1:5": "31edea70a9974ccb",
  "1:6": "6a96688a72d94b7b",
  "1:7": "a531e5e7a25edca8",
  "2:2": "bf01733a1c38cb2e",
  "10:44": "ca042f9d760da49f",
  "10:63": "2c7c905be3c5ad60",
  "12:2": "64af1fd0d1abbe97",
  "15:83": "0ce735171edb7ceb",
  "17:50": "4fa39e198249af1d",
  "20:11": "73a9eec864d1ec73",
  "20:19": "b3a261a525c96631",
  "21:107": "083e061fd542200d",
  "23:1": "8e4423f3f31dfa83",
  "23:10": "b411e9ad39795b28",
  "23:94": "4d461246693014fd",
  "25:28": "0693219dd634cbea",
  "26:33": "ec85b290ab8689da",
  "26:65": "58eaeaefbb3ee70b",
  "26:89": "9bc3552067637ce5",
  "26:105": "3056eb9734092590",
  "26:107": "e31ad5a9b1fe2de5",
  "26:108": "fc9ecb6586cbda4c",
  "26:109": "dd45c2de89089517",
  "26:135": "6f2d062392b31eb7",
  "36:61": "1d94cf4d614caca4",
  "37:27": "90b95c0a477338cf",
  "37:37": "6671d94c1740a3ef",
  "37:81": "f205205f740df4ef",
  "37:84": "2c9dee5be369f369",
  "44:4": "7401e19cd72ba30c",
  "44:6": "8f5f64a95f321805",
  "53:24": "dfe21dea1e19a440",
  "53:35": "395d5c41243ba208",
  "53:58": "62b19ae03fea20cd",
  "54:10": "77cb3164009890dc",
  "54:15": "f41cd6485cdebf51",
  "54:49": "dc7980742d2cb14b",
  "55:3": "2dca2cfa0c2daa8e",
  "55:20": "8bbda23df419eddb",
  "55:26": "8f66856f42a74576",
  "56:45": "c422c961fd0e5d61",
  "68:34": "0dfae70d63894333",
  "69:52": "38a7f47d994407e0",
  "71:17": "9930766d891d0cf0",
  "71:19": "9835131df71b88a0",
  "75:18": "51d9e2155c1bf73a",
  "76:3": "06dc41c019c228e6",
  "79:30": "869b1eb7dba21a46",
  "80:12": "0ca8139430b4e755",
  "80:20": "3ad457f117c36ec8",
  "81:14": "ac1cc6ac8d9fec2a",
  "81:27": "ef92c7de460b010b",
  "81:28": "a033f0118f9e965c",
  "82:6": "89ccea6bd72dd32c",
  "82:12": "3183702c11de4d61",
  "83:6": "b9d3872cb36a17ab",
  "84:9": "ebb0402062551f42",
  "84:13": "b168c6a7567460c8",
  "84:14": "d98729bdb4e02f21",
  "85:16": "7fa563520a1ffdce",
  "85:19": "7928de987c454cac",
  "85:21": "671ad08c022af07d",
  "87:14": "425dc314206b9123",
  "87:17": "80a5f67f0314afe0",
  "88:18": "25f67b4d6e457fe4",
  "89:29": "d417f5db285e6ab4",
  "89:30": "e0622473aa4a1623",
  "92:16": "a8d0f99ea10a5a04",
  "92:18": "e446b3ff51a96872",
  "93:2": "53541b4b64ab559b",
  "93:7": "3f1eeca53d14301f",
  "94:6": "9bf38e7fae797005",
  "96:8": "8710e0c9886ef53d",
  "96:11": "89be37f1fb358182",
  "96:14": "a5b11854957c22dd",
  "97:1": "69c9709b494cd0de",
  "97:3": "7bff34e827abadc6",
  "99:2": "15f5cda3662d04fc",
  "99:7": "f18ae1a4a2ac8a47",
  "100:7": "fb953d1bfd12d627",
  "100:10": "4349b0355f841fb8",
  "101:11": "0ba04e55d38d1c07",
  "102:5": "1eb94d32d8fb6803",
  "102:8": "921b4797909f75d6",
  "105:3": "07254e52f2d57579",
  "109:1": "ea01175507bd75ad",
  "109:2": "e4c01c2e7977f30b",
  "110:1": "28bcac9304f7a538",
  "112:3": "1f6888df3630ea26",
  "114:3": "ad8cea8c173911c4"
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
  const longues = /^(?:آ|[\u0621-\u064A][اويى]+)+[\u0621-\u064A]?$/;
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
  const ids2 = new Set();
  for (const w of QWORDS) {
    const ou = "Onglet Coran", v = VERSES[w.at[0]];
    if (ids2.has(w.id)) out.push(`${ou} : identifiant « ${w.id} » en double`);
    ids2.add(w.id);
    ar(w.ar, ou);
    if (vide(w.fr)) out.push(`${ou} : « ${w.ar} » sans traduction`);
    if (w.cat === "nom") { if (!vide(w.pl)) ar(w.pl, ou); else if (!sansPluriel.includes(w.ar)) out.push(`${ou} : « ${w.ar} » sans pluriel`); }
    if (w.cat === "verbe") ["pa", "pr", "imp", "msd"].forEach(k => vide(w[k]) ? out.push(`${ou} : verbe « ${w.fr} » incomplet`) : ar(w[k], ou));
    if (!v || w.at[1] >= qToks(w.at[0]).length) out.push(`${ou} : « ${w.ar} » sans verset d'exemple`);
  }
  QNEAR.flat().forEach(id => { if (!QBY[id]) out.push(`Onglet Coran : « ${id} » inconnu dans QNEAR`); });
  const sens = {};
  for (const w of QWORDS) { const k = w.cat + "|" + w.fr; if (sens[k] && !QNEAR.some(g => g.includes(w.id) && g.includes(sens[k]))) out.push(`Onglet Coran : « ${w.fr} » désigne deux mots (${sens[k]}, ${w.id}) sans indice`); sens[k] = w.id; }
  FREQ.forEach(([id, n], k) => { if (!QBY[id]) out.push(`Mots fréquents : « ${id} » inconnu`); if (k && n > FREQ[k - 1][1]) out.push(`Mots fréquents : « ${id} » mal classé`); });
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
