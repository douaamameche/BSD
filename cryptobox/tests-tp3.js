/* Tests de la brique 3 :  node tests-tp3.js  (Node.js 19 ou plus) */
const fs = require("fs");
const lib = new Function(fs.readFileSync(__dirname + "/crypto.js", "utf8") +
  "; return {genererCles, puissanceMod, chiffrerNombre, dechiffrerNombre, chiffrerMot, dechiffrerMot, casserRSA, sha256Texte, retrouverMotDePasse, verifierE, indexVersMot};")();
const L = lib;
let ok = 0, ko = 0;
const eq = (nom, a, b) => { const bon = JSON.stringify(a) === JSON.stringify(b); bon ? ok++ : ko++; console.log((bon ? "OK    " : "ECHEC ") + nom + (bon ? "" : "  -> " + JSON.stringify(a) + " au lieu de " + JSON.stringify(b))); };
(async () => {
  const c1 = L.genererCles(5, 11, 3);
  eq("p=5 q=11 e=3 : n, phi, d", [c1.n, c1.phi, c1.d], [55, 40, 27]);
  eq("chiffrer 9", L.chiffrerNombre(9, 3, 55), 14);
  eq("dechiffrer 14", L.dechiffrerNombre(14, 27, 55), 9);
  eq("chiffrer BSD", L.chiffrerMot("BSD", 3, 55), [1, 2, 27]);
  eq("dechiffrer 1 2 27", L.dechiffrerMot([1, 2, 27], 27, 55), "BSD");
  const c2 = L.genererCles(61, 53, 17);
  eq("p=61 q=53 e=17 : n, d", [c2.n, c2.d], [3233, 2753]);
  eq("chiffrer 65", L.chiffrerNombre(65, 17, 3233), 2790);
  eq("aller-retour de tous les mots A..Z", L.dechiffrerMot(L.chiffrerMot("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 17, 3233), 2753, 3233), "ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  const k = L.casserRSA(3233, 17);
  eq("casse RSA n=3233 e=17", [k.p, k.q, k.phi, k.d], [53, 61, 3120, 2753]);
  eq("casse RSA puis dechiffrer", L.dechiffrerMot(L.chiffrerMot("CRYPTO", 17, 3233), k.d, 3233), "CRYPTO");
  eq("e invalide (e=2, phi=40)", L.verifierE(2, 40), false);
  let err = ""; try { L.genererCles(4, 11, 3); } catch (e) { err = e.message; }
  eq("p non premier refusé", err.includes("pas un nombre premier"), true);
  eq("sha256 abc", await L.sha256Texte("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  eq("sha256 vide", await L.sha256Texte(""), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  eq("sha256 BSD", await L.sha256Texte("BSD"), "49d9777da612e1f4e9269fa9f93ea324a66f9dcc7722ad812de124ef3f266d93");
  eq("indexVersMot", [L.indexVersMot(0), L.indexVersMot(1), L.indexVersMot(26), L.indexVersMot(456975)], ["AAAA", "AAAB", "AABA", "ZZZZ"]);
  const t0 = Date.now();
  const r = await L.retrouverMotDePasse(await L.sha256Texte("ZZZZ"));   // pire cas : 456 976 essais
  eq("bonus : retrouver ZZZZ (pire cas, " + (Date.now() - t0) + " ms)", [r.mot, r.essais], ["ZZZZ", 456976]);
  console.log("\n" + ok + " réussis, " + ko + " échecs");
  process.exit(ko ? 1 : 0);
})();
