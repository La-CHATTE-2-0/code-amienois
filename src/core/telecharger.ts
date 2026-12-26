/** Enregistre un fichier fait dans la page. */
export function telecharger(fichier: File) {
    const adresse = URL.createObjectURL(fichier);
    const lien = Object.assign(document.createElement("a"), { href: adresse, download: fichier.name });
    document.body.append(lien);
    lien.click();
    lien.remove();
    // Laisse au navigateur le temps de lire le fichier
    setTimeout(() => URL.revokeObjectURL(adresse), 60_000);
}
