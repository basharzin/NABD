import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import Colors from '@/shared/Colors';
import { useSettingsViewModel } from '@/features/profile/viewmodels/profileViewModel';

const DISTANCES = [5, 10, 20];

export default function SettingsScreen() {
  const { settings, error, changeSettings } = useSettingsViewModel();

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.text}>Available to donate</Text>
          <Switch value={settings.available} onValueChange={(value) => changeSettings({ ...settings, available: value })} />
        </View>
        <View style={styles.row}>
          <Text style={styles.text}>Blood request alerts</Text>
          <Switch value={settings.requestAlerts} onValueChange={(value) => changeSettings({ ...settings, requestAlerts: value })} />
        </View>
        <View style={styles.row}>
          <Text style={styles.text}>Donation reminders</Text>
          <Switch value={settings.reminders} onValueChange={(value) => changeSettings({ ...settings, reminders: value })} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.text}>Show requests within</Text>
        <View style={styles.wrap}>
          {DISTANCES.map((d) => (
            <Pressable key={d} style={[styles.chip, settings.distance === d && styles.chipActive]} onPress={() => changeSettings({ ...settings, distance: d })}>
              <Text style={settings.distance === d ? styles.chipTextActive : styles.chipText}>{d} km</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Text style={styles.version}>Nabd version 1.0.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: Colors.background },
  card: { backgroundColor: Colors.white, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, gap: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  text: { fontSize: 16, color: Colors.text },
  wrap: { flexDirection: 'row', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  error: { color: Colors.primary, textAlign: 'center' },
  version: { textAlign: 'center', color: Colors.grey, marginTop: 12 },
});
