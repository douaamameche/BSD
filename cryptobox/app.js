/* CryptoBox : interface (lit les champs, appelle crypto.js, affiche le résultat). */
/* Interface */
const $ = id => document.getElementById(id);
let tab = "caesar";
const ops = {
  caesar:{e:(s)=>caesar(s, kval()), d:(s)=>caesarDec(s, kval())},
  subst:{e:(s)=>subst(s, clean($("sk").value)), d:(s)=>substDec(s, clean($("sk").value))},
  trans:{e:(s)=>trans(s, clean($("tk").value)), d:(s)=>transDec(s, clean($("tk").value))}
};
function kval(){
  const k = parseInt($("k").value, 10);
  if (Number.isNaN(k)) throw new Error("La clé k doit être un nombre entier.");
  return mod(k, 26);
}
function show(text, isErr){
  const r = $("res");
  r.textContent = text; r.className = "res" + (isErr ? " err" : "");
  $("copy").hidden = !!isErr || !text || text === "—";
}
function hideBrute(){ $("bt").hidden = true; $("auto").hidden = true; }
function run(kind){
  hideBrute();
  try {
    const s = clean($("msg").value);
    if (!s) throw new Error("Saisissez un message contenant au moins une lettre.");
    show(ops[tab][kind](s));
  } catch(e){ show(e.message, true); }
}
const PANNEAUX = {caesar:"p-tp1", subst:"p-tp1", trans:"p-tp1", vig:"p-vig", cas:"p-cas", rsa:"p-rsa", casse:"p-casse", sha:"p-sha", mdp:"p-mdp"};
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  tab = b.dataset.t;
  document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
  Object.values(PANNEAUX).forEach(id => $(id).hidden = id !== PANNEAUX[tab]);
  $("p-caesar").hidden = tab !== "caesar"; $("p-subst").hidden = tab !== "subst"; $("p-trans").hidden = tab !== "trans";
  $("brute").hidden = tab !== "caesar"; hideBrute(); show("—");
}));
$("enc").onclick = () => run("e");
$("dec").onclick = () => run("d");
const pct = p => (p * 100).toFixed(1).replace(".", ",") + " %";
$("brute").onclick = () => {
  const s = clean($("msg").value);
  if (!s){ show("Saisissez un message à analyser.", true); hideBrute(); return; }
  try {
    const r = bestCaesar(s, $("lang").value), b = r.best;
    const cls = {"élevée":"high", "moyenne":"mid", "faible":"low"}[r.niveau];
    let note = "";
    if (r.niveau !== "élevée"){
      const autres = r.ranking.slice(1, 3).map(o => "k = " + o.k + " (" + pct(o.p) + ")").join(", ");
      note = "<div class='note'>Confiance limitée : autres candidats probables : " + autres + ". Vérifiez dans le tableau ci-dessous quelle ligne est lisible.</div>";
    }
    if (r.n < 12) note += "<div class='note'>Texte très court (" + r.n + " lettres) : il y a trop peu de lettres pour que les statistiques soient sûres.</div>";
    show("25 clés testées : le système a choisi k = " + b.k + ".");
    $("auto").innerHTML =
      "<div class='lbl'>Meilleur k choisi par le système</div>" +
      "<div class='big'>k = " + b.k + "</div>" +
      "<div class='lbl'>Message déchiffré</div><div class='txt'>" + b.t + "</div>" +
      "<div>Confiance : <span class='badge " + cls + "'>" + r.niveau + " · " + pct(b.p) + "</span></div>" + note;
    $("btb").innerHTML = r.list.map(o =>
      "<tr" + (o.k === b.k ? " class='best'" : "") + "><td>k = " + o.k + "</td><td>" + o.t + "</td><td class='p'>" + pct(o.p) + "</td></tr>").join("");
    $("auto").hidden = false; $("bt").hidden = false;
    const row = document.querySelector("#btb tr.best");              // amène la ligne choisie au centre du tableau
    $("bt").scrollTop = row.offsetTop - ($("bt").clientHeight - row.offsetHeight) / 2;
  } catch(e){ show(e.message, true); hideBrute(); }
};
$("copy").onclick = () => { try { navigator.clipboard.writeText($("res").textContent); $("copy").textContent = "Copié"; setTimeout(()=>$("copy").textContent="Copier",1200); } catch(e){} };

