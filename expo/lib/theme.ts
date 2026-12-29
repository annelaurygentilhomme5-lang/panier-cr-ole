import { DarkTheme, DefaultTheme, type Theme } from "expo-router";
import { colorScheme, useColorScheme } from "nativewind";
import { type ColorValue, DynamicColorIOS, Platform, StyleSheet } from "react-native";

export { innerRadius, radius } from "./radius";

// Spacing steps in pt; the same names as the Tailwind spacing tokens.
export const space = { inline: 4, stack: 8, item: 12, inset: 16, margin: 20, group: 32, pause: 48, hero: 96 } as const;

// One device pixel: the width of every separator line (`border-hairline`, `h-hairline` in classes).
export const hairline = StyleSheet.hairlineWidth;

// Idea: one shelf, one basket, and everything you touch drops into it.
// Hex mirror of the RGB channels in global.css — change a token in both places.
export const palette = {
  light: {
    background: "#f8f0e4",
    foreground: "#4a231f",
    card: "#ffffff",
    cardForeground: "#4a231f",
    primary: "#4a231f",
    primaryForeground: "#f8f0e4",
    secondary: "#ecdfd0",
    secondaryForeground: "#4a231f",
    muted: "#ecdfd0",
    mutedForeground: "#7a5650",
    destructive: "#b3261e",
    destructiveForeground: "#ffffff",
    border: "#e6d7c7",
    input: "#ecdfd0",
    accent: "#a4502f",
    accentForeground: "#ffffff",
    rail: "#d8a582",
  },
  dark: {
    background: "#241412",
    foreground: "#f8f0e4",
    card: "#3a2522",
    cardForeground: "#f8f0e4",
    primary: "#e2a981",
    primaryForeground: "#2a1512",
    secondary: "#46302b",
    secondaryForeground: "#f8f0e4",
    muted: "#46302b",
    mutedForeground: "#cdb5a4",
    destructive: "#ff8a7a",
    destructiveForeground: "#2a1512",
    border: "#4f3832",
    input: "#46302b",
    accent: "#ee9d78",
    accentForeground: "#2a1512",
    rail: "#6a4334",
  },
} as const;

// Ground of the brand illustrations: their screens keep it in both appearances, so the drawings have no visible edge.
export const paper = palette.light;

export type ColorScheme = keyof typeof palette;
export type ThemeColors = (typeof palette)[ColorScheme];

// NativeWind's store is what `dark:` utilities read, so hook colors and utilities cannot disagree.
export function useAppColorScheme(): ColorScheme {
  return useColorScheme().colorScheme === "dark" ? "dark" : "light";
}

export function useThemeColors(): ThemeColors {
  return palette[useAppColorScheme()];
}

/**
 * A color with a light and a dark value, for style props on every platform (`DynamicColorIOS` throws on Android).
 *
 * iOS swaps it natively when the appearance changes. Android and web return the value for the scheme at the time
 * of the call, so call it while rendering a component that re-renders on a scheme change (one using `useThemeColors`).
 */
export function dynamicColor(light: string, dark: string): ColorValue {
  if (Platform.OS === "ios") return DynamicColorIOS({ light, dark });
  return colorScheme.get() === "dark" ? dark : light;
}

function navigationTheme(scheme: ColorScheme, base: Theme): Theme {
  const colors = palette[scheme];
  return {
    ...base,
    colors: {
      primary: colors.primary,
      background: colors.background,
      card: colors.card,
      text: colors.foreground,
      border: colors.border,
      notification: colors.destructive,
    },
  };
}

export const navigationThemes: Record<ColorScheme, Theme> = {
  light: navigationTheme("light", DefaultTheme),
  dark: navigationTheme("dark", DarkTheme),
};
