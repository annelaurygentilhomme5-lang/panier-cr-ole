import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { Stage } from "@/components/boutique/Stage";
import { emptyBasket, useBasket } from "@/lib/panier";
import { thanksArt } from "@/lib/visuels";
import { BRAND, WHATSAPP_DISPLAY, whatsappUrl } from "../../expo/lib/commande";

const THANKS_ALONE_FOR = 2000;

export const Route = createFileRoute("/merci")({
  head: () => ({
    meta: [
      { title: `Merci pour votre commande — ${BRAND}` },
      { name: "description", content: "Envoyez votre commande sur WhatsApp pour convenir du paiement par MonCash ou Natcash." },
      { property: "og:title", content: `Merci pour votre commande — ${BRAND}` },
      { property: "og:description", content: "Envoyez votre commande sur WhatsApp pour convenir du paiement." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ThanksScreen,
});

/** The thank-you picture on its own for two seconds, then the way to WhatsApp. */
function ThanksScreen() {
  const { items, quantities, ready } = useBasket();
  // How many items the visitor came with, once their basket has been read: nothing to thank for without any.
  const [cameWith, setCameWith] = useState<number | null>(null);
  const [showActions, setShowActions] = useState(false);
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (ready) setCameWith((known) => known ?? items.length);
  }, [ready, items.length]);

  useEffect(() => {
    if (!cameWith) return;
    const timer = setTimeout(() => setShowActions(true), THANKS_ALONE_FOR);
    return () => clearTimeout(timer);
  }, [cameWith]);

  if (cameWith === 0) return <Navigate to="/boutique" replace />;

  return (
    <Stage>
      <h1 className="sr-only">Merci pour votre commande</h1>
      <div className="flex h-full flex-col">
        <img
          src={thanksArt.topBranch.src}
          alt=""
          width={thanksArt.topBranch.w}
          height={thanksArt.topBranch.h}
          className="absolute top-0 left-0 h-auto w-[min(28%,13dvh)]"
        />
        <div className="flex min-h-0 flex-1 items-center justify-center pt-[5dvh]">
          <img
            src={thanksArt.text.src}
            alt="Merci cher client, pour votre commande ! Nous prenons en charge vos achats dès maintenant et faisons au plus vite. Merci infiniment !"
            width={thanksArt.text.w}
            height={thanksArt.text.h}
            fetchPriority="high"
            className="max-h-full w-auto max-w-[86%] object-contain"
          />
        </div>
        <div className="flex justify-end">
          <img
            src={thanksArt.bottomBranch.src}
            alt=""
            width={thanksArt.bottomBranch.w}
            height={thanksArt.bottomBranch.h}
            className="h-auto w-[min(28%,13dvh)]"
          />
        </div>
        <div className="flex h-[168px] shrink-0 flex-col justify-end px-5 pb-3">
          {showActions ? (
            <div className="motion-safe:animate-rise">
              {opened ? (
                <p className="pb-3 text-center text-[14px] leading-[20px] font-medium">
                  WhatsApp ne s'est pas ouvert ? Écrivez-nous au {WHATSAPP_DISPLAY}.
                </p>
              ) : null}
              <a
                href={whatsappUrl(quantities)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpened(true)}
                className="bg-primary text-primary-foreground flex min-h-[60px] items-center justify-center rounded-full px-3 py-3 text-center text-[16px] leading-[24px] font-semibold active:opacity-80"
              >
                Envoyer ma commande sur WhatsApp
              </a>
              {opened ? (
                <Link
                  to="/boutique"
                  onClick={emptyBasket}
                  className="mt-1 flex min-h-[44px] items-center justify-center text-[15px] leading-[21px] font-semibold active:opacity-60"
                >
                  Nouvelle commande
                </Link>
              ) : (
                <Link
                  to="/boutique"
                  className="mt-1 flex min-h-[44px] items-center justify-center text-[15px] leading-[21px] font-semibold active:opacity-60"
                >
                  Modifier mon panier
                </Link>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </Stage>
  );
}
