import { expect, test } from "bun:test";

import { countById, orderMessage, orderTotal, products, whatsappUrl } from "./commande";

const plain = (text: string) => text.replaceAll("\u00a0", " ");
const order = countById(["cafe", "chips", "cafe", "dessin"]);

test("les prix sont ceux de la boutique", () => {
  expect(Object.fromEntries(products.map((p) => [p.name, p.price]))).toEqual({
    "Flower Pencil Drawing": 5000,
    "Service Barbie Lashes": 600,
    "Gou Peyi M Café": 250,
    "Bananito Chips Plantain": 50,
  });
});

test("le total additionne quantité x prix", () => {
  expect(orderTotal(order)).toBe(5550);
});

test("le message liste les quantités, les prix unitaires et le total", () => {
  expect(plain(orderMessage(order))).toBe(
    "Voilà ce que j'ai commandé chez Haitian Bonnyandclyde :\n" +
      "• 1 x Flower Pencil Drawing (5 000 HTG l'unité)\n" +
      "• 2 x Gou Peyi M Café (250 HTG l'unité)\n" +
      "• 1 x Bananito Chips Plantain (50 HTG l'unité)\n" +
      "— Total estimé : 5 550 HTG.\n" +
      "Merci de m'indiquer les modalités de paiement (MonCash / Natcash).",
  );
});

test("le lien ouvre WhatsApp vers le +509 46 80 66 21 avec le message", () => {
  const url = new URL(whatsappUrl(order));
  expect(url.origin + url.pathname).toBe("https://wa.me/50946806621");
  expect(url.searchParams.get("text")).toBe(orderMessage(order));
});