/* ---------- TP2 : Vigenère (partie A) ---------- */
function showTo(id, text, isErr){
  const r = $(id);
  r.textContent = text; r.classList.toggle("err", !!isErr);
}
function runVig(sens){
  try {
    const t = $("vmsg").value;
    if (!t.trim()) throw new Error("Saisissez un texte.");
    showTo("vres", vigenere(t, $("vk").value, sens));
  } catch(e){ showTo("vres", e.message, true); }
}
$("venc").onclick = () => runVig(1);
$("vdec").onclick = () => runVig(-1);

/* ---------- TP2 : casseur (partie B) ---------- */
$("ccas").onclick = () => {
  try {
    const t = $("cmsg").value;
    const L = parseInt($("cL").value, 10);
    if (!clean(t)) throw new Error("Collez un texte chiffré.");
    if (Number.isNaN(L) || L < 1) throw new Error("La longueur L doit être un entier positif.");
    const cle = casser(t, L);
    showTo("ckey", cle);
    showTo("cres", vigDechiffrer(t, cle));
  } catch(e){ showTo("ckey", "?"); showTo("cres", e.message, true); }
};
/* ---------- TP3 · partie A : RSA jouet ---------- */
const entier = (id, nom) => {
  const v = $(id).value.trim();
  if (!/^\d+$/.test(v)) throw new Error(nom + " doit être un entier positif (chiffres seulement).");
  return parseInt(v, 10);
};
const listeNombres = t => t.trim().split(/[\s,;]+/).map(x => parseInt(x, 10));
const motOuNombres = t => /^[\d\s,;]+$/.test(t) && /\d/.test(t);   // des nombres, ou un mot ?
$("rgen").onclick = () => {
  try {
    const c = genererCles(entier("rp", "p"), entier("rq", "q"), entier("re0", "e"));
    $("rn").value = c.n; $("re").value = c.e; $("rd").value = c.d;
    showTo("rkeys",
      "n = p × q = " + c.p + " × " + c.q + " = " + c.n + "\n" +
      "φ = (p − 1)(q − 1) = " + (c.p - 1) + " × " + (c.q - 1) + " = " + c.phi + "\n" +
      "e = " + c.e + " : aucun nombre de 2 à " + c.e + " ne divise à la fois e et φ\n" +
      "d = " + c.d + " : premier d tel que (e × d) mod φ = 1, trouvé après " + c.d + " essai(s)\n" +
      "Clé publique (n = " + c.n + ", e = " + c.e + ")\n" +
      "Clé privée (n = " + c.n + ", d = " + c.d + ")");
  } catch(e){ showTo("rkeys", e.message, true); }
};
function runRSA(sens){
  try {
    const n = entier("rn", "n"), t = $("rmsg").value;
    if (!t.trim()) throw new Error("Saisissez un mot ou des nombres.");
    if (sens === 1){
      const nb = motOuNombres(t) ? listeNombres(t) : motVersNombres(t);
      if (!nb.length) throw new Error("Aucune lettre à chiffrer.");
      showTo("rres", chiffrerNombres(nb, entier("re", "e"), n).join(" "));
    } else {
      if (!motOuNombres(t)) throw new Error("Pour déchiffrer, saisissez des nombres séparés par des espaces.");
      const m = dechiffrerNombres(listeNombres(t), entier("rd", "d"), n);
      showTo("rres", m.join(" ") + (m.every(x => x < 26) ? "\nMot : " + nombresVersMot(m) : "\n(certains nombres dépassent 25 : ce ne sont pas des lettres)"));
    }
  } catch(e){ showTo("rres", e.message, true); }
}
$("renc").onclick = () => runRSA(1);
$("rdec").onclick = () => runRSA(-1);

