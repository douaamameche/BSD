# BSD · CryptoBox

Projet de cryptographie en binôme, construit séance après séance : des chiffrements classiques jusqu'à **RSA** et **SHA-256**. Tout est en **JavaScript pur**, sans installation.

## Sommaire

1. [Démarrage rapide](#1-démarrage-rapide)
2. [Fonctionnalités](#2-fonctionnalités)
3. [Comment ça marche](#3-comment-ça-marche)
4. [Organisation des fichiers](#4-organisation-des-fichiers)
5. [Tests](#5-tests)
6. [Limites](#6-limites)
7. [Historique du projet](#7-historique-du-projet)

---

## 1. Démarrage rapide

- **Interface** : ouvrir `index.html` dans un navigateur (Chrome, Firefox, Edge, Safari). Rien à installer, rien à compiler.
- **Tests dans le terminal** (Node.js 19 ou plus) : `node tests-tp3.js`

Les tests s'affichent aussi en bas de la page à chaque chargement.

## 2. Fonctionnalités

| Brique | Onglet | Ce qu'il fait |
|---|---|---|
| 1 · Chiffrements classiques | **César** | Chiffrer, déchiffrer, force brute sur les 25 clés avec **choix automatique du meilleur k** et indice de confiance |
| | **Substitution** | Alphabet mélangé de 26 lettres distinctes, chiffrer et déchiffrer |
| | **Transposition** | Transposition par colonnes avec mot-clé |
| 2 · Vigenère | **Vigenère** | Chiffrer et déchiffrer (majuscules sans accents, ponctuation conservée) |
| | **Casseur** | Retrouver la clé d'un texte Vigenère quand on connaît sa longueur |
| 3 · RSA et hachage | **RSA** | Fabriquer les clés (p, q, e vers n, φ, d), chiffrer et déchiffrer un mot ou des nombres |
| | **Casse RSA** | Factoriser n, retrouver d et déchiffrer avec la clé publique seule |
| | **SHA-256** | Empreinte d'un texte, d'un fichier, comparaison de deux fichiers |
| | **Mot de passe** | Bonus : retrouver un mot de passe de 4 lettres à partir de son empreinte |

## 3. Comment ça marche

### Brique 1 : chiffrements classiques
- **César** : `C = (M + k) mod 26`. Seulement 25 clés, donc cassable par force brute. Pour savoir quelle ligne est la bonne, chaque déchiffrement est noté par **log-vraisemblance** (somme des logarithmes des fréquences des lettres du français ou de l'anglais), puis les scores sont transformés en probabilités : c'est l'indice de confiance (élevée, moyenne ou faible).
- **Substitution** : chaque lettre est remplacée selon une clé de 26 lettres distinctes.
- **Transposition** : les lettres changent de place, les colonnes sont lues dans l'ordre alphabétique du mot-clé, la dernière ligne est complétée par des X.

### Brique 2 : Vigenère
Un César dont le décalage suit un mot-clé (A = 0 … Z = 25). La clé n'avance que sur les lettres : espaces, chiffres et ponctuation sont recopiés. Le **casseur** découpe le texte en L colonnes (L = longueur de la clé) : chaque colonne est un simple César, et la lettre la plus fréquente est un E chiffré.

### Brique 3 : RSA jouet, codé à la main
Aucune bibliothèque RSA et aucun `pow(m, e, n)`.

1. Choisir deux nombres premiers p et q, calculer **n = p × q** et **φ = (p − 1)(q − 1)**.
2. Vérifier e : aucun nombre de 2 à e ne divise à la fois e et φ.
3. Trouver **d** : essayer d = 1, 2, 3… jusqu'à `(e × d) mod φ = 1`.
4. `puissanceMod(m, e, n)` : `r = 1`, puis répéter e fois `r = (r × m) mod n`.
5. **Chiffrer** `c = mᵉ mod n`, **déchiffrer** `m = cᵈ mod n`. Chaque lettre (A = 0 … Z = 25) est chiffrée seule : un mot de 8 lettres donne 8 nombres.

Exemple : p = 5, q = 11, e = 3 donnent n = 55, φ = 40, d = 27. Chiffrer 9 donne 14, déchiffrer 14 donne 9, et le mot `BSD` donne `1 2 27`.

**Casse RSA** : on essaie les diviseurs 2, 3, 4… de n jusqu'à trouver p, puis q = n / p, φ, d, et on déchiffre. C'est possible parce que n est minuscule : avec un n de 2048 bits, factoriser est hors de portée, et c'est toute la sécurité de RSA.

### Brique 3 : SHA-256
Avec la bibliothèque standard du navigateur (`crypto.subtle`), comme demandé. L'empreinte fait 256 bits, soit 64 caractères hexadécimaux. Le texte est haché tel quel (majuscules, espaces et accents comptent) et les fichiers octet par octet.

**Bonus** : un mot de passe de 4 lettres majuscules se retrouve en essayant AAAA, AAAB… ZZZZ (456 976 mots) et en gardant celui qui a la même empreinte. Les essais sont faits par lots, avec une barre de progression et un bouton Arrêter.

## 4. Organisation des fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page : onglets, champs, boutons |
| `style.css`, `assets/leopard.jpg` | L'apparence |
| `crypto.js` | Toute la logique : chiffrements classiques, Vigenère, RSA, SHA-256 |
| `app.js` | L'interface : lit les champs, appelle `crypto.js`, affiche les résultats, lance les tests |
| `tests-tp3.js` | Tests en terminal : `node tests-tp3.js` |

Fonctions principales de `crypto.js` pour la brique 3 : `estPremier`, `verifierE`, `trouverD`, `puissanceMod`, `genererCles`, `chiffrerNombre`, `dechiffrerNombre`, `chiffrerMot`, `dechiffrerMot`, `casserRSA`, `sha256Texte`, `sha256Fichier`, `comparerFichiers`, `retrouverMotDePasse`.

## 5. Tests

22 tests intégrés à la page, tous OK, dont les exemples des énoncés :

| Brique | Exemples vérifiés |
|---|---|
| 1 | `BONJOUR` avec k = 3 donne `ERQMRXU` ; substitution `ATTAQUE` donne `QZZQJXT` ; transposition `PORTE` ; choix automatique de k |
| 2 | Vigenère clé `CLE` : `ATTAQUE A L'AUBE` donne `CEXCBYG L P'CFFG` |
| 3 RSA | p = 5, q = 11, e = 3 donnent n = 55, φ = 40, d = 27 ; chiffrer 9 donne 14 ; `BSD` donne `1 2 27` ; p = 61, q = 53, e = 17 donnent n = 3233, d = 2753 ; chiffrer 65 donne 2790 ; casse de n = 3233 |
| 3 SHA-256 | `abc`, texte vide et `BSD` donnent les empreintes attendues ; retrouver un mot de passe à partir de son empreinte |

`node tests-tp3.js` rejoue les tests RSA et SHA-256 dans le terminal, y compris le pire cas du bonus (ZZZZ).

## 6. Limites

Projet **pédagogique** : à ne pas utiliser pour protéger de vraies données.

- Le **RSA est un jouet** : n est limité à 94 906 265 (calculs exacts jusqu'à 2⁵³ en JavaScript), l'exponentiation « répéter e fois » est naïve, et chiffrer chaque lettre seule se casse par analyse de fréquences. Le vrai RSA utilise des nombres de 2048 bits, l'exponentiation rapide et un remplissage (OAEP).
- Les chiffrements classiques sont tous cassables.
- Comme le rappelle le cours : on ne code jamais soi-même son chiffrement pour de vrai, on utilise une bibliothèque reconnue, et le plus dur est de garder la clé.
- Le choix automatique de k est moins sûr sur les textes de moins de 12 lettres.

## 7. Historique du projet

| Séance | Contenu | Rendu |
|---|---|---|
| 1 | Vocabulaire, César, substitution, transposition | Brique 1 |
| 2 | Vigenère, casser sans la clé, principe de Kerckhoffs | Brique 2 : Vigenère et casseur |
| 3 | Chiffrement asymétrique, RSA, hachage SHA-256, signature | Brique 3 : RSA jouet et empreintes SHA-256 |

**Auteures** : douaamameche et *(nom de la binôme à compléter)*.
