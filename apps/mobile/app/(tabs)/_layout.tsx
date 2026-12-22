import { type BottomTabBarProps, Tabs } from "expo-router/tabs";
import { Bike, CircleUserRound, House, ReceiptText, Wallet, Coins } from "lucide-react-native";
import { Pressable, View } from "react-native";
import { Backdrop } from "@/components/backdrop";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tap } from "@/components/haptics";
import { ToastHost } from "@/components/kit";
import { Text } from "@/components/ui/text";
import { useStore } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

const TABS = {
  index: { label: "Beranda", icon: House },
  pesanan: { label: "Pesanan", icon: ReceiptText },
  dompet: { label: "Dompet", icon: Wallet },
  tugas: { label: "Tugas", icon: Bike },
  pendapatan: { label: "Pendapatan", icon: Coins },
  akun: { label: "Akun", icon: CircleUserRound },
} as const;
type TabName = keyof typeof TABS;

const BUYER_TABS: TabName[] = ["index", "pesanan", "dompet", "akun"];
const DRIVER_TABS: TabName[] = ["tugas", "pendapatan", "akun"];

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { mode, db, me, version } = useStore();
  void version;
  const bottom = Math.max(insets.bottom, 8);
  const names = mode === "driver" ? DRIVER_TABS : BUYER_TABS;
  const activeOrders = mode === "buyer" ? db.orders({ userId: me.id, role: "buyer" }, { buyerId: me.id }).filter((o) => !["completed", "rejected", "cancelled", "expired"].includes(o.status)).length : 0;

  return (
    <>
      <ToastHost bottom={64 + bottom + 10} />
      <View className="bg-card border-ink flex-row border-t-2" style={{ paddingBottom: bottom, height: 64 + bottom }}>
        {names.map((name) => {
          const index = state.routes.findIndex((r) => r.name === name);
          const route = state.routes[index]!;
          const focused = state.index === index;
          const { label, icon: Icon } = TABS[name];
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={label}
              onPress={() => {
                tap();
                if (!focused) navigateToTab(route.key);
              }}
              className="flex-1 items-center justify-center gap-1 pt-1"
            >
              <View className={cn("h-8 w-14 items-center justify-center rounded-sm border-2", focused ? "bg-sun border-ink" : "border-transparent")}>
                <Icon size={22} color={focused ? color.ink : color.faint} strokeWidth={focused ? 2.3 : 1.9} />
                {name === "pesanan" && activeOrders > 0 ? (
                  <View className="bg-chili border-ink absolute -right-1 -top-1.5 min-w-[18px] items-center rounded-xs border-[1.5px] px-1">
                    <Text className="font-body-bold text-ink text-[11px] leading-[15px]">{activeOrders}</Text>
                  </View>
                ) : null}
              </View>
              <Text className={cn("text-[11.5px] leading-[14px]", focused ? "font-body-bold text-ink" : "font-body-medium text-muted-foreground")}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-background flex-1">
      <Backdrop />
      <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: "transparent" } }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="pesanan" />
        <Tabs.Screen name="dompet" />
        <Tabs.Screen name="tugas" />
        <Tabs.Screen name="pendapatan" />
        <Tabs.Screen name="akun" />
      </Tabs>
      <View pointerEvents="none" className="bg-background absolute left-0 right-0 top-0" style={{ height: insets.top }} />
    </View>
  );
}
