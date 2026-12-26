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
const PANNEAUX = {caesar:"p-tp1", subst:"p-tp1", trans:"p-tp1", vig:"p-vig", cas:"p-cas", rsa:"p-rsa", casse:"p-casse", sha:"p-sha", mdp:"p-mdp", enq:"p-enq"};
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

/* ---------- TP4 : Enquête (trace, scores, Vigenère) ---------- */
function coupable(seuil){
  const b = SUSPECTS.reduce((m, s) => s.score > m.score ? s : m, SUSPECTS[0]);
  return b.score > seuil ? b : null;
}
function dessinerScores(){
  const seuil = parseFloat($("eseuil").value.replace(",", ".")) || 0;
  const c = coupable(seuil);
  $("etab").innerHTML = "<tr><th>Empreinte</th><th>Clé</th><th>Score</th><th>Origine</th></tr>" + SUSPECTS.map(s =>
    "<tr" + (c && s.cle === c.cle ? " class='best'" : "") + "><td><img class='thumb' src='assets/empreintes/" + s.cle + ".png' alt='Empreinte " + s.cle + "' title='Cliquer pour agrandir' data-cle='" + s.cle + "' loading='lazy' decoding='async' width='44' height='56'></td>" +
    "<td>" + s.cle + "</td><td class='p'>" + s.score.toFixed(4).replace(".", ",") +
    "<span class='sbar" + (s.score > seuil ? " over" : "") + "'><i style='width:" + Math.max(2, Math.round(s.score * 100)) + "%'></i></span></td>" +
    "<td>" + (s.team ? "carnet · team " + s.team : "") + "</td></tr>").join("");
}
$("eseuil").oninput = dessinerScores;
$("etxt").value = TEXTE_CHIFFRE;
dessinerScores();
$("ego").onclick = () => {
  try {
    const seuil = parseFloat($("eseuil").value.replace(",", "."));
    if (Number.isNaN(seuil)) throw new Error("Le seuil doit être un nombre.");
    const c = coupable(seuil);
    if (!c){
      showTo("ecoup", "Aucun score ne dépasse " + seuil + " : personne n'a ce doigt.");
      showTo("ephr", "Rien à déchiffrer.");
      showTo("ecode", "INCONNU");
      $("ecimg").hidden = true;
      return;
    }
    const phrase = vigDechiffrer($("etxt").value, c.cle);
    const m = phrase.replace(/\s+/g, " ").match(/LE CODE EST ([A-Z0-9]+)/);
    showTo("ecoup", c.cle + " (score " + c.score.toFixed(4).replace(".", ",") + ")");
    showTo("ephr", phrase);
    showTo("ecode", m ? m[1] + "\nBSD{" + m[1] + "}" : "Pas de « LE CODE EST … » trouvé.", !m);
    $("ecimg").src = "assets/empreintes/" + c.cle + ".png"; $("ecimg").alt = "Empreinte de " + c.cle; $("ecimg").hidden = false;
  } catch(e){ showTo("ephr", e.message, true); }
};

