# CryptoBox · brique 1

Outil de chiffrement classique, écrit sans bibliothèque de cryptographie.

- **César** : chiffrer, déchiffrer, force brute sur les 25 clés (`C = (M + k) mod 26`)
- **Substitution** : clé de 26 lettres (A devient la 1re lettre de la clé, B la 2e, etc.)
- **Transposition par colonnes** : mot-clé, dernière ligne complétée par des X
- - **Vigenère** : chiffrer et déchiffrer avec une clé
- **Casseur de Vigenère** : retrouver la clé d'un texte quand on connaît sa longueur L

## Utilisation

Ouvrir `index.html` dans un navigateur. Aucune installation.

## Fichiers

- `crypto.js` : les fonctions de chiffrement et déchiffrement
- `app.js` : l'interface et les tests intégrés de l'énoncé
- `style.css`, `assets/leopard.jpg` : l'apparence

## Tests

Les exemples de l'énoncé s'affichent en bas de la page (BONJOUR, ATTAQUE, RENDEZVOUSAMIDI).



## TP2 : Vigenère et casseur

### Utilisation
- Onglet **Vigenère** : écrire le texte et la clé, puis cliquer sur Chiffrer ou Déchiffrer.
- Onglet **Casseur** : coller le texte chiffré, indiquer la longueur L de la clé, puis cliquer sur « Casser la clé ». La clé et le texte déchiffré s'affichent. Si L est inconnue, essayer L = 2 à 10 et garder la plus petite valeur qui donne un texte lisible.

### Comment c'est codé (`crypto.js`)
- `cleanVig` : majuscules et accents retirés, mais espaces, chiffres et ponctuation gardés (contrairement à `clean`, qui garde seulement les lettres).
- `vigenere(texte, cle, sens)` : `sens = 1` chiffre, `sens = -1` déchiffre. Chaque lettre est décalée du rang de la lettre de clé (A = 0, B = 1…), modulo 26. Un compteur donne la position dans la clé et n'avance que sur les lettres : sur un espace ou une virgule, on ne consomme pas de lettre de clé.
- `casser(texte, L)` :
  1. garder seulement les lettres du texte chiffré
  2. découper en L colonnes (colonne 1 = lettres 1, 1+L, 1+2L…)
  3. prendre dans chaque colonne la lettre la plus fréquente (c'est un E chiffré)
  4. décalage = cette lettre − E (on ajoute 26 si c'est négatif)
  5. la lettre de clé est la lettre de ce rang
  6. assembler les L lettres : c'est la clé


