import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentType } from "react";
import { Platform, Pressable, View } from "react-native";
import { tap } from "@/components/haptics";
import { Text, TextClassContext } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

// From React Native Reusables (button.tsx). Changes for Jajanin: 2 px ink
// border with the hard offset shadow behind it (the shadow collapses when
// pressed, like the web buttons), chili with ink text for the main action,
// 48 and 56 pt targets, haptic on press, optional leading icon.
const buttonVariants = cva(
  cn(
    "shrink-0 flex-row items-center justify-center gap-2 rounded-sm border-2 border-ink",
    Platform.select({ web: "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50" }),
  ),
  {
    variants: {
      variant: {
        default: "bg-chili",
        sun: "bg-sun",
        go: "bg-leaf",
        outline: "bg-card",
        destructive: "bg-card border-brick",
        ghost: "border-transparent bg-transparent",
      },
      size: {
        default: "h-12 px-4",
        lg: "h-14 px-5",
        sm: "h-10 px-3",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

const buttonTextVariants = cva("font-body-bold text-[16px] leading-5", {
  variants: {
    variant: {
      default: "text-ink",
      sun: "text-ink",
      go: "text-white",
      outline: "text-ink",
      destructive: "text-brick",
      ghost: "text-chili-deep",
    },
    size: { default: "", lg: "text-[17px]", sm: "text-[15px]", icon: "" },
  },
  defaultVariants: { variant: "default", size: "default" },
});

const ICON_COLOR = {
  default: color.ink,
  sun: color.ink,
  go: color.white,
  outline: color.ink,
  destructive: color.brick,
  ghost: color.chiliDeep,
} as const;

const SHADOW = { default: 3, sun: 3, go: 3, outline: 0, destructive: 0, ghost: 0 } as const;

type IconType = ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;

type ButtonProps = Omit<React.ComponentProps<typeof Pressable>, "children"> &
  VariantProps<typeof buttonVariants> & { label?: string; icon?: IconType; children?: React.ReactNode };

function Button({ className, variant, size, label, icon: Icon, children, onPress, disabled, ...props }: ButtonProps) {
  const v = variant ?? "default";
  const offset = disabled ? 0 : SHADOW[v];
  return (
    <TextClassContext.Provider value={buttonTextVariants({ variant, size })}>
      <View className={cn("relative", className)} style={{ marginRight: offset, marginBottom: offset }}>
        {offset ? <View className="bg-ink absolute rounded-sm" style={{ left: offset, top: offset, right: -offset, bottom: -offset }} /> : null}
        <Pressable
          className={cn(disabled && "opacity-45", buttonVariants({ variant, size }))}
          style={({ pressed }) => (pressed && offset ? { transform: [{ translateX: offset }, { translateY: offset }] } : undefined)}
          role="button"
          accessibilityRole="button"
          accessibilityState={{ disabled: !!disabled }}
          disabled={disabled}
          onPress={(e) => {
            tap();
            onPress?.(e);
          }}
          {...props}
        >
          {Icon ? <Icon size={size === "sm" ? 17 : 19} color={ICON_COLOR[v]} strokeWidth={2.2} /> : null}
          {label ? <Text numberOfLines={1}>{label}</Text> : children}
        </Pressable>
      </View>
    </TextClassContext.Provider>
  );
}

export { Button, buttonTextVariants, buttonVariants };
export type { ButtonProps };