/* ---------- TP3 : casse RSA ---------- */
$("kgo").onclick = () => {
  try {
    const n = entier("kn", "n"), e = entier("ke", "e");
    const t = $("kc").value;
    if (!motOuNombres(t)) throw new Error("Saisissez le message chiffré : des nombres séparés par des espaces.");
    const k = casserRSA(n, e);
    const m = dechiffrerNombres(listeNombres(t), k.d, k.n), mot = nombresVersMot(m);
    showTo("kres",
      "Diviseurs essayés : 2 à " + (k.essais + 1) + " (" + k.essais + " essai(s))\n" +
      "p = " + k.p + " et q = " + k.q + " (" + k.p + " × " + k.q + " = " + k.n + ")\n" +
      "φ = (" + k.p + " − 1) × (" + k.q + " − 1) = " + k.phi + "\n" +
      "d = " + k.d + " (premier d tel que (" + k.e + " × d) mod φ = 1)\n" +
      "Nombres déchiffrés : " + m.join(" ") + "\n" +
      "Mot : " + mot + "\n" +
      "Flag : BSD{" + mot + "}");
  } catch(e){ showTo("kres", e.message, true); }
};

/* ---------- TP3 · partie B : SHA-256 ---------- */
const lire = async (id, f) => { try { showTo(id, await f()); } catch(e){ showTo(id, e.message, true); } };
$("htxt").onclick = () => lire("hres", () => sha256Texte($("hmsg").value));
$("hf").onchange = () => lire("hfres", async () => {
  const f = $("hf").files[0];
  if (!f) throw new Error("Choisissez un fichier.");
  return f.name + " (" + f.size + " octets)\n" + await sha256Fichier(f);
});
$("hcmp").onclick = () => lire("hcres", async () => {
  const a = $("hc1").files[0], b = $("hc2").files[0];
  if (!a || !b) throw new Error("Choisissez les deux fichiers.");
  const r = await comparerFichiers(a, b);
  return "Fichier 1 : " + r.h1 + "\nFichier 2 : " + r.h2 + "\n" +
    (r.identiques ? "Même empreinte : les fichiers sont IDENTIQUES." : "Empreintes différentes : les fichiers sont MODIFIÉS.");
});

/* ---------- TP3 · bonus : mot de passe de 4 lettres ---------- */
let arretMdp = false;
$("mgo").onclick = async () => {
  const bar = $("mbar");
  arretMdp = false;
  $("mgo").hidden = true; $("mstop").hidden = false; bar.hidden = false; bar.value = 0;
  try {
    const t0 = performance.now();
    showTo("mres", "Recherche en cours…");
    const r = await retrouverMotDePasse($("mh").value, (fait, total) => { bar.value = 100 * fait / total; }, () => arretMdp);
    const sec = ((performance.now() - t0) / 1000).toFixed(1).replace(".", ",");
    if (r.annule) showTo("mres", "Recherche arrêtée après " + r.essais + " essais.");
    else if (r.mot) showTo("mres", "Mot de passe trouvé : " + r.mot + "\nFlag : BSD{" + r.mot + "}\n" + r.essais + " essais en " + sec + " s");
    else showTo("mres", "Aucun mot de 4 lettres majuscules ne donne cette empreinte (" + r.essais + " essais).", true);
  } catch(e){ showTo("mres", e.message, true); }
  $("mgo").hidden = false; $("mstop").hidden = true; bar.hidden = true;
};
$("mstop").onclick = () => { arretMdp = true; };

