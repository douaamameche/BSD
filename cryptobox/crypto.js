/* CryptoBox : brique 1. Logique de chiffrement, sans bibliothèque. */
const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const clean = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z]/g,"");
const cleanVig = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase();
const mod = (n,m) => ((n % m) + m) % m;

/* César : C = (M + k) mod 26 */
function caesar(s, k){
  let o = "";
  for (const c of s) o += A[mod(A.indexOf(c) + k, 26)];
  return o;
}
const caesarDec = (s,k) => caesar(s, -k);
const bruteForce = s => Array.from({length:25}, (_,i) => ({k:i+1, t:caesarDec(s, i+1)}));

/* Substitution : A -> clé[0], B -> clé[1], ... */
function checkKey(key){
  if (key.length !== 26 || new Set(key).size !== 26) throw new Error("La clé doit contenir 26 lettres, toutes différentes (" + key.length + " lettres, " + new Set(key).size + " distinctes).");
}
function subst(s, key){ checkKey(key); return [...s].map(c => key[A.indexOf(c)]).join(""); }
function substDec(s, key){ checkKey(key); return [...s].map(c => A[key.indexOf(c)]).join(""); }

/* Transposition par colonnes */
function colOrder(key){
  if (!key) throw new Error("Le mot-clé est vide.");
  return [...key].map((c,i) => ({c,i})).sort((a,b) => a.c.localeCompare(b.c) || a.i - b.i).map(o => o.i);
}
function trans(s, key){
  const n = key.length, order = colOrder(key);
  while (s.length % n) s += "X";
  const rows = s.length / n;
  let o = "";
  for (const col of order) for (let r = 0; r < rows; r++) o += s[r*n + col];
  return o;
}
function transDec(s, key){
  const n = key.length, order = colOrder(key);
  if (s.length % n) throw new Error("Pour déchiffrer, la longueur du texte (" + s.length + ") doit être un multiple de la longueur du mot-clé (" + n + ").");
  const rows = s.length / n, grid = Array(s.length);
  order.forEach((col, j) => { for (let r = 0; r < rows; r++) grid[r*n + col] = s[j*rows + r]; });
  return grid.join("");
}



/*   TP2 : Vigenère */

function vigenere(texte, cle, sens){
  texte = cleanVig(texte);
  cle = clean(cle);                       
  if (!cle) throw new Error("La clé doit contenir au moins une lettre.");
  let o = "";
  let i = 0;                            
  for (const c of texte){
    if (c >= "A" && c <= "Z"){
      const d = A.indexOf(cle[i % cle.length]);
      o += A[mod(A.indexOf(c) + sens * d, 26)];
      i++;
    } else {
      o += c;                         
    }
  }
  return o;
}
const vigChiffrer = (t, k) => vigenere(t, k, 1);
const vigDechiffrer = (t, k) => vigenere(t, k, -1);

/* Casseur : retrouve la clé de longueur L */
function casser(texte, L){
  const lettres = clean(texte);           // 1. garder seulement les lettres
  if (lettres.length < L) throw new Error("Le texte est trop court pour une clé de " + L + " lettres.");
  let cle = "";
  for (let col = 0; col < L; col++){      // 2. L colonnes : lettres col, col+L, col+2L...
    const compte = new Array(26).fill(0);
    for (let j = col; j < lettres.length; j += L) compte[A.indexOf(lettres[j])]++;
    let best = 0;                         // 3. lettre la plus fréquente (un E chiffré)
    for (let k = 1; k < 26; k++) if (compte[k] > compte[best]) best = k;
    cle += A[mod(best - 4, 26)];          // 4-5. décalage = lettre - E (+26 si négatif) -> lettre de clé
  }
  return cle;                             // 6. les L lettres assemblées
}


/* ------------------------------------------------------------------
   César automatique : le système choisit lui-même le meilleur k.

   Méthode : maximum de vraisemblance (log-vraisemblance).
   Pour chacune des 25 clés, on déchiffre le texte puis on calcule
   « à quel point ce texte est probable s'il est écrit en français » :
        score(texte) = Σ ln( fréquence de la lettre en français )
   La clé qui donne le score le PLUS GRAND est la plus vraisemblable.
   En transformant les 25 scores en probabilités (formule softmax, avec
   toutes les clés au même poids au départ), on obtient pour chaque clé
   une probabilité d'être la bonne : c'est notre indice de confiance.
   ------------------------------------------------------------------ */

/* Fréquences des lettres en % (A à Z). Sources : Wikipédia, « Fréquence
   d'apparition des lettres en français » (FR) et « Letter frequency » (EN). */
