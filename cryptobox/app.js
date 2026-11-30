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
function run(kind){
  $("bt").hidden = true;
  try {
    const s = clean($("msg").value);
    if (!s) throw new Error("Saisissez un message contenant au moins une lettre.");
    show(ops[tab][kind](s));
  } catch(e){ show(e.message, true); }
}
document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  tab = b.dataset.t;
  document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
    const tp2 = (tab === "vig" || tab === "cas");
  $("p-tp1").hidden = tp2; $("p-vig").hidden = tab !== "vig"; $("p-cas").hidden = tab !== "cas";
  $("p-caesar").hidden = tab !== "caesar"; $("p-subst").hidden = tab !== "subst"; $("p-trans").hidden = tab !== "trans";
  $("brute").hidden = tab !== "caesar"; $("bt").hidden = true; show("—");
}));
$("enc").onclick = () => run("e");
$("dec").onclick = () => run("d");
$("brute").onclick = () => {
  const s = clean($("msg").value);
  if (!s){ show("Saisissez un message à analyser.", true); return; }
  show("25 clés testées : repérez la ligne lisible.");
  $("btb").innerHTML = bruteForce(s).map(o => "<tr><td>k = " + o.k + "</td><td>" + o.t + "</td></tr>").join("");
  $("bt").hidden = false;
};
$("copy").onclick = () => { try { navigator.clipboard.writeText($("res").textContent); $("copy").textContent = "Copié"; setTimeout(()=>$("copy").textContent="Copier",1200); } catch(e){} };

/* ---------- TP2 : Vigenère (partie A) ---------- */
function showTo(id, text, isErr){
  const r = $(id);
  r.textContent = text; r.className = "res" + (isErr ? " err" : "");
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
/* Tests de l'énoncé */
const tests = [
  ["César k = 3 : BONJOUR", caesar("BONJOUR",3), "ERQMRXU"],
  ["Substitution : ATTAQUE", subst("ATTAQUE","QWERTYUIOPASDFGHJKLZXCVBNM"), "QZZQJXT"],
  ["Transposition PORTE : RENDEZVOUSAMIDI", trans("RENDEZVOUSAMIDI","PORTE"), "ESIEVMRZANOIDUD"],
  ["Aller-retour César", caesarDec(caesar("TESTXYZ",17),17), "TESTXYZ"],
  ["Aller-retour substitution", substDec(subst("ATTAQUE","QWERTYUIOPASDFGHJKLZXCVBNM"),"QWERTYUIOPASDFGHJKLZXCVBNM"), "ATTAQUE"],
  ["Aller-retour transposition", transDec(trans("RENDEZVOUSAMIDI","PORTE"),"PORTE"), "RENDEZVOUSAMIDI"],  ["Vigenère clé CLE : ATTAQUE A L'AUBE", vigChiffrer("ATTAQUE A L'AUBE","CLE"), "CEXCBYG L P'CFFG"],
  ["Vigenère clé TP : LA CLE, 14H", vigChiffrer("LA CLE, 14H","TP"), "EP VAX, 14W"]
];
$("tl").innerHTML = "";
tests.forEach(t => { const ok = t[1] === t[2]; $("tl").insertAdjacentHTML("beforeend", "<div><span>" + t[0] + "</span><span class='" + (ok ? "pass" : "fail") + "'>" + (ok ? "OK" : "ÉCHEC : " + t[1]) + "</span></div>"); });
