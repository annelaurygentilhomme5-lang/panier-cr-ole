import type { ProductId } from "../../expo/lib/commande";

import welcomeFigure from "@/assets/boutique/accueil_personnage.webp";
import welcomeTitle from "@/assets/boutique/accueil_titre.webp";
import cafe from "@/assets/boutique/cafe.webp";
import chips from "@/assets/boutique/chips.webp";
import cils from "@/assets/boutique/cils.webp";
import dessin from "@/assets/boutique/dessin.webp";
import thanksBottom from "@/assets/boutique/merci_bas.webp";
import thanksTop from "@/assets/boutique/merci_haut.webp";
import thanksText from "@/assets/boutique/merci_texte.webp";
import basketWhole from "@/assets/boutique/panier.webp";
import basketFront from "@/assets/boutique/panier_avant.webp";
import chooseFigure from "@/assets/boutique/panier_personnage.webp";
import chooseTitle from "@/assets/boutique/panier_titre.webp";
import chooseBasket from "@/assets/boutique/prendre_panier.webp";

// The owner's artwork, the same cuts as the phone app (expo/assets/boutique), lighter for mobile data.
// `w` and `h` are the pixels of each file.
export const welcomeArt = {
  title: { src: welcomeTitle, w: 864, h: 330 },
  figure: { src: welcomeFigure, w: 864, h: 612 },
};

export const chooseArt = {
  title: { src: chooseTitle, w: 864, h: 240 },
  figure: { src: chooseFigure, w: 864, h: 612 },
  basket: { src: chooseBasket, w: 509, h: 435 },
};

/** The same basket twice: whole, and only the wires standing in front of what it holds. */
export const basketArt = { whole: basketWhole, front: basketFront, ratio: 800 / 695 };

export const thanksArt = {
  text: { src: thanksText, w: 700, h: 880 },
  topBranch: { src: thanksTop, w: 240, h: 262 },
  bottomBranch: { src: thanksBottom, w: 232, h: 293 },
};

export const stickers: Record<ProductId, string> = { dessin, cils, cafe, chips };