/* ---------- TP4 : phase 1, poudrage de la clé USB (à la main) ---------- */
(function(){
  const W = 600, H = 300, R = 26;
  const ZX = 315, ZY = 75, ZS = 150;                 // carré où se trouve l'empreinte sur la clé
  const base = $("usb-base"), cover = $("usb-cover"), stage = $("usb"), brush = $("usb-brush");
  const bctx = base.getContext("2d"), cctx = cover.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function rrect(ctx, x, y, w, h, r){
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  // Dessine la clé USB. poudre = true : surface poudrée (dessous), false : surface propre (dessus).
  function dessinerUSB(ctx, poudre){
    ctx.clearRect(0, 0, W, H);
    const m = ctx.createLinearGradient(0, 100, 0, 200);          // connecteur métal
    m.addColorStop(0, "#e2e2ea"); m.addColorStop(.5, "#8e8e99"); m.addColorStop(1, "#cfcfd8");
    ctx.fillStyle = m; rrect(ctx, 20, 104, 160, 92, 8); ctx.fill();
    ctx.fillStyle = "#2a2a33"; rrect(ctx, 52, 126, 34, 14, 3); ctx.fill(); rrect(ctx, 52, 160, 34, 14, 3); ctx.fill();
    const g = ctx.createLinearGradient(0, 68, 0, 232);           // corps
    if (poudre){ g.addColorStop(0, "#5a2a4c"); g.addColorStop(.5, "#3c1833"); g.addColorStop(1, "#4b2040"); }
    else       { g.addColorStop(0, "#3a1030"); g.addColorStop(.5, "#1c0818"); g.addColorStop(1, "#2e0c27"); }
    ctx.fillStyle = g; rrect(ctx, 160, 68, 420, 164, 26); ctx.fill();
    if (poudre){                                                 // grains de poudre
      ctx.save(); rrect(ctx, 160, 68, 420, 164, 26); ctx.clip();
      for (let i = 0; i < 1600; i++){
        ctx.fillStyle = "rgba(255,200,235," + (rnd() * .35).toFixed(2) + ")";
        ctx.fillRect(160 + rnd() * 420, 68 + rnd() * 164, 1.6, 1.6);
      }
      ctx.restore();
    } else {
      ctx.fillStyle = "rgba(255,255,255,.07)"; rrect(ctx, 180, 78, 380, 24, 12); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.font = "italic 700 24px Georgia, serif"; ctx.fillText("BSD", 200, 158);
    ctx.fillStyle = "#0d0409"; ctx.beginPath(); ctx.arc(552, 150, 11, 0, Math.PI * 2); ctx.fill();
  }

  function couverture(){                                         // part de la zone déjà poudrée
    const d = cctx.getImageData(ZX, ZY, ZS, ZS).data;
    let n = 0, tot = 0;
    for (let y = 0; y < ZS; y += 3) for (let x = 0; x < ZS; x += 3){
      const dx = x - ZS / 2, dy = y - ZS / 2;
      if (dx * dx + dy * dy > (ZS / 2) * (ZS / 2)) continue;
      tot++; if (d[(y * ZS + x) * 4 + 3] < 90) n++;
    }
    return n / tot;
  }
  function maj(){
    const c = couverture(), p = Math.min(100, Math.round(c / 0.7 * 100));
    $("usb-bar").value = p;
    if (c >= 0.7){ $("usb-pct").textContent = "Trace révélée ✔ (" + p + " %). Tu peux la relever."; $("usb-photo").hidden = false; }
    else { $("usb-pct").textContent = "Poudre révélée : " + p + " %"; }
  }
  let dernier = 0;
  const majSouvent = () => { const t = performance.now(); if (t - dernier > 150){ dernier = t; maj(); } };

  function tampon(x, y){                                         // un coup de pinceau : gomme douce sur la surface propre
    const g = cctx.createRadialGradient(x, y, 0, x, y, R);
    g.addColorStop(0, "rgba(0,0,0,.3)"); g.addColorStop(1, "rgba(0,0,0,0)");
    cctx.fillStyle = g; cctx.beginPath(); cctx.arc(x, y, R, 0, Math.PI * 2); cctx.fill();
  }
  function trait(a, b){
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 7));
    cctx.save(); cctx.globalCompositeOperation = "destination-out";
    for (let i = 1; i <= n; i++) tampon(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n);
    cctx.restore();
  }
  function mettreBrosse(p){ brush.hidden = false; brush.style.left = (p.x / W * 100) + "%"; brush.style.top = (p.y / H * 100) + "%"; }
  const pos = e => { const r = cover.getBoundingClientRect(); return {x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height}; };

  let down = false, last = null, raf = 0;
  cover.addEventListener("pointerdown", e => { down = true; try { cover.setPointerCapture(e.pointerId); } catch(_){} last = pos(e); trait(last, last); mettreBrosse(last); });
  cover.addEventListener("pointermove", e => { const p = pos(e); mettreBrosse(p); if (down){ trait(last, p); last = p; majSouvent(); } });
  const fin = () => { if (down){ down = false; maj(); } };
  cover.addEventListener("pointerup", fin); cover.addEventListener("pointercancel", fin);
  cover.addEventListener("pointerleave", () => { brush.hidden = true; });

  $("usb-auto").onclick = () => {                                // poudrage automatique en zigzag
    if (raf) return;
    const pts = []; let sens = 1, prev = null;
    for (let y = ZY - 5; y <= ZY + ZS + 5; y += 22){
      const a = sens > 0 ? ZX - 15 : ZX + ZS + 15, b = sens > 0 ? ZX + ZS + 15 : ZX - 15;
      if (prev) for (let k = 1; k <= 4; k++) pts.push({x: prev.x, y: prev.y + (y - prev.y) * k / 4});
      for (let x = a; sens > 0 ? x <= b : x >= b; x += 6 * sens) pts.push({x, y});
      prev = {x: b, y}; sens = -sens;
    }
    let i = 0, p0 = pts[0];
    const pas = () => {
      for (let k = 0; k < 3 && i < pts.length; k++, i++){ trait(p0, pts[i]); p0 = pts[i]; }
      mettreBrosse(p0);
      if (i < pts.length){ raf = requestAnimationFrame(pas); majSouvent(); }
      else { raf = 0; brush.hidden = true; maj(); }
    };
    raf = requestAnimationFrame(pas);
  };
  $("usb-reset").onclick = () => {
    if (raf){ cancelAnimationFrame(raf); raf = 0; }
    dessinerUSB(cctx, false); $("usb-photo").hidden = true; brush.hidden = true; maj();
  };
  // La trace n'apparaît dans « 1 · La trace » qu'une fois relevée.
  $("etrace").hidden = true; $("etrace").previousElementSibling.hidden = true;
  $("usb-photo").onclick = () => {
    stage.classList.remove("flash"); void stage.offsetWidth; stage.classList.add("flash");
    $("etrace").hidden = false; $("etrace").previousElementSibling.hidden = false;
    $("usb-pct").textContent = "Trace relevée ✔ : elle est affichée dans « 1 · La trace » ci-dessous.";
  };
  dessinerUSB(bctx, true); dessinerUSB(cctx, false);
})();

