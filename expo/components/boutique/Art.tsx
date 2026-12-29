import { Image } from "expo-image";
import { View, type StyleProp, type ViewStyle } from "react-native";

type ArtProps = {
  art: { source: number; w: number; h: number };
  width: number;
  /** What the picture says, for a screen reader; without it the picture is decoration. */
  label?: string;
  style?: StyleProp<ViewStyle>;
};

/** A piece of the brand artwork at its own proportions; touches go through it. */
export function Art({ art, width, label, style }: ArtProps) {
  return (
    <View
      pointerEvents="none"
      accessible={Boolean(label)}
      accessibilityRole={label ? "image" : undefined}
      accessibilityLabel={label}
      style={[{ width, height: (width * art.h) / art.w }, style]}
    >
      <Image source={art.source} style={{ width: "100%", height: "100%" }} contentFit="contain" />
    </View>
  );
}
