import { formatCoins, formatCoinsSigned, formatDate, formatRupiah } from "@jajanin/domain";
import { Coins } from "lucide-react-native";
import { ScrollView, View } from "react-native";
import { EmptyState, Raised, ScreenHeader, Section } from "@/components/kit";
import { Text } from "@/components/ui/text";
import { DEMO_DAY, useStore, wibClock } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

export default function Earnings() {
  const { db, me, version } = useStore();
  void version;
  const fees = db.ledger("user", me.id, 500).filter((l) => l.kind === "order_settle" && l.amountCoins > 0);
  const today = fees.filter((l) => l.at.slice(0, 10) === DEMO_DAY);
  const days = new Map<string, number>();
  for (const l of fees) days.set(l.at.slice(0, 10), (days.get(l.at.slice(0, 10)) ?? 0) + l.amountCoins);
  const week = [...days.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-7);
  const weekTotal = week.reduce((a, [, v]) => a + v, 0);
  const peak = Math.max(1, ...week.map(([, v]) => v));

  return (
    <ScrollView contentContainerClassName="gap-6 pb-10">
      <ScreenHeader eyebrow="Ongkir masuk ke dompet koinmu" title="Pendapatan" />
      <View className="flex-row gap-3 px-4">
        <Raised tone="sun" style={{ flex: 1 }} className="gap-0.5 p-3.5">
          <Text variant="label" className="text-ink">
            Hari ini
          </Text>
          <Text className="font-display-heavy text-[30px] leading-9">{formatCoins(today.reduce((a, l) => a + l.amountCoins, 0))}</Text>
          <Text variant="small" className="text-ink-soft">
            {today.length} antaran
          </Text>
        </Raised>
        <Raised style={{ flex: 1 }} className="gap-0.5 p-3.5">
          <Text variant="label">7 hari</Text>
          <Text className="font-display-heavy text-[30px] leading-9">{formatCoins(weekTotal)}</Text>
          <Text variant="small">{formatRupiah(weekTotal * 1000)}</Text>
        </Raised>
      </View>

      {week.length ? (
        <Section title="Per hari">
          <View className="border-ink bg-card h-40 flex-row items-end gap-2 rounded-md border-2 px-3 pb-2 pt-4">
            {week.map(([d, v]) => (
              <View key={d} className="flex-1 items-center gap-1">
                <Text className="text-[11px] leading-3">{v}</Text>
                <View className="border-ink w-full rounded-t-xs border-2" style={{ height: Math.max(6, (v / peak) * 84), backgroundColor: d === DEMO_DAY ? color.sun : color.chiliSoft }} />
                <Text variant="small" className="text-[11px]">
                  {formatDate(d).split(" ").slice(0, 2).join(" ")}
                </Text>
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      <Section title="Riwayat ongkir">
        {fees.length === 0 ? (
          <EmptyState icon={Coins} title="Belum ada ongkir" body="Selesaikan antaran pertamamu dan ongkirnya tercatat di sini." />
        ) : (
          <View className="border-ink bg-card overflow-hidden rounded-md border-2">
            {fees.slice(0, 20).map((l, i) => (
              <View key={`${l.transactionId}-${i}`} className={cn("min-h-[52px] flex-row items-center px-3.5 py-2.5", i > 0 && "border-line border-t")}>
                <View className="flex-1">
                  <Text className="font-body-semibold text-[15px]">Antaran selesai</Text>
                  <Text variant="small">{l.at.slice(0, 10) === DEMO_DAY ? `Hari ini ${wibClock(l.at)}` : formatDate(l.at.slice(0, 10))}</Text>
                </View>
                <Text className="font-display text-leaf-deep text-[16px]">{formatCoinsSigned(l.amountCoins)}</Text>
              </View>
            ))}
          </View>
        )}
      </Section>
    </ScrollView>
  );
}
