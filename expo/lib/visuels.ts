import type { ProductId } from "./commande";

// The owner's artwork, cut into the parts that move or sit against a screen edge. `w` and `h` are pixels.
export const welcomeArt = {
  title: { source: require("../assets/boutique/accueil_titre.png"), w: 864, h: 330 },
  figure: { source: require("../assets/boutique/accueil_personnage.png"), w: 864, h: 612 },
};

export const chooseArt = {
  title: { source: require("../assets/boutique/panier_titre.png"), w: 864, h: 240 },
  figure: { source: require("../assets/boutique/panier_personnage.png"), w: 864, h: 612 },
  basket: { source: require("../assets/boutique/prendre_panier.png"), w: 509, h: 435 },
};

/** The same basket twice: whole, and only the wires standing in front of what it holds. */
export const basketArt = {
  whole: require("../assets/boutique/panier.png"),
  front: require("../assets/boutique/panier_avant.png"),
  ratio: 800 / 695,
};

export const thanksArt = {
  text: { source: require("../assets/boutique/merci_texte.png"), w: 700, h: 880 },
  topBranch: { source: require("../assets/boutique/merci_haut.png"), w: 240, h: 262 },
  bottomBranch: { source: require("../assets/boutique/merci_bas.png"), w: 232, h: 293 },
};

export const stickers: Record<ProductId, number> = {
  dessin: require("../assets/boutique/dessin.png"),
  cils: require("../assets/boutique/cils.png"),
  cafe: require("../assets/boutique/cafe.png"),
  chips: require("../assets/boutique/chips.png"),
};
