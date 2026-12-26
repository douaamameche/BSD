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

C'est le binome CHOHRA INES et MAMECHE DOUAA 



## Brique 4 · Enquête « L'interro a fuité » (Team 26)

**Programme :** `score.py` (Python 3 + OpenCV, `pip install opencv-python`). Lancer depuis ce dossier : `python3 score.py`. La fonction `score(trace, empreinte)` est celle de l'enonce.
Il charge la trace (`assets/trace.png`) et chaque empreinte (`assets/empreintes/*.png`) en niveaux de gris, applique le programme de score de l'énoncé et affiche le classement. L'onglet **Enquête** de CryptoBox affiche ces scores, trouve le coupable et déchiffre le message avec Vigenère (`vigDechiffrer` de `crypto.js`).

**Seuil utilisé : 0,60.** Au-dessus, c'est le coupable ; sinon la réponse est `INCONNU`.

**Résultat :** coupable = **TILLEUL** (score 0,8353). Clé Vigenère : `TILLEUL`.
Message déchiffré : `MENACE REPOUSSEE : LE VRAI SUJET EST EN LIEU SUR, LOIN DE VOTRE ORDINATEUR. LE CODE EST CHOUFLEUR.`
**Code : `CHOUFLEUR`**

### Tableau de tous les scores

| Clé | Score | Origine |
|---|---|---|
| TILLEUL | 0.8353 |  |
| PEUPLIER | 0.4329 |  |
| LILAS | 0.4107 |  |
| CUMIN | 0.3991 | carnet, team 51 |
| CYPRES | 0.3872 |  |
| MIMOSA | 0.3682 |  |
| VANILLE | 0.3678 |  |
| FRAMBOISE | 0.3596 |  |
| PIVOINE | 0.3582 |  |
| POIVRIER | 0.3478 |  |
| GLYCINE | 0.3404 |  |
| BAMBOU | 0.3395 |  |
| TULIPE | 0.3381 | carnet, team 33 |
| BOULEAU | 0.3363 |  |
| CORIANDRE | 0.3322 |  |
| SEQUOIA | 0.3256 |  |
| GINGEMBRE | 0.3088 |  |
| ROMARIN | 0.3018 |  |
| ORANGER | 0.2787 |  |
| PIMENT | 0.2784 |  |
| OLIVIER | 0.2738 |  |
| AMANDE | 0.2702 |  |
| ERABLE | 0.2698 |  |
| SAFRAN | 0.2681 |  |
| MYRTILLE | 0.2630 | carnet, team 26 |
| MUSCADE | 0.2618 |  |
| JASMIN | 0.2580 |  |
| MELEZE | 0.2577 |  |
| CHENE | 0.2566 |  |
| BASILIC | 0.2509 | carnet, team 18 |
| ORCHIDEE | 0.2458 |  |
| ANIS | 0.2425 |  |
| NOYER | 0.2351 |  |
| FIGUIER | 0.2346 |  |
| EBENE | 0.2324 |  |
| FUSAIN | 0.2256 |  |
| PLATANE | 0.2252 | carnet, team 8 |
| CERISIER | 0.2246 |  |
| TAMARIN | 0.2230 |  |
| NOISETTE | 0.2228 |  |
| COTON | 0.2205 |  |
| SAPIN | 0.2194 |  |
| LAVANDE | 0.2090 |  |
| MENTHE | 0.2063 |  |
| PECHER | 0.2055 |  |
| CANNELLE | 0.2054 |  |
| ACACIA | 0.2024 |  |
| CITRON | 0.0925 |  |

### Le piège rencontré : le faux jumeau

Plusieurs empreintes ressemblent à celle du coupable : PEUPLIER et CUMIN (team 51) ont, comme TILLEUL, un motif en spirale (tourbillon) au centre. À l'œil, on pourrait les confondre : ce sont des **faux jumeaux**.

Le score les départage nettement : TILLEUL obtient **0,8353**, contre 0,4329 pour PEUPLIER et 0,3991 pour CUMIN, soit un écart d'environ 0,40. Deux choses évitent de se tromper :

- on compare le **centre de la trace** (le fond gris de la clé fausserait le score) et on teste des rotations de -60° à 60° ;
- le **seuil de 0,60** est placé entre le meilleur faux jumeau (0,4329) et le coupable (0,8353).

Le seuil protège aussi contre le **faux doigt** (une trace qui n'appartient à personne de la promo) : si aucun score ne dépasse 0,60, le programme répond `INCONNU` au lieu d'accuser quelqu'un. Ici, ce n'est pas le cas : TILLEUL dépasse nettement le seuil.

### Bonus : empreinte du coupable annotée

Le carré rouge montre la zone de l'empreinte TILLEUL où le centre de la trace correspond le mieux (rotation de la trace : -26°, position précisée à la résolution d'origine). Le cercle jaune montre l'étendue de la trace entière.

![Empreinte TILLEUL annotée](assets/TILLEUL_annotee.png)

### Interface : animations (bonus)

- **Poudrage de la clé USB (phase 1, manuelle)** : on passe le pinceau sur la clé ; la poudre s'accroche aux sillons et fait apparaître la trace (bouton « Poudrer automatiquement » en secours). Une fois la trace révélée, « Relever la trace » l'affiche.
- **Déchiffrement animé** : Vigenère lettre par lettre (lettre chiffrée, lettre de la clé, décalage, lettre claire), avec lecture / pause / étape / vitesse.
- **Liste des suspects** : chaque ligne montre la miniature de l'empreinte (clic = agrandir) et une barre de score (verte au-dessus du seuil).
- **Empreinte du coupable animée** : l'empreinte est affichée à côté d'une copie où la trace tourne et balaie l'empreinte (angles de -60° à 60°, comme `score.py`), puis se pose à la meilleure position : carré rouge = zone comparée, cercle jaune = étendue de la trace. Les positions viennent de `python3 score.py --zones`.