/* ---------- TP4  : déchiffrement Vigenère animé, lettre par lettre ---------- */
(function(){
  let cells = [], pos = 0, total = 0, timer = null, memTxt = "", memCle = "";
  const grid = $("eanim-grid"), info = $("eanim-info"), alpha = $("eanim-alpha");
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  alpha.innerHTML = Array.from(A).map(l => "<span>" + l + "</span>").join("");

  function preparer(texte, cle){
    const t = cleanVig(texte), key = clean(cle); let i = 0;
    cells = []; pos = 0;
    for (const ch of t){
      if (ch >= "A" && ch <= "Z"){
        const kc = key[i % key.length], ci = A.indexOf(ch), ki = A.indexOf(kc);
        cells.push({l: true, c: ch, k: kc, ci, ki, p: A[mod(ci - ki, 26)], n: ++i});
      } else cells.push({l: false, ch});
    }
    total = i;
    grid.innerHTML = cells.map((x, j) => x.l
      ? "<span class='vc' id='vc" + j + "'><i class='c'>" + x.c + "</i><i class='k'>" + x.k + "</i><i class='p'>" + x.p + "</i></span>"
      : x.ch === "\n" ? "<span class='vbr'></span>"
      : "<span class='vc vo' id='vc" + j + "'><i class='c'>" + esc(x.ch === " " ? "\u00a0" : x.ch) + "</i><i class='k'></i><i class='p'>" + esc(x.ch === " " ? "\u00a0" : x.ch) + "</i></span>").join("");
    Array.from(alpha.children).forEach(s => s.className = "");
    info.textContent = "Prêt : appuie sur Lecture (clé " + key + ", " + total + " lettres).";
    grid.scrollTop = 0;
  }
  function finir(){
    const prev = grid.querySelector(".cur"); if (prev){ prev.classList.remove("cur"); prev.classList.add("done"); }
    const plain = cells.map(x => x.l ? x.p : x.ch).join("");
    const m = plain.replace(/\s+/g, " ").match(/LE CODE EST ([A-Z0-9]+)/);
    info.innerHTML = "Terminé ✔ " + (m ? "Le code est <b>" + m[1] + "</b> → BSD{" + m[1] + "}" : "");
    Array.from(alpha.children).forEach(s => s.className = "");
  }
  function suivant(){
    const prev = grid.querySelector(".cur"); if (prev){ prev.classList.remove("cur"); prev.classList.add("done"); }
    while (pos < cells.length && !cells[pos].l){ const e = $("vc" + pos); if (e) e.classList.add("done"); pos++; }
    if (pos >= cells.length){ finir(); return false; }
    const x = cells[pos], el = $("vc" + pos);
    el.classList.add("cur");
    const diff = x.ci - x.ki, calc = diff < 0 ? diff + " + 26 = " + (diff + 26) : String(diff);
    info.innerHTML = "Lettre " + x.n + " / " + total + " : chiffré <b>" + x.c + "</b> (" + x.ci + ") − clé <b>" + x.k + "</b> (" + x.ki + ") = " + calc + " → <b>" + x.p + "</b>";
    const sp = Array.from(alpha.children); sp.forEach(s => s.className = "");
    sp[x.ci].className = "from";
    for (let j = 1; j < x.ki; j++) sp[mod(x.ci - j, 26)].className = "walk";
    sp[mod(x.ci - x.ki, 26)].className = "to";
    grid.scrollTop = Math.max(0, el.offsetTop - grid.clientHeight / 2);
    pos++;
    return true;
  }
  function bouton(){ $("eanim-play").textContent = timer ? "⏸ Pause" : "▶ Lecture"; }
  function arreter(){ clearTimeout(timer); timer = null; }
  function jouer(){
    arreter();
    const tick = () => {
      if (!suivant()){ timer = null; bouton(); return; }
      timer = setTimeout(tick, parseInt($("eanim-speed").value, 10));
    };
    timer = setTimeout(tick, 0); bouton();
  }
  $("eanim-play").onclick = () => {
    if (timer){ arreter(); bouton(); return; }
    if (pos >= cells.length) preparer(memTxt, memCle);
    jouer();
  };
  $("eanim-step").onclick = () => { arreter(); suivant(); bouton(); };
  $("eanim-end").onclick = () => { arreter(); while (suivant()){} bouton(); };
  $("eanim-restart").onclick = () => { arreter(); preparer(memTxt, memCle); bouton(); };

  // Au clic sur « Trouver le coupable et déchiffrer » : lance l'animation + montre les deux empreintes.
  $("ego").addEventListener("click", () => {
    const seuil = parseFloat($("eseuil").value.replace(",", "."));
    if (Number.isNaN(seuil)) return;
    const c = coupable(seuil);
    $("eduo").hidden = !c;
    if (!c){ arreter(); $("eanim").hidden = true; return; }
    lancerZone(c);
    try {
      memTxt = $("etxt").value; memCle = c.cle;
      preparer(memTxt, memCle);
      $("eanim-key").textContent = c.cle; $("eanim").hidden = false;
      jouer();
    } catch(e){ info.textContent = e.message; $("eanim").hidden = false; }
  });
})();