const FREQ = {
  fr: [7.636,0.901,3.260,3.669,14.715,1.066,0.866,0.737,7.529,0.613,0.074,5.456,2.968,
       7.095,5.796,3.021,1.362,6.693,7.948,7.244,6.311,1.838,0.049,0.427,0.128,0.326],
  en: [8.167,1.492,2.782,4.253,12.702,2.228,2.015,6.094,6.966,0.153,0.772,4.025,2.406,
       6.749,7.507,1.929,0.095,5.987,6.327,9.056,2.758,0.978,2.360,0.150,1.974,0.074]
};

function logVrais(s, lang){
  const f = FREQ[lang];
  let v = 0;
  for (const c of s) v += Math.log(f[A.indexOf(c)] / 100);
  return v;
}

/* Renvoie : best (meilleur k, son texte, sa probabilité), ranking (les 25 clés
   triées de la plus à la moins probable), list (les 25 clés dans l'ordre k = 1..25)
   et un niveau de confiance lisible. */
function bestCaesar(s, lang = "fr"){
  if (!FREQ[lang]) throw new Error("Langue inconnue : " + lang);
  const list = bruteForce(s).map(o => ({k:o.k, t:o.t, score:logVrais(o.t, lang)}));
  const max = Math.max(...list.map(o => o.score));
  const somme = list.reduce((a, o) => a + Math.exp(o.score - max), 0);
  list.forEach(o => o.p = Math.exp(o.score - max) / somme);      // probabilité que k soit la bonne clé
  const ranking = [...list].sort((a, b) => b.p - a.p);
  const p = ranking[0].p;
  const niveau = p >= 0.9 ? "élevée" : p >= 0.6 ? "moyenne" : "faible";
  return {best:ranking[0], ranking, list, niveau, n:s.length};
}


/* ==================================================================
   TP3 · Brique 3
   Partie A : RSA jouet, codé à la main (aucune bibliothèque RSA, aucune
   fonction de puissance modulaire toute faite : pas de pow(m, e, n)).
   Partie B : empreintes SHA-256 avec la bibliothèque standard du
   navigateur (crypto.subtle), comme demandé par l'énoncé.
   ================================================================== */

/* Les calculs utilisent des nombres JavaScript : un produit r × m reste
   exact tant qu'il est inférieur à 2^53, donc tant que n ≤ 94 906 265. */
const N_MAX = 94906265;

function entierPositif(x, nom){
  if (!Number.isInteger(x) || x < 1) throw new Error(nom + " doit être un entier positif.");
}

/* Un nombre est premier si aucun entier de 2 à sa racine ne le divise. */
function estPremier(x){
  if (x < 2) return false;
  for (let i = 2; i * i <= x; i++) if (x % i === 0) return false;
  return true;
}

/* Étape 2 : e est valide si aucun nombre de 2 à e ne divise à la fois e et φ. */
function verifierE(e, phi){
  for (let i = 2; i <= e; i++) if (e % i === 0 && phi % i === 0) return false;
  return true;
}

/* Étape 3 : on essaie d = 1, 2, 3... jusqu'à (e × d) mod φ = 1. */
function trouverD(e, phi){
  for (let d = 1; d < phi; d++) if ((e * d) % phi === 1) return d;
  throw new Error("Aucun d trouvé : e n'est pas inversible modulo φ = " + phi + ".");
}

/* Étape 4 : puissance modulaire naïve. r = 1, puis e fois : r = (r × m) mod n. */
function puissanceMod(m, e, n){
  let r = 1;
  for (let i = 0; i < e; i++) r = (r * m) % n;
  return r;
}

/* Étape 1 : fabriquer les clés à partir de p, q et e. */
function genererCles(p, q, e){
  entierPositif(p, "p"); entierPositif(q, "q"); entierPositif(e, "e");
  if (!estPremier(p)) throw new Error("p = " + p + " n'est pas un nombre premier.");
  if (!estPremier(q)) throw new Error("q = " + q + " n'est pas un nombre premier.");
  if (p === q) throw new Error("p et q doivent être différents.");
  const n = p * q, phi = (p - 1) * (q - 1);
  if (n <= 25) throw new Error("Il faut n > 25 pour chiffrer une lettre (ici n = " + n + ").");
  if (n > N_MAX) throw new Error("n = " + n + " est trop grand pour ce RSA jouet (maximum " + N_MAX + ").");
  if (e < 2 || e >= phi) throw new Error("e doit vérifier 1 < e < φ = " + phi + ".");
  if (!verifierE(e, phi)) throw new Error("e = " + e + " n'est pas premier avec φ = " + phi + " : choisissez un autre e.");
  const d = trouverD(e, phi);
  return {p, q, e, n, phi, d};
}

