# Architecture

- The app is one Expo phone app in `expo/`, with no server: orders leave through a WhatsApp link, so there is nothing to store centrally.
- `expo/lib/commande.ts` holds the catalogue, prices, totals and the WhatsApp message, free of react-native imports so `bun test` covers it.
- `expo/lib/panier.ts` is the only basket state, saved on the phone so an unfinished order survives a restart.
- The owner's artwork is cut into layered PNGs in `expo/assets/boutique/`, listed in `expo/lib/visuels.ts`; bundled so the shop opens offline.
- Screens made of the owner's cream illustrations use the `paper` colors in both appearances, because the drawings have a cream ground.