/* ---------- TP4  : loupe sur les miniatures + animation « où la trace a été prise » ---------- */
(function(){
  // Loupe : clic sur une miniature de la liste des suspects
  const lb = $("lb"), lbi = $("lb-img"), lbc = $("lb-cap");
  $("etab").addEventListener("click", e => {
    if (!e.target.classList.contains("thumb")) return;
    const cle = e.target.dataset.cle, s = SUSPECTS.find(x => x.cle === cle);
    lbi.src = "assets/empreintes/" + cle + ".png"; lbi.alt = "Empreinte " + cle;
    lbc.textContent = cle + " · score " + s.score.toFixed(4).replace(".", ",") + (s.team ? " · carnet team " + s.team : "");
    lb.hidden = false;
  });
  lb.addEventListener("click", () => { lb.hidden = true; });
  document.addEventListener("keydown", e => { if (e.key === "Escape") lb.hidden = true; });

  // Animation : la trace (tournée) balaie l'empreinte, puis se pose à la meilleure position
  const IW = 440, IH = 560, stage = $("zstage");
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const reduit = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let raf = 0, attente = false, courante = null, dernier = [75, 75, -60];

  const majK = () => stage.style.setProperty("--k", stage.clientWidth / IW);
  if (window.ResizeObserver) new ResizeObserver(majK).observe(stage);
  function poser(cx, cy, angleCV){
    stage.style.setProperty("--cx", cx); stage.style.setProperty("--cy", cy);
    stage.style.setProperty("--rot", (-angleCV) + "deg");           // OpenCV tourne dans l'autre sens que CSS
  }
  function remettre(){
    cancelAnimationFrame(raf); stage.classList.remove("found"); $("zbox").classList.remove("lock");
    poser(75, 75, -60); $("zlabel").textContent = "En attente…";
  }
  function verrou(){
    const [x, y, w, h, a] = courante.z, cx = x + w / 2, cy = y + h / 2;
    poser(cx, cy, a); stage.style.setProperty("--tx", cx); stage.style.setProperty("--ty", cy);
    $("zbox").classList.add("lock"); stage.classList.add("found");
    $("zlabel").textContent = "✔ Correspondance : " + courante.c.cle + " · score " + courante.c.score.toFixed(4).replace(".", ",") + " · angle " + a + "°";
  }
  function jouer(){
    remettre(); majK();
    if (reduit){ verrou(); return; }
    const [x, y, w, h, a] = courante.z, tx = x + w / 2, ty = y + h / 2;
    const T1 = 3600, T2 = 900, passes = 5, t0 = performance.now();
    const frame = now => {
      const t = now - t0;
      if (t < T1){
        const u = t / T1, p = u * passes, r = Math.floor(p), v = p - r;
        const cx = lerp(75, IW - 75, r % 2 ? 1 - v : v), cy = lerp(75, IH - 75, u);
        const ang = -60 + 3 * Math.min(40, Math.floor(u * 41));
        dernier = [cx, cy, ang]; poser(cx, cy, ang);
        $("zlabel").textContent = "Recherche… angle testé : " + ang + "°";
        raf = requestAnimationFrame(frame);
      } else if (t < T1 + T2){
        const u = ease((t - T1) / T2);
        poser(lerp(dernier[0], tx, u), lerp(dernier[1], ty, u), lerp(dernier[2], a, u));
        $("zlabel").textContent = "Meilleure position trouvée…";
        raf = requestAnimationFrame(frame);
      } else verrou();
    };
    raf = requestAnimationFrame(frame);
  }
  const visible = () => { const r = stage.getBoundingClientRect(); return r.height > 0 && r.top < innerHeight * .85 && r.bottom > innerHeight * .15; };
  if ("IntersectionObserver" in window)
    new IntersectionObserver(es => { if (attente && es[0].isIntersecting){ attente = false; jouer(); } }, {threshold: .5}).observe(stage);

  window.lancerZone = function(c){
    const z = typeof ZONES !== "undefined" ? ZONES[c.cle] : null;
    $("zimg").src = "assets/empreintes/" + c.cle + ".png"; $("zimg").alt = "Empreinte de " + c.cle + " avec la zone de la trace";
    if (!z){ $("ecfig2").hidden = true; return; }
    courante = {z, c}; $("ecfig2").hidden = false; remettre(); majK();
    if (!("IntersectionObserver" in window) || visible()) jouer();      // sinon : démarre quand on arrive dessus
    else attente = true;
  };
  $("zreplay").onclick = () => { if (courante){ attente = false; jouer(); } };
})();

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
  ["Enquête : le coupable est TILLEUL", (coupable(0.60) || {}).cle, "TILLEUL"],
  ["Enquête : déchiffrement avec TILLEUL", vigDechiffrer(TEXTE_CHIFFRE, "TILLEUL").replace(/\s+/g, " ").match(/LE CODE EST ([A-Z0-9]+)/)[1], "CHOUFLEUR"],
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
