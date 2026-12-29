import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef, useState } from "react";
import { BackHandler, Pressable, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { Art } from "@/components/boutique/Art";
import { BRAND } from "@/lib/commande";
import { impact, tick } from "@/lib/haptics";
import { project, rubberband, tempo, useReduceMotion } from "@/lib/motion";
import { paper } from "@/lib/theme";
import { chooseArt, welcomeArt } from "@/lib/visuels";

const BASKET_LEAVES_AFTER = 800;

/** Welcome and the choice of the basket: two pictures side by side that follow the finger. */
export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const reduceMotion = useReduceMotion();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [page, setPage] = useState(0);
  const leaving = useRef<ReturnType<typeof setTimeout> | null>(null);

  const offset = useSharedValue(0);
  const start = useSharedValue(0);
  const pageAtTouch = useSharedValue(0);
  const float = useSharedValue(0);
  const zoom = useSharedValue(1);

  const goTo = (next: number) => {
    tick();
    setPage(next);
    offset.value = withSpring(-next * width, { duration: tempo.screen, dampingRatio: 1 });
  };

  const takeBasket = () => {
    if (leaving.current) return;
    impact();
    cancelAnimation(float);
    zoom.value = withSequence(
      withTiming(0.92, { duration: 90 }),
      withSpring(1.14, { duration: 600, dampingRatio: 0.35 }),
    );
    leaving.current = setTimeout(() => router.push("/boutique"), BASKET_LEAVES_AFTER);
  };

  // Back from the shop, the basket is at rest and can be taken again.
  useFocusEffect(
    useCallback(
      () => () => {
        if (leaving.current) clearTimeout(leaving.current);
        leaving.current = null;
        zoom.value = 1;
      },
      [zoom],
    ),
  );

  // The welcome picture leans left once, showing which way to swipe.
  useEffect(() => {
    if (width === 0 || reduceMotion) return;
    offset.value = withDelay(
      1100,
      withSequence(
        withTiming(-36, { duration: 320, easing: Easing.out(Easing.cubic) }),
        withSpring(0, { duration: 700, dampingRatio: 0.5 }),
      ),
    );
  }, [width, reduceMotion, offset]);

  useEffect(() => {
    if (page === 0 || !focused || reduceMotion) return;
    float.value = withRepeat(withTiming(-7, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
    return () => {
      cancelAnimation(float);
      float.value = 0;
    };
  }, [page, focused, reduceMotion, float]);

  useEffect(() => {
    if (page === 0 || !focused) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      setPage(0);
      offset.value = withSpring(0, { duration: tempo.screen, dampingRatio: 1 });
      return true;
    });
    return () => back.remove();
  }, [page, focused, offset]);

  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    onActivate: () => {
      cancelAnimation(offset);
      start.value = offset.value;
      pageAtTouch.value = offset.value < -width / 2 ? 1 : 0;
    },
    onUpdate: (e) => {
      const raw = start.value + e.translationX;
      offset.value = raw > 0 ? rubberband(raw, width) : raw < -width ? -width + rubberband(raw + width, width) : raw;
    },
    onDeactivate: (e) => {
      const next = offset.value + project(e.velocityX) < -width / 2 ? 1 : 0;
      offset.value = withSpring(-next * width, { duration: tempo.screen, dampingRatio: 1, velocity: e.velocityX });
      scheduleOnRN(setPage, next);
      // The second picture says "Swipe" too: swiping on takes the basket.
      if (pageAtTouch.value === 1 && next === 1 && e.translationX < -48) scheduleOnRN(takeBasket);
    },
  });

  const track = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  const basketMove = useAnimatedStyle(() => ({ transform: [{ translateY: float.value }, { scale: zoom.value }] }));

  const scale = width / 864;
  const figureTop = height - welcomeArt.figure.h * scale;
  // The headline sits a little above the middle of the free paper, clear of the status bar.
  const headline = (artHeight: number, room: number) =>
    Math.max(insets.top + 16, (room - artHeight * scale) * 0.5);
  const basketWidth = chooseArt.basket.w * scale * 1.14;
  const basketHeight = (basketWidth * chooseArt.basket.h) / chooseArt.basket.w;
  const basketTop = figureTop + 252 * scale - basketHeight;
  const swipeSpot = { position: "absolute", right: 0, bottom: 60 * scale, width: 350 * scale, height: 150 * scale } as const;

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
        <GestureDetector gesture={pan}>
          <Animated.View style={[{ flex: 1, width: width * 2, flexDirection: "row" }, track]}>
            <View style={{ width }} aria-hidden={page !== 0}>
              <Art
                art={welcomeArt.title}
                width={width}
                label={`Welcome to ${BRAND}`}
                style={{ position: "absolute", top: headline(welcomeArt.title.h, figureTop) }}
              />
              <Art art={welcomeArt.figure} width={width} style={{ position: "absolute", bottom: 0 }} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Continuer vers le choix du panier"
                onPress={() => goTo(1)}
                style={swipeSpot}
              />
            </View>
            <View style={{ width }} aria-hidden={page !== 1}>
              <Art
                art={chooseArt.title}
                width={width}
                label="Prenez votre panier !!"
                style={{ position: "absolute", top: headline(chooseArt.title.h, basketTop) }}
              />
              <Art art={chooseArt.figure} width={width} style={{ position: "absolute", bottom: 0 }} />
              <Animated.View
                style={[
                  { position: "absolute", right: 6, top: basketTop, width: basketWidth, height: basketHeight },
                  basketMove,
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Prendre ce panier"
                  onPress={takeBasket}
                  style={{ flex: 1 }}
                >
                  <Art art={chooseArt.basket} width={basketWidth} />
                </Pressable>
              </Animated.View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Entrer dans la boutique"
                onPress={takeBasket}
                style={swipeSpot}
              />
            </View>
          </Animated.View>
        </GestureDetector>
      ) : null}
    </View>
  );
}
