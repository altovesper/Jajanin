import { LEDGER_KIND_LABEL, TOPUP_STATUS_LABEL, formatCoins, formatCoinsSigned, formatDate } from "@jajanin/domain";
import { useRouter } from "expo-router";
import { Plus } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { Raised, ScreenHeader, Section } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { DEMO_DAY, useStore, wibClock } from "@/data/store";
import { cn } from "@/lib/utils";

export default function WalletScreen() {
  const router = useRouter();
  const { db, me, version } = useStore();
  void version;
  const balance = db.balance("user", me.id);
  const lines = db.ledger("user", me.id, 40);
  const pending = db.topups(me.id).filter((t) => t.status === "awaiting_payment" || t.status === "pending_review");
  const held = db
    .orders({ userId: me.id, role: "buyer" }, { buyerId: me.id, statuses: ["paid", "accepted", "preparing", "ready", "awaiting_driver", "picked_up", "arrived"] })
    .reduce((a, o) => a + o.subtotalCoins + o.deliveryFeeCoins, 0);

  // Name the order a ledger line belongs to; the stored memo repeats the kind.
  const orderById = new Map(
    [
      ...db.orders({ userId: me.id, role: "buyer" }, { buyerId: me.id }),
      ...(me.roles.includes("driver") ? db.orders({ userId: me.id, role: "driver" }, { driverId: me.id }) : []),
    ].map((o) => [o.id, o]),
  );
  const boothName = new Map(db.catalog().booths.map((b) => [b.id, b.name]));
  const detail = (l: (typeof lines)[number]) => {
    const o = l.refType === "order" && l.refId ? orderById.get(l.refId) : undefined;
    return o ? `#${o.pickupCode} · ${boothName.get(o.boothId) ?? ""}` : l.memo;
  };

  return (
    <ScrollView contentContainerClassName="gap-6 pb-10">
      <ScreenHeader eyebrow="1 koin = Rp1.000" title="Dompet" />
      <View className="px-4">
        <Raised tone="sun" className="gap-3 p-4">
          <View>
            <Text variant="label" className="text-ink">
              Saldo bisa dipakai
            </Text>
            <Text className="font-display-heavy text-[40px] leading-[46px]">{formatCoins(balance)}</Text>
            {held ? <Text className="text-ink-soft text-[14px]">{formatCoins(held)} sedang ditahan untuk pesanan berjalan</Text> : null}
          </View>
          <Button variant="outline" icon={Plus} label="Isi ulang koin" onPress={() => router.push("/isi-ulang")} />
        </Raised>
      </View>

      {pending.length ? (
        <Section title="Isi ulang">
          {pending.map((t) => (
            <View key={t.id} className="border-ink bg-card flex-row items-center justify-between rounded-md border-2 px-3.5 py-3">
              <View>
                <Text className="font-body-bold">{formatCoins(t.amountCoins)}</Text>
                <Text variant="small">
                  {t.referenceCode} · {TOPUP_STATUS_LABEL[t.status]}
                </Text>
              </View>
              {t.status === "awaiting_payment" ? <Button size="sm" variant="sun" label="Lanjutkan" onPress={() => router.push({ pathname: "/isi-ulang", params: { id: t.id } })} /> : null}
            </View>
          ))}
        </Section>
      ) : null}

      <Section title="Buku besar" aside="Setiap koin tercatat">
        <View className="border-ink bg-card overflow-hidden rounded-md border-2">
          {lines.map((l, i) => (
            <View key={`${l.transactionId}-${i}`} className={cn("min-h-[56px] flex-row items-center gap-3 px-3.5 py-2.5", i > 0 && "border-line border-t")}>
              <View className="flex-1">
                <Text className="font-body-semibold text-[15px] leading-5">{LEDGER_KIND_LABEL[l.kind]}</Text>
                <Text variant="small" numberOfLines={1}>
                  {l.at.slice(0, 10) === DEMO_DAY ? `Hari ini ${wibClock(l.at)}` : formatDate(l.at.slice(0, 10))} · {detail(l)}
                </Text>
              </View>
              <Text className={cn("font-display text-[16px]", l.amountCoins > 0 ? "text-leaf-deep" : "text-ink")}>{formatCoinsSigned(l.amountCoins)}</Text>
            </View>
          ))}
        </View>
        <Text variant="small">Saldo tidak pernah diedit. Ia dihitung dari baris-baris di atas, dan koin pesanan yang batal selalu dikembalikan sebagai baris baru.</Text>
      </Section>
    </ScrollView>
  );
}
