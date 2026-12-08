import Colors from "@/shared/Colors";
import { HOSPITALS, TIMES } from "@/shared/models/data";
import { useDonationViewModel } from "@/features/donation/viewmodels/donationViewModel";
import { router, Stack } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

// next 5 days starting from tomorrow, as local "YYYY-MM-DD" dates
function nextFiveDays(): string[] {
  const days: string[] = [];
  for (let i = 1; i <= 5; i++) {
    const day = new Date();
    day.setDate(day.getDate() + i);
    const month = String(day.getMonth() + 1).padStart(2, "0");
    const date = String(day.getDate()).padStart(2, "0");
    days.push(`${day.getFullYear()}-${month}-${date}`);
  }
  return days;
}

const BLOOD_BANKS = HOSPITALS.filter((h) => h.hasBloodBank);

export default function BookAppointmentScreen() {
  const { bookAppointment, canDonate, message, saving } = useDonationViewModel();
  // worked out when the screen opens, so the days are never out of date
  const [dayOptions] = useState(nextFiveDays);
  const [hospitalId, setHospitalId] = useState(BLOOD_BANKS[0]?.id ?? "");
  const [day, setDay] = useState(dayOptions[0]);
  const [time, setTime] = useState(TIMES[0]);

  async function confirm() {
    // safety check in case the screen was opened from another page
    if (!canDonate) {
      Alert.alert("Not eligible", message);
      return;
    }
    if (!hospitalId) {
      Alert.alert("No blood bank", "Please choose a blood bank.");
      return;
    }
    const problem = await bookAppointment(hospitalId, day, time);
    if (problem) {
      Alert.alert("Booking failed", problem);
      return;
    }
    // only reached when the appointment was saved in Supabase
    Alert.alert("Booked", `Your appointment is on ${day} at ${time}.`);
    router.replace("/donations");
  }

  // this screen can also be opened from Hospital Details, so check eligibility here too
  if (!canDonate) {
    return (
      <ScrollView
        style={styles.screen}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 16, gap: 12 }}
      >
        <Stack.Screen options={{ headerBackTitle: "Back" }} />
        <Text style={styles.notEligibleTitle}>You can't book yet</Text>
        <Text style={styles.notEligibleText}>{message}</Text>
        <Pressable style={styles.button} onPress={() => router.replace("/donate")}>
          <Text style={styles.buttonText}>Back to Can I Donate?</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      // iOS: start the content below the see-through header instead of behind it
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 16, gap: 8 }}
    >
      {/* show "Back" instead of the folder name "(tabs)" next to the back arrow */}
      <Stack.Screen options={{ headerBackTitle: "Back" }} />
      <Text style={styles.label}>Blood bank</Text>
      <View style={styles.wrap}>
        {BLOOD_BANKS.map((h) => (
          <Pressable
            key={h.id}
            style={[styles.chip, hospitalId === h.id && styles.chipActive]}
            onPress={() => setHospitalId(h.id)}
          >
            <Text
              style={
                hospitalId === h.id ? styles.chipTextActive : styles.chipText
              }
            >
              {h.name}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Day</Text>
      <View style={styles.wrap}>
        {dayOptions.map((d) => (
          <Pressable
            key={d}
            style={[styles.chip, day === d && styles.chipActive]}
            onPress={() => setDay(d)}
          >
            <Text style={day === d ? styles.chipTextActive : styles.chipText}>
              {d}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Time</Text>
      <View style={styles.wrap}>
        {TIMES.map((t) => (
          <Pressable
            key={t}
            style={[styles.chip, time === t && styles.chipActive]}
            onPress={() => setTime(t)}
          >
            <Text style={time === t ? styles.chipTextActive : styles.chipText}>
              {t}
            </Text>
          </Pressable>
        ))}
      </View>

      <Pressable
        style={[styles.button, saving && { opacity: 0.6 }]}
        onPress={confirm}
        disabled={saving}
      >
        <Text style={styles.buttonText}>
          {saving ? "Saving..." : "Confirm Appointment"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  label: { fontWeight: "600", color: Colors.text, marginTop: 8 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: "600" },
  button: {
    backgroundColor: Colors.primary,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 16,
  },
  buttonText: { color: Colors.white, fontWeight: "bold", fontSize: 16 },
  notEligibleTitle: { fontSize: 22, fontWeight: "bold", color: Colors.text },
  notEligibleText: { fontSize: 15, color: Colors.text },
});
