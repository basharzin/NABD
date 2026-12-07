import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Colors from '@/shared/Colors';
import { BLOOD_TYPES } from '@/shared/models/data';
import { Stack } from 'expo-router';
import { useFindDonorsViewModel } from '@/features/map/viewmodels/hospitalsViewModel';

export default function FindDonorsScreen() {
  const vm = useFindDonorsViewModel();

  return (
    // The whole screen is one FlatList: the choices are its header and the donors are its rows.
    // contentInsetAdjustmentBehavior="automatic": on iOS 26 the screen is drawn under the top bar,
    // so iOS adds exactly the space needed at the top. It does nothing on Android.
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
      data={vm.donors}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={
        <View style={styles.header}>
          <Stack.Screen options={{ headerBackTitle: 'Back' }} />

          <Text style={styles.label}>Blood type needed</Text>
          <View style={styles.wrap}>
            {BLOOD_TYPES.map((type) => (
              <Pressable
                key={type}
                style={[styles.chip, vm.bloodType === type && styles.chipActive]}
                onPress={() => vm.selectBloodType(type)}>
                <Text style={vm.bloodType === type ? styles.chipTextActive : styles.chipText}>{type}</Text>
              </Pressable>
            ))}
          </View>
          {vm.bloodTypeError !== '' && <Text style={styles.error}>{vm.bloodTypeError}</Text>}

          <Text style={styles.label}>Distance</Text>
          <View style={styles.wrap}>
            {vm.distances.map((d) => (
              <Pressable key={d} style={[styles.chip, vm.maxDistance === d && styles.chipActive]} onPress={() => vm.selectDistance(d)}>
                <Text style={vm.maxDistance === d ? styles.chipTextActive : styles.chipText}>{d} km</Text>
              </Pressable>
            ))}
          </View>

          {vm.selectionError !== '' && <Text style={styles.error}>{vm.selectionError}</Text>}

          {vm.countText !== '' && <Text style={styles.result}>{vm.countText}</Text>}
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.card}>
          <Text style={styles.type}>{item.bloodType}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.name}</Text>
            <Text style={styles.info}>
              {item.area} - {item.distance} km
            </Text>
          </View>
        </View>
      )}
      ListEmptyComponent={vm.emptyMessage !== '' ? <Text style={styles.info}>{vm.emptyMessage}</Text> : undefined}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 8 },
  header: { gap: 8 },
  label: { fontWeight: '600', color: Colors.text, marginTop: 4 },
  error: { color: Colors.primary },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  result: { fontSize: 16, fontWeight: 'bold', color: Colors.primary, marginVertical: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: Colors.white, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.border },
  type: { fontSize: 18, fontWeight: 'bold', color: Colors.primary, width: 44 },
  name: { fontSize: 16, fontWeight: '600', color: Colors.text },
  info: { color: Colors.grey },
});