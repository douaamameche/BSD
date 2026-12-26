import cv2, glob, os, sys, json

# ---- Fonction de score de l'énoncé ----
def score(trace, empreinte):
    t = cv2.resize(trace, None, fx=0.5, fy=0.5)
    e = cv2.resize(empreinte, None, fx=0.5, fy=0.5)
    h, w = t.shape
    meilleur = -1
    for angle in range(-60, 61, 3):
        M = cv2.getRotationMatrix2D((w/2, h/2), angle, 1)
        r = cv2.warpAffine(t, M, (w, h), borderMode=cv2.BORDER_REPLICATE)
        centre = r[h//4:3*h//4, w//4:3*w//4]
        res = cv2.matchTemplate(e, centre, cv2.TM_CCOEFF_NORMED)
        meilleur = max(meilleur, res.max())
    return meilleur
# ---- fin de la fonction de l'énoncé ----

# Bonus : même calcul que score(), mais on garde aussi OÙ la trace a été trouvée.
def meilleur_emplacement(trace, empreinte):
    """Retourne (meilleur score, (x, y, largeur, hauteur) de la zone dans l'empreinte, angle)."""
    t = cv2.resize(trace, None, fx=0.5, fy=0.5)
    e = cv2.resize(empreinte, None, fx=0.5, fy=0.5)
    h, w = t.shape
    meilleur = (-1, None, None)
    for angle in range(-60, 61, 3):
        M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1)
        r = cv2.warpAffine(t, M, (w, h), borderMode=cv2.BORDER_REPLICATE)
        zone = r[h // 4:3 * h // 4, w // 4:3 * w // 4]
        res = cv2.matchTemplate(e, zone, cv2.TM_CCOEFF_NORMED)
        _, valeur, _, position = cv2.minMaxLoc(res)
        if valeur > meilleur[0]:
            # les images ont été réduites de moitié : on remet les coordonnées à l'échelle d'origine
            meilleur = (valeur, (position[0] * 2, position[1] * 2,
                                 zone.shape[1] * 2, zone.shape[0] * 2), angle)
    return meilleur

def annoter_trace(trace_path, empreinte_path, sortie_path):
    trace = cv2.imread(trace_path, cv2.IMREAD_GRAYSCALE)
    empreinte = cv2.imread(empreinte_path, cv2.IMREAD_GRAYSCALE)
    if trace is None or empreinte is None:
        raise FileNotFoundError("Image de trace ou empreinte introuvable.")
    valeur, (x, y, largeur, hauteur), angle = meilleur_emplacement(trace, empreinte)
    image = cv2.imread(empreinte_path, cv2.IMREAD_COLOR)

    # Rectangle autour de la zone qui donne le meilleur score de correspondance.
    cv2.rectangle(image, (x, y), (x + largeur, y + hauteur), (0, 0, 255), 5)
    # Cercle centré sur cette zone pour visualiser son emplacement dans l'empreinte.
    centre = (x + largeur // 2, y + hauteur // 2)
    rayon = int(max(largeur, hauteur) * 0.8)
    cv2.circle(image, centre, rayon, (0, 190, 255), 4)
    if not cv2.imwrite(sortie_path, image):
        raise OSError("Impossible d'enregistrer l'image annotée.")
    return valeur, (x, y, largeur, hauteur), angle

if __name__ == "__main__":
    trace = cv2.imread("assets/trace.png", 0)
    if trace is None:
        raise FileNotFoundError("assets/trace.png introuvable.")
    fichiers = sorted(glob.glob("assets/empreintes/*.png"))

    if "--zones" in sys.argv:
        # affiche la zone trouvée pour chaque suspect (copiée dans enquete-data.js pour l'animation)
        zones = {}
        for f in fichiers:
            _, (x, y, l, h), a = meilleur_emplacement(trace, cv2.imread(f, 0))
            zones[os.path.basename(f)[:-4]] = [x, y, l, h, a]
        print("const ZONES = " + json.dumps(zones) + ";")
        sys.exit()

    rows = []
    for f in fichiers:
        e = cv2.imread(f, 0)
        rows.append((score(trace, e), os.path.basename(f)[:-4]))
    rows.sort(reverse=True)
    SEUIL = 0.60
    for s, n in rows: print(f"{n:12s} {s:.4f}")
    print()
    print("COUPABLE :", rows[0][1] if rows[0][0] > SEUIL else "INCONNU")
    if rows and rows[0][0] > SEUIL:
        nom = rows[0][1]
        valeur, zone, angle = annoter_trace("assets/trace.png", f"assets/empreintes/{nom}.png",
                                            f"assets/{nom}_annotee.png")
        print(f"ZONE DE TRACE : x={zone[0]}, y={zone[1]}, largeur={zone[2]}, hauteur={zone[3]}, angle={angle}")
