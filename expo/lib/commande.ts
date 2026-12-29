// The catalogue and everything the order computes. No react-native import, so `bun test` runs it.
export type ProductId = "dessin" | "cils" | "cafe" | "chips";

export type Product = { id: ProductId; name: string; price: number };

export const BRAND = "Haitian Bonnyandclyde";
export const WHATSAPP_NUMBER = "50946806621";
export const WHATSAPP_DISPLAY = "+509 46 80 66 21";

/** Prices in gourdes. Shelf order: the first and third stand on the left, the others on the right. */
export const products: readonly Product[] = [
  { id: "dessin", name: "Flower Pencil Drawing", price: 5000 },
  { id: "cils", name: "Service Barbie Lashes", price: 600 },
  { id: "cafe", name: "Gou Peyi M Café", price: 250 },
  { id: "chips", name: "Bananito Chips Plantain", price: 50 },
];

export type Quantities = Record<ProductId, number>;

export function countById(ids: readonly ProductId[]): Quantities {
  const counts: Quantities = { dessin: 0, cils: 0, cafe: 0, chips: 0 };
  for (const id of ids) counts[id] += 1;
  return counts;
}

export function orderTotal(quantities: Quantities): number {
  return products.reduce((sum, product) => sum + product.price * quantities[product.id], 0);
}

/** 5000 → "5 000", with a space that never breaks across lines. */
export function formatAmount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+$)/g, "\u00a0");
}

export function orderMessage(quantities: Quantities): string {
  const lines = products
    .filter((product) => quantities[product.id] > 0)
    .map((product) => `• ${quantities[product.id]} x ${product.name} (${formatAmount(product.price)} HTG l'unité)`);
  return [
    `Voilà ce que j'ai commandé chez ${BRAND} :`,
    ...lines,
    `— Total estimé : ${formatAmount(orderTotal(quantities))} HTG.`,
    "Merci de m'indiquer les modalités de paiement (MonCash / Natcash).",
  ].join("\n");
}

export function whatsappUrl(quantities: Quantities): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(orderMessage(quantities))}`;
}
