import { Redirect, useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Art } from "@/components/boutique/Art";
import { Text } from "@/components/ui/Text";
import { WHATSAPP_DISPLAY, whatsappUrl } from "@/lib/commande";
import { success } from "@/lib/haptics";
import { emptyBasket, useBasket } from "@/lib/panier";
import { paper } from "@/lib/theme";
import { thanksArt } from "@/lib/visuels";

const THANKS_ALONE_FOR = 2000;

/** The thank-you picture on its own for two seconds, then the way to WhatsApp. */
export default function ThanksScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { items, quantities } = useBasket();
  const [cameWithNothing] = useState(items.length === 0);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<"waiting" | "opened" | "failed">("waiting");

  useEffect(() => {
    if (cameWithNothing) return;
    success();
    const timer = setTimeout(() => setReady(true), THANKS_ALONE_FOR);
    return () => clearTimeout(timer);
  }, [cameWithNothing]);

  if (cameWithNothing) return <Redirect href="/boutique" />;

  const send = async () => {
    try {
      await Linking.openURL(whatsappUrl(quantities));
      setState("opened");
    } catch {
      setState("failed");
    }
  };

  const startAgain = () => {
    router.dismissTo("/boutique");
    emptyBasket();
  };

  const branch = Math.min(width * 0.28, height * 0.13);
  const actions = 150 + insets.bottom;
  const textWidth = Math.min(width * 0.86, ((height - actions - branch * 0.9 - insets.top) * thanksArt.text.w) / thanksArt.text.h);

  return (
    <View
      className="flex-1 overflow-hidden"
      style={{ backgroundColor: paper.background }}
      onLayout={(e) => {
        const { layout } = e.nativeEvent;
        setSize({ width: layout.width, height: layout.height });
      }}
    >
      {focused ? <StatusBar style="dark" /> : null}
      {width > 0 ? (
        <>
          <Art art={thanksArt.topBranch} width={branch} style={{ position: "absolute", left: 0, top: insets.top }} />
          <View style={{ flex: 1, paddingTop: insets.top + branch * 0.35 }} className="items-center justify-center">
            <Art
              art={thanksArt.text}
              width={textWidth}
              label="Merci cher client, pour votre commande ! Nous prenons en charge vos achats dès maintenant et faisons au plus vite. Merci infiniment !"
            />
          </View>
          <View pointerEvents="none" className="items-end">
            <Art art={thanksArt.bottomBranch} width={branch} />
          </View>
          <View style={{ height: actions, paddingBottom: insets.bottom + 12 }} className="justify-end gap-inline px-margin">
            {ready ? (
              <Animated.View entering={FadeInDown.springify().dampingRatio(0.8).duration(500)}>
                {state === "failed" ? (
                  <Text style={{ color: paper.foreground }} className="pb-item text-center font-body text-[15px] leading-[21px]">
                    WhatsApp ne s'est pas ouvert. Écrivez-nous au {WHATSAPP_DISPLAY}.
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={send}
                  style={{ backgroundColor: paper.primary }}
                  className="min-h-[60px] items-center justify-center rounded-full px-item py-item active:opacity-80"
                >
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={{ color: paper.primaryForeground }}
                    className="text-center font-strong text-[16px] leading-[24px]"
                  >
                    Envoyer ma commande sur WhatsApp
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={state === "opened" ? startAgain : () => router.dismissTo("/boutique")}
                  className="mt-inline min-h-[44px] items-center justify-center active:opacity-60"
                >
                  <Text style={{ color: paper.foreground }} className="font-strong text-[15px] leading-[21px]">
                    {state === "opened" ? "Nouvelle commande" : "Modifier mon panier"}
                  </Text>
                </Pressable>
              </Animated.View>
            ) : null}
          </View>
        </>
      ) : null}
    </View>
  );
}
