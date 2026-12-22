import { DRIVER_APPLICATION_LABEL } from "@jajanin/domain";
import { useRouter } from "expo-router";
import { Bike, RotateCcw, ShoppingBag } from "lucide-react-native";
import { useState } from "react";
import { Image, Pressable, ScrollView, View } from "react-native";
import { tap } from "@/components/haptics";
import { Raised, ScreenHeader, Section } from "@/components/kit";
import { Button } from "@/components/ui/button";
import { Text } from "@/components/ui/text";
import { type Mode, PERSONAS, type PersonaName, useStore } from "@/data/store";
import { cn } from "@/lib/utils";
import { color } from "@/theme";

export default function Account() {
  const router = useRouter();
  const { db, me, persona, setPersona, mode, setMode, reset, showToast, version } = useStore();
  void version;
  const driver = db.driver(me.id);
  const isDriver = me.roles.includes("driver");
  const [confirm, setConfirm] = useState(false);

  function switchMode(m: Mode) {
    tap();
    setMode(m);
    router.replace(m === "driver" ? "/tugas" : "/");
  }

  function switchPersona(p: PersonaName) {
    tap();
    setPersona(p);
    router.replace("/");
  }

  return (
    <ScrollView contentContainerClassName="gap-6 pb-10">
      <ScreenHeader eyebrow={db.catalog().school.name} title="Akun" />
      <View className="px-4">
        <Raised className="flex-row items-center gap-3.5 p-4">
          <View className="bg-sun border-ink h-14 w-14 items-center justify-center rounded-full border-2">
            <Text className="font-display text-[20px]">{me.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</Text>
          </View>
          <View className="flex-1">
            <Text variant="heading">{me.name}</Text>
            <Text variant="small">
              {me.classOrTitle} · NIS {me.identifier}
            </Text>
          </View>
        </Raised>
      </View>

      {isDriver ? (
        <Section title="Pakai sebagai">
          <View className="flex-row gap-2.5">
            {([
              ["buyer", "Pembeli", ShoppingBag],
              ["driver", "Driver", Bike],
            ] as const).map(([m, label, Icon]) => (
              <Pressable
                key={m}
                accessibilityRole="radio"
                accessibilityState={{ selected: mode === m }}
                onPress={() => switchMode(m)}
                className={cn("min-h-[64px] flex-1 flex-row items-center gap-2.5 rounded-md border-2 px-3.5", mode === m ? "border-ink bg-accent" : "border-line bg-card")}
              >
                <Icon size={20} color={color.ink} strokeWidth={2.2} />
                <Text className="font-body-bold text-[16px]">{label}</Text>
              </Pressable>
            ))}
          </View>
          <Text variant="small">Tab bawah berganti sesuai peran. Ongkir dari antaran masuk ke dompet koin yang sama.</Text>
        </Section>
      ) : (
        <Section title="Jadi driver">
          <View className="border-ink bg-card gap-3 rounded-md border-2 p-3.5">
            {driver.application ? (
              <>
                <Text className="font-body-bold">{DRIVER_APPLICATION_LABEL[driver.application.status]}</Text>
                <Text variant="small">
                  {driver.application.status === "submitted"
                    ? "Pengajuanmu sedang ditinjau admin kantin. Kamu akan dapat kabar di sini."
                    : (driver.application.rejectReason ?? "Pengajuan sudah diproses.")}
                </Text>
              </>
            ) : (
              <>
                <Text className="font-body-semibold">Antar pesanan teman sekelas saat istirahat, dapat ongkir dalam koin.</Text>
                <Button variant="sun" icon={Bike} label="Ajukan jadi driver" onPress={() => router.push("/daftar-driver")} />
              </>
            )}
          </View>
        </Section>
      )}

      <Section title="Ganti akun demo">
        <View className="border-ink bg-card overflow-hidden rounded-md border-2">
          {PERSONAS.map((p, i) => {
            const u = db.findUser(p);
            return (
              <Pressable
                key={p}
                accessibilityRole="radio"
                accessibilityState={{ selected: p === persona }}
                onPress={() => switchPersona(p)}
                className={cn("min-h-[56px] flex-row items-center gap-3 px-3.5 py-2.5", i > 0 && "border-line border-t", p === persona && "bg-accent")}
              >
                <View className="flex-1">
                  <Text className="font-body-bold text-[15px]">{u.name}</Text>
                  <Text variant="small">
                    {u.classOrTitle} · {u.roles.includes("driver") ? "pembeli dan driver" : "pembeli"}
                  </Text>
                </View>
                {p === persona ? <Text className="font-body-semibold text-chili-deep text-[13px]">Dipakai</Text> : null}
              </Pressable>
            );
          })}
        </View>
      </Section>

      <Section title="Data di ponsel ini">
        {confirm ? (
          <View className="border-brick bg-card gap-3 rounded-md border-2 p-3.5">
            <Text className="font-body-semibold">Semua pesanan, isi ulang, dan antaran yang kamu buat di ponsel ini akan hilang. Data kembali ke pagi 21 Des.</Text>
            <View className="flex-row gap-2.5">
              <Button className="flex-1" variant="outline" label="Batal" onPress={() => setConfirm(false)} />
              <Button
                className="flex-1"
                variant="destructive"
                label="Ulangi dari awal"
                onPress={async () => {
                  await reset();
                  setConfirm(false);
                  router.replace("/");
                  showToast("Data kembali ke awal.");
                }}
              />
            </View>
          </View>
        ) : (
          <Button variant="outline" icon={RotateCcw} label="Ulangi data dari awal" onPress={() => setConfirm(true)} />
        )}
      </Section>

      <View className="items-center gap-2 px-4 pt-2">
        <View className="bg-ink rounded-sm p-2">
          <Image source={require("../../assets/scripta-logo.png")} style={{ width: 28, height: 28 }} resizeMode="contain" accessibilityLabel="SCRIPTA" />
        </View>
        <Text variant="small">Jajanin · Proyek SCRIPTA Team</Text>
      </View>
    </ScrollView>
  );
}
