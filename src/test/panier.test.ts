import { expect, it } from "vitest";

import { addToBasket, emptyBasket, readBasket, removeFromBasket } from "@/lib/panier";
import { countById } from "../../expo/lib/commande";

const quantities = () => countById(readBasket().items.map((item) => item.id));

it("ajoute sans limite et retire une unité à la fois", () => {
  emptyBasket();
  addToBasket("cafe");
  addToBasket("cafe");
  addToBasket("cafe");
  addToBasket("chips");
  removeFromBasket("cafe");
  expect(quantities()).toEqual({ dessin: 0, cils: 0, cafe: 2, chips: 1 });
});

it("retire l'article touché dans le panier, pas un autre", () => {
  emptyBasket();
  addToBasket("cafe");
  addToBasket("chips");
  addToBasket("cafe");
  const first = readBasket().items[0];
  removeFromBasket("cafe", first?.key);
  expect(readBasket().items.map((item) => item.id)).toEqual(["chips", "cafe"]);
});

it("garde le panier dans le navigateur du visiteur", () => {
  emptyBasket();
  addToBasket("dessin");
  expect(JSON.parse(localStorage.getItem("bonnyandclyde.panier") ?? "[]")).toEqual(["dessin"]);
});
