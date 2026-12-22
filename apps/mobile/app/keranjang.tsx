import { canOrderFor, checkoutProblems, deliveryFee, describeProblem, formatCoins, slotState, splitCart } from "@jajanin/domain";
import { useRouter } from "expo-router";
import { Footprints, MapPin, Minus, Plus, ShoppingBag } from "lucide-react-native";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { tap, warn } from "@/components/haptics";
import { BoothMark, EmptyState, Section, SheetHeader, useClose } from "@/components/kit";
import { SlideToPay } from "@/components/slide";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { cartGroups, loadFor } from "@/data/selectors";
import { NOW_MINUTES, nowIso, useStore } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

export default function Cart() {
  const router = useRouter();
  const close = useClose();
  const insets = useSafeAreaInsets();
  const { db, me, cart, setQty, clearCart, run, showToast, version } = useStore();
  void version;
  const catalog = db.catalog();
  const groups = cartGroups(db, cart);
  const open = catalog.slots.filter((s) => canOrderFor(s, NOW_MINUTES));
  const [slotId, setSlotId] = useState(open[0]?.id ?? catalog.slots[0]!.id);
  const [delivery, setDelivery] = useState(false);
  const home = catalog.points.find((p) => p.name.includes(me.classOrTitle)) ?? catalog.points[0]!;
  const [pointId, setPointId] = useState(home.id);
  const [pickPoint, setPickPoint] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const balance = db.balance("user", me.id);
  const subtotal = groups.reduce((a, g) => a + g.subtotal, 0);
  const fees = delivery ? groups.reduce((a, g) => a + deliveryFee(g.subtotal), 0) : 0;
  const total = subtotal + fees;
  const slot = catalog.slots.find((s) => s.id === slotId)!;

  const problems = useMemo(() => {
    const lines = groups.flatMap((g) => g.lines.map((l) => ({ menuItemId: l.id, boothId: g.boothId, name: l.name, priceCoins: l.priceCoins, qty: l.qty })));
    return checkoutProblems({
      plan: splitCart(lines, delivery ? "delivery" : "pickup"),
      slot,
      now: NOW_MINUTES,
      fulfillment: delivery ? "delivery" : "pickup",
      deliveryPointId: delivery ? pointId : null,
      balanceCoins: balance,
      load: (boothId) => {
        const l = loadFor(db, boothId, slotId);
        return { active: l.active, max: l.max };
      },
    });
  }, [groups, delivery, slot, pointId, balance, db, slotId]);

  const boothName = (id: string) => catalog.booths.find((b) => b.id === id)?.name ?? "Booth";

  function pay() {
    setError(null);
    const r = run({
      t: "checkout",
      buyerId: me.id,
      lines: groups.flatMap((g) => g.lines.map((l) => ({ menuItemId: l.id, qty: l.qty }))),
      breakSlotId: slotId,
      fulfillment: delivery ? "delivery" : "pickup",
      deliveryPointId: delivery ? pointId : null,
      at: nowIso(),
    });
    if (!r.ok) {
      warn();
      setError(r.problems ? r.problems.map((p) => describeProblem(p, boothName)).join(" ") : r.message);
      return;
    }
    const ids = (r.value as { orderIds: string[] }).orderIds;
    clearCart();
    showToast(`${formatCoins(total)} ditahan. ${ids.length > 1 ? `${ids.length} pesanan dikirim ke booth.` : "Pesanan dikirim ke booth."}`);
    if (router.canDismiss()) router.dismissAll();
    router.push({ pathname: "/pesanan/[id]", params: { id: ids[0]! } });
  }

  if (groups.length === 0) {
    return (
      <View className="bg-background flex-1">
        <SheetHeader eyebrow="Keranjang" title="Masih kosong" onClose={close} />
        <View className="p-4">
          <EmptyState icon={ShoppingBag} title="Belum ada menu" body="Pilih booth di Beranda, lalu tekan tanda tambah di menu yang kamu mau." action={<Button variant="outline" label="Lihat booth" onPress={close} />} />
        </View>
      </View>
    );
  }

  return (
    <View className="bg-background flex-1">
      <SheetHeader eyebrow="Keranjang" title={`${groups.length} booth, ${groups.length} pesanan`} onClose={close} />
      <ScrollView contentContainerClassName="gap-6 py-4" contentContainerStyle={{ paddingBottom: 200 }}>
        <Section title="Isi keranjang" aside="Satu pesanan per booth">
          {groups.map((g) => {
            const load = loadFor(db, g.boothId, slotId);
            return (
              <View key={g.boothId} className="border-ink bg-card gap-2 rounded-md border-2 p-3">
                <View className="flex-row items-center gap-2.5">
                  <BoothMark icon={g.booth.icon} kind={g.booth.kind} size={34} />
                  <Text className="font-body-bold flex-1 text-[15px]" numberOfLines={1}>
                    {g.booth.name}
                  </Text>
                  <Text className={cn("text-[12px]", load.level === "full" ? "font-body-bold text-brick" : "text-muted-foreground")}>{load.label}</Text>
                </View>
                {g.lines.map((l) => (
                  <View key={l.id} className="flex-row items-center gap-2">
                    <Text className="flex-1 text-[14.5px]" numberOfLines={1}>
                      {l.name}
                    </Text>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Kurangi ${l.name}`} onPress={() => { tap(); setQty(l.id, l.qty - 1); }} className="border-ink h-9 w-9 items-center justify-center rounded-sm border-2">
                      <Minus size={16} color={color.ink} strokeWidth={2.5} />
                    </Pressable>
                    <Text className="font-display w-5 text-center">{l.qty}</Text>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Tambah ${l.name}`} onPress={() => { tap(); setQty(l.id, l.qty + 1); }} className="border-ink bg-sun h-9 w-9 items-center justify-center rounded-sm border-2">
                      <Plus size={16} color={color.ink} strokeWidth={2.5} />
                    </Pressable>
                    <Text className="w-16 text-right text-[14.5px]">{formatCoins(l.priceCoins * l.qty)}</Text>
                  </View>
                ))}
              </View>
            );
          })}
        </Section>

        <Section title="Untuk istirahat">
          <View className="flex-row gap-2.5">
            {catalog.slots.map((s) => {
              const can = canOrderFor(s, NOW_MINUTES);
              const st = slotState(s, NOW_MINUTES);
              const on = s.id === slotId;
              return (
                <Pressable
                  key={s.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on, disabled: !can }}
                  disabled={!can}
                  onPress={() => { tap(); setSlotId(s.id); }}
                  className={cn("flex-1 rounded-md border-2 px-3 py-2.5", on ? "border-ink bg-accent" : "border-line bg-card", !can && "opacity-50")}
                >
                  <Text className="font-body-bold text-[15px]">{s.name}</Text>
                  <Text variant="small">{can ? `${st.headline} · ${st.detail}` : st.headline}</Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="Cara ambil">
          <View className="flex-row gap-2.5">
            {[
              { on: !delivery, icon: Footprints, title: "Ambil sendiri", note: "Tunjukkan kode ambil", set: () => setDelivery(false) },
              { on: delivery, icon: MapPin, title: "Antar ke kelas", note: `+${formatCoins(groups.reduce((a, g) => a + deliveryFee(g.subtotal), 0))} ongkir`, set: () => setDelivery(true) },
            ].map((o) => (
              <Pressable
                key={o.title}
                accessibilityRole="radio"
                accessibilityState={{ selected: o.on }}
                onPress={() => { tap(); o.set(); }}
                className={cn("flex-1 gap-1 rounded-md border-2 px-3 py-2.5", o.on ? "border-ink bg-accent" : "border-line bg-card")}
              >
                <o.icon size={19} color={color.ink} strokeWidth={2.2} />
                <Text className="font-body-bold text-[15px]">{o.title}</Text>
                <Text variant="small">{o.note}</Text>
              </Pressable>
            ))}
          </View>
          {delivery ? (
            <View className="border-ink bg-card rounded-md border-2">
              <Pressable accessibilityRole="button" onPress={() => { tap(); setPickPoint(!pickPoint); }} className="flex-row items-center justify-between px-3.5 py-3">
                <View>
                  <Text variant="label">Titik antar</Text>
                  <Text className="font-body-bold text-[15.5px]">{catalog.points.find((p) => p.id === pointId)?.name}</Text>
                </View>
                <Text className="font-body-semibold text-chili-deep">{pickPoint ? "Tutup" : "Ganti"}</Text>
              </Pressable>
              {pickPoint
                ? catalog.points.map((p) => (
                    <Pressable
                      key={p.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: p.id === pointId }}
                      onPress={() => { tap(); setPointId(p.id); setPickPoint(false); }}
                      className={cn("border-line min-h-11 flex-row items-center justify-between border-t px-3.5 py-2.5", p.id === pointId && "bg-accent")}
                    >
                      <Text className="text-[15px]">{p.name}</Text>
                      <Text variant="small">{p.zone}</Text>
                    </Pressable>
                  ))
                : null}
            </View>
          ) : null}
        </Section>
      </ScrollView>

      <View className="bg-card border-ink absolute bottom-0 left-0 right-0 gap-3 border-t-2 px-4 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 14) }}>
        <View className="flex-row items-baseline justify-between">
          <Text variant="muted">
            Koinmu {formatCoins(balance)}
            {fees ? ` · ongkir ${formatCoins(fees)}` : ""}
          </Text>
          <Text className="font-display-heavy text-[24px]">{formatCoins(total)}</Text>
        </View>
        {error || problems.length ? (
          <Text className="font-body-medium text-brick text-[13.5px] leading-[18px]" accessibilityLiveRegion="polite">
            {error ?? problems.map((p) => describeProblem(p, boothName)).join(" ")}
          </Text>
        ) : null}
        {problems.some((p) => p.kind === "insufficient") ? (
          <Button variant="sun" label="Isi ulang koin" onPress={() => router.push("/isi-ulang")} />
        ) : (
          <SlideToPay label={`Geser untuk bayar ${formatCoins(total)}`} disabled={problems.length > 0} onConfirm={pay} />
        )}
      </View>
    </View>
  );
}
