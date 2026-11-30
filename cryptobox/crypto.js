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