/* Mots : A = 0 ... Z = 25, chaque lettre est chiffrée seule. */
const motVersNombres = mot => [...clean(mot)].map(c => A.indexOf(c));
const nombresVersMot = nb => nb.map(m => (m >= 0 && m < 26 ? A[m] : "?")).join("");

function controleMessage(m, n){
  if (!Number.isInteger(m) || m < 0 || m >= n) throw new Error("Le message " + m + " doit être un entier entre 0 et n − 1 = " + (n - 1) + ".");
}
const chiffrerNombre   = (m, e, n) => { controleMessage(m, n); return puissanceMod(m, e, n); };
const dechiffrerNombre = (c, d, n) => { controleMessage(c, n); return puissanceMod(c, d, n); };
const chiffrerNombres   = (liste, e, n) => liste.map(m => chiffrerNombre(m, e, n));
const dechiffrerNombres = (liste, d, n) => liste.map(c => dechiffrerNombre(c, d, n));
function chiffrerMot(mot, e, n){
  if (n <= 25) throw new Error("Il faut n > 25 pour chiffrer des lettres.");
  return chiffrerNombres(motVersNombres(mot), e, n);
}
const dechiffrerMot = (liste, d, n) => nombresVersMot(dechiffrerNombres(liste, d, n));

/* Casse RSA : on essaie les diviseurs 2, 3, 4... de n pour trouver p, puis q = n / p. */
function casserRSA(n, e){
  entierPositif(n, "n"); entierPositif(e, "e");
  if (n > N_MAX) throw new Error("n = " + n + " est trop grand pour ce RSA jouet (maximum " + N_MAX + ").");
  let p = 0, essais = 0;
  for (let i = 2; i * i <= n; i++){ essais++; if (n % i === 0){ p = i; break; } }
  if (!p) throw new Error("Aucun diviseur trouvé : n = " + n + " est premier, ce n'est pas un produit p × q.");
  const q = n / p;
  if (!estPremier(q)) throw new Error("n = " + p + " × " + q + " : q n'est pas premier, la clé n'a pas la forme p × q.");
  if (p === q) throw new Error("n = " + p + " × " + q + " : p et q doivent être différents.");
  const phi = (p - 1) * (q - 1);
  if (e < 2 || e >= phi) throw new Error("e doit vérifier 1 < e < φ = " + phi + ".");
  if (!verifierE(e, phi)) throw new Error("e = " + e + " n'est pas premier avec φ = " + phi + ".");
  return {p, q, n, e, phi, d: trouverD(e, phi), essais};
}

/* Partie B : SHA-256 (crypto.subtle). L'empreinte est donnée en 64 caractères hexadécimaux. */
const versHex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
async function sha256(octets){
  if (!(globalThis.crypto && globalThis.crypto.subtle))
    throw new Error("SHA-256 indisponible : ouvrez la page depuis un fichier local, https ou localhost (crypto.subtle).");
  return versHex(await globalThis.crypto.subtle.digest("SHA-256", octets));
}
const sha256Texte = texte => sha256(new TextEncoder().encode(texte));
const sha256Fichier = async fichier => sha256(await fichier.arrayBuffer());
async function comparerFichiers(f1, f2){
  const [h1, h2] = await Promise.all([sha256Fichier(f1), sha256Fichier(f2)]);
  return {h1, h2, identiques: h1 === h2};
}

/* Bonus : retrouver un mot de passe de 4 lettres majuscules (AAAA, AAAB... ZZZZ). */
const estHash = h => /^[0-9a-f]{64}$/.test(h);
function indexVersMot(i){            // 0 -> AAAA, 1 -> AAAB, 26 -> AABA, ...
  let m = "";
  for (let j = 0; j < 4; j++){ m = A[i % 26] + m; i = Math.floor(i / 26); }
  return m;
}
async function retrouverMotDePasse(hash, progres, arret){
  hash = hash.trim().toLowerCase();
  if (!estHash(hash)) throw new Error("Une empreinte SHA-256 fait 64 caractères hexadécimaux (0-9, a-f).");
  const total = 26 * 26 * 26 * 26, LOT = 2048;
  for (let debut = 0; debut < total; debut += LOT){
    if (arret && arret()) return {mot: null, essais: debut, annule: true};
    const mots = [];
    for (let i = debut; i < Math.min(debut + LOT, total); i++) mots.push(indexVersMot(i));
    const hs = await Promise.all(mots.map(sha256Texte));
    const j = hs.indexOf(hash);
    if (j >= 0) return {mot: mots[j], essais: debut + j + 1};
    if (progres) progres(debut + mots.length, total);
  }
  return {mot: null, essais: total};
}
