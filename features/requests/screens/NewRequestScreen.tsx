import { useRequestsViewModel } from "@/features/requests/viewmodels/requestsViewModel";
import Colors from "@/shared/Colors";
import { BLOOD_TYPES, HOSPITALS } from "@/shared/models/data";
import { BloodType } from "@/shared/models/types";
import { router } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

export default function NewRequestScreen() {
  const { addRequest } = useRequestsViewModel();
  const [bloodType, setBloodType] = useState<BloodType>("O+");
  const [hospitalId, setHospitalId] = useState(HOSPITALS[0].id);
  const [units, setUnits] = useState("1");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [urgent, setUrgent] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function save() {
    // 1. validation
    const count = Number(units);
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      setError("Units must be a whole number from 1 to 10.");
      return;
    }
    if (!/^01[0-9]{9}$/.test(phone)) {
      setError("Enter a valid phone number (11 digits starting with 01).");
      return;
    }

    // 2. save to Supabase
    setError("");
    setSaving(true);
    try {
      await addRequest({
        bloodType,
        units: count,
        hospitalId,
        phone,
        urgent,
        note: note.trim(),
        date: new Date().toISOString().slice(0, 10),
      });
      router.back();
    } catch (e) {
      setError("Could not post the request. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: 16, gap: 8 }}
    >
      <Text style={styles.label}>Blood type needed</Text>
      <View style={styles.wrap}>
        {BLOOD_TYPES.map((type) => (
          <Pressable
            key={type}
            style={[styles.chip, bloodType === type && styles.chipActive]}
            onPress={() => setBloodType(type)}
          >
            <Text
              style={
                bloodType === type ? styles.chipTextActive : styles.chipText
              }
            >
              {type}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Hospital</Text>
      <View style={styles.wrap}>
        {HOSPITALS.map((h) => (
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

      <Text style={styles.label}>Units needed</Text>
      <TextInput
        style={styles.input}
        value={units}
        onChangeText={setUnits}
        keyboardType="number-pad"
      />

      <Text style={styles.label}>Contact phone</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="01xxxxxxxxx"
      />

      <Text style={styles.label}>Note</Text>
      <TextInput
        style={styles.input}
        value={note}
        onChangeText={setNote}
        placeholder="Optional"
      />

      <View style={styles.switchRow}>
        <Text style={styles.label}>Urgent</Text>
        <Switch value={urgent} onValueChange={setUrgent} />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        style={[styles.button, saving && { opacity: 0.6 }]}
        onPress={save}
        disabled={saving}
      >
        <Text style={styles.buttonText}>
          {saving ? "Posting..." : "Post Request"}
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
  input: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    padding: 12,
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  button: {
    backgroundColor: Colors.primary,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 12,
  },
  buttonText: { color: Colors.white, fontWeight: "bold", fontSize: 16 },
  error: { color: Colors.primary, marginTop: 8 },
});