/* Tests de l'énoncé */
const tests = [
  ["César k = 3 : BONJOUR", caesar("BONJOUR",3), "ERQMRXU"],
  ["Substitution : ATTAQUE", subst("ATTAQUE","QWERTYUIOPASDFGHJKLZXCVBNM"), "QZZQJXT"],
  ["Transposition PORTE : RENDEZVOUSAMIDI", trans("RENDEZVOUSAMIDI","PORTE"), "ESIEVMRZANOIDUD"],
  ["Aller-retour César", caesarDec(caesar("TESTXYZ",17),17), "TESTXYZ"],
  ["Aller-retour substitution", substDec(subst("ATTAQUE","QWERTYUIOPASDFGHJKLZXCVBNM"),"QWERTYUIOPASDFGHJKLZXCVBNM"), "ATTAQUE"],
  ["Aller-retour transposition", transDec(trans("RENDEZVOUSAMIDI","PORTE"),"PORTE"), "RENDEZVOUSAMIDI"],  ["Vigenère clé CLE : ATTAQUE A L'AUBE", vigChiffrer("ATTAQUE A L'AUBE","CLE"), "CEXCBYG L P'CFFG"],
  ["Vigenère clé TP : LA CLE, 14H", vigChiffrer("LA CLE, 14H","TP"), "EP VAX, 14W"],
  ["Auto-k : RENDEZVOUSAMIDI chiffré avec k = 3", bestCaesar(caesar("RENDEZVOUSAMIDI",3)).best.k, 3],
  ["Auto-k : phrase française, k = 11", bestCaesar(caesar("LAVIEESTBELLEQUANDONSAITLAPROFITER",11)).best.k, 11],
  ["Auto-k : texte anglais (langue EN), k = 5", bestCaesar(caesar("THEQUICKBROWNFOXJUMPSOVERTHELAZYDOG",5),"en").best.k, 5],
  ["RSA p=5 q=11 e=3 : n, φ, d", (c => [c.n, c.phi, c.d].join(" "))(genererCles(5,11,3)), "55 40 27"],
  ["RSA : chiffrer 9 (n=55, e=3)", chiffrerNombre(9,3,55), 14],
  ["RSA : déchiffrer 14 (n=55, d=27)", dechiffrerNombre(14,27,55), 9],
  ["RSA : chiffrer BSD", chiffrerMot("BSD",3,55).join(" "), "1 2 27"],
  ["RSA p=61 q=53 e=17 : n, d", (c => [c.n, c.d].join(" "))(genererCles(61,53,17)), "3233 2753"],
  ["RSA : chiffrer 65 (n=3233, e=17)", chiffrerNombre(65,17,3233), 2790],
  ["Casse RSA : n=3233 donne p=53, q=61, d=2753", (k => [k.p, k.q, k.d].join(" "))(casserRSA(3233,17)), "53 61 2753"]
];
$("tl").innerHTML = "";
tests.forEach(t => { const ok = t[1] === t[2]; $("tl").insertAdjacentHTML("beforeend", "<div><span>" + t[0] + "</span><span class='" + (ok ? "pass" : "fail") + "'>" + (ok ? "OK" : "ÉCHEC : " + t[1]) + "</span></div>"); });

/* Tests SHA-256 (asynchrones) */
const testsSha = [
  ["SHA-256 de abc", () => sha256Texte("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"],
  ["SHA-256 du texte vide", () => sha256Texte(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"],
  ["SHA-256 de BSD", () => sha256Texte("BSD"), "49d9777da612e1f4e9269fa9f93ea324a66f9dcc7722ad812de124ef3f266d93"],
  ["Bonus : retrouver AAZZ à partir de son empreinte", async () => (await retrouverMotDePasse(await sha256Texte("AAZZ"))).mot, "AAZZ"]
];
testsSha.forEach(async t => {
  let r; try { r = await t[1](); } catch(e){ r = e.message; }
  const ok = r === t[2];
  $("tl").insertAdjacentHTML("beforeend", "<div><span>" + t[0] + "</span><span class='" + (ok ? "pass" : "fail") + "'>" + (ok ? "OK" : "ÉCHEC : " + r) + "</span></div>");
});
