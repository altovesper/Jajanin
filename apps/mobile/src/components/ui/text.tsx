import { Slot } from "@rn-primitives/slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { Platform, Text as RNText, type Role } from "react-native";
import { cn } from "@/lib/utils";

// From React Native Reusables (text.tsx). Variants are Jajanin's type scale:
// Bricolage Grotesque for titles and prices, Hanken Grotesk for reading,
// Plex Mono for codes and eyebrows. Custom fonts carry their weight in the
// family name, so no font-weight utilities here.
const textVariants = cva(cn("font-body text-foreground text-base leading-6", Platform.select({ web: "select-text" })), {
  variants: {
    variant: {
      default: "",
      largeTitle: "font-display-heavy text-[30px] leading-[34px] tracking-tight",
      title: "font-display text-[22px] leading-7 tracking-tight",
      heading: "font-display text-[18px] leading-6",
      strong: "font-body-semibold text-base leading-6",
      muted: "text-muted-foreground text-[15px] leading-[22px]",
      small: "text-muted-foreground text-[13px] leading-[18px]",
      eyebrow: "font-mono-medium text-chili-deep text-[11px] leading-4 uppercase tracking-[1.2px]",
      label: "font-mono text-muted-foreground text-[11px] leading-4 uppercase tracking-[1px]",
      code: "font-mono-medium text-foreground text-[15px] leading-5 tracking-[2px]",
      figure: "font-display text-foreground text-base leading-6",
    },
  },
  defaultVariants: { variant: "default" },
});

type TextVariantProps = VariantProps<typeof textVariants>;
type TextVariant = NonNullable<TextVariantProps["variant"]>;

const ROLE: Partial<Record<TextVariant, Role>> = { largeTitle: "heading", title: "heading", heading: "heading" };

const TextClassContext = React.createContext<string | undefined>(undefined);

function Text({
  className,
  asChild = false,
  variant = "default",
  style,
  ...props
}: React.ComponentProps<typeof RNText> & TextVariantProps & { asChild?: boolean }) {
  const textClass = React.useContext(TextClassContext);
  const Component = asChild ? Slot : RNText;
  return (
    <Component
      className={cn(textVariants({ variant }), textClass, className)}
      role={variant ? ROLE[variant] : undefined}
      {...props}
      style={[{ fontVariant: ["tabular-nums"] }, style]}
    />
  );
}

export { Text, TextClassContext, textVariants };
