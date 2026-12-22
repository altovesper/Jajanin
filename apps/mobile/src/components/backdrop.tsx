import { View } from "react-native";
import { SvgXml } from "react-native-svg";

// Same canteen doodle tile as the web background (apps/web/public/pattern.svg),
// so long sessions on cream are not a flat wall.
const TILE = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"420\" height=\"420\" viewBox=\"0 0 420 420\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g stroke=\"#141F38\" stroke-opacity=\".085\" stroke-width=\"1.8\"><g transform=\"translate(34 46) rotate(-8)\"><path d=\"M0 18h40c0 10-8 16-20 16S0 28 0 18z\"/><path d=\"M6 18c0-8 6-12 14-12s14 4 14 12\"/><path d=\"M13 4c-2-2 2-4 0-6M21 3c-2-2 2-4 0-6M29 4c-2-2 2-4 0-6\"/></g><g transform=\"translate(318 116) rotate(7)\"><path d=\"M0 10h28l-3 36H3z\"/><path d=\"M2 22h24\"/><path d=\"M17 10l6-14h8\"/></g><g transform=\"translate(46 262) rotate(-28)\"><path d=\"M0 0h70\"/><rect x=\"10\" y=\"-6\" width=\"12\" height=\"12\" rx=\"3\"/><rect x=\"26\" y=\"-6\" width=\"12\" height=\"12\" rx=\"3\"/><rect x=\"42\" y=\"-6\" width=\"12\" height=\"12\" rx=\"3\"/></g><g transform=\"translate(236 300) rotate(-6)\"><path d=\"M0 10l6 30h30l6-30z\"/><path d=\"M-2 10h46\"/><path d=\"M12 10l3-10M30 10l-3-10\"/></g><g transform=\"translate(150 150)\"><circle cx=\"0\" cy=\"0\" r=\"13\"/><circle cx=\"0\" cy=\"0\" r=\"7\"/></g><g transform=\"translate(372 330) rotate(18)\"><ellipse cx=\"0\" cy=\"0\" rx=\"6\" ry=\"9\"/><path d=\"M0 9v34\"/><path d=\"M16 -8v14c0 4 6 4 6 0v-14M19 6v37\"/></g></g><g stroke-width=\"2\"><g transform=\"translate(196 34) rotate(24)\" stroke=\"#E4572E\" stroke-opacity=\".32\"><path d=\"M0 0c10 0 16 8 14 20-2 10-10 16-20 18 6-6 9-13 8-22C2 9 1 4 0 0z\"/><path d=\"M0 0c-2-4 0-8 4-9\"/></g><g transform=\"translate(296 222)\" stroke=\"#E0A800\" stroke-opacity=\".55\"><path d=\"M0 -11v22M-11 0h22M-6 -6l12 12M6 -6l-12 12\" stroke-width=\"1.6\"/></g><g transform=\"translate(104 370)\" stroke=\"#E0A800\" stroke-opacity=\".5\"><path d=\"M0 -8v16M-8 0h16\"/></g><g transform=\"translate(120 330) rotate(-12)\"><path d=\"M-18 2c-2-12 10-18 18-14 8-6 22 2 18 12 6 8-4 18-16 14-10 6-24-2-20-12z\" stroke=\"#141F38\" stroke-opacity=\".085\" stroke-width=\"1.8\"/><circle cx=\"0\" cy=\"2\" r=\"6\" stroke=\"#E0A800\" stroke-opacity=\".6\"/></g><path d=\"M360 34c-6 4 6 8 0 12s6 8 0 12\" stroke=\"#E4572E\" stroke-opacity=\".28\"/><path d=\"M18 160c4-6 8 6 12 0s8 6 12 0\" stroke=\"#1F8FB0\" stroke-opacity=\".28\"/></g></svg>";
const SIZE = 320;

/** Faint doodles behind a screen. Put it first inside a flex-1 parent. */
export function Backdrop() {
  return (
    <View pointerEvents="none" className="absolute inset-0 flex-row flex-wrap overflow-hidden" aria-hidden>
      {Array.from({ length: 8 }, (_, i) => (
        <View key={i} style={{ width: SIZE, height: SIZE }}>
          <SvgXml xml={TILE} width={SIZE} height={SIZE} />
        </View>
      ))}
    </View>
  );
}
