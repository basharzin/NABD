import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Colors from '@/shared/Colors';
import { useHospitalsViewModel } from '@/features/map/viewmodels/hospitalsViewModel';
import HospitalMap from '@/features/map/components/HospitalMap';

export default function HospitalsMapScreen() {
  const vm = useHospitalsViewModel();
  const selected = vm.selectedHospital;

  return (
    <View style={styles.screen}>
      <TextInput style={styles.input} placeholder="Search hospitals" value={vm.search} onChangeText={vm.setSearch} />

      {/* The map is shown after the hospitals have loaded, because its first view
          is worked out from their positions. The same filters apply to the markers and the list. */}
      {vm.loading ? (
        <View style={styles.mapPlaceholder} />
      ) : (
        <HospitalMap
          hospitals={vm.hospitals}
          userLocation={vm.userPosition}
          selectedHospitalId={selected ? selected.id : null}
          onHospitalSelect={(hospital) => vm.selectHospital(hospital.id)}
        />
      )}

      {/* the hospital chosen on the map */}
      {selected && (
        <View style={styles.selectedCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{selected.name}</Text>
            <Text style={styles.info}>
              {selected.area}
              {selected.distance !== null ? ` - ${selected.distance} km` : ''}
            </Text>
          </View>
          <Pressable style={styles.detailsButton} onPress={() => router.push(`/hospital/${selected.id}`)}>
            <Text style={styles.smallButtonText}>View details</Text>
          </Pressable>
          <Pressable onPress={vm.clearSelectedHospital} hitSlop={10}>
            <Text style={styles.close}>✕</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.row}>
        <Pressable style={styles.smallButton} onPress={() => vm.setOnlyBloodBanks(!vm.onlyBloodBanks)}>
          <Text style={styles.smallButtonText}>{vm.onlyBloodBanks ? 'Show all' : 'Blood banks only'}</Text>
        </Pressable>
        <Pressable style={styles.smallButton} onPress={() => router.push('/find-donors')}>
          <Text style={styles.smallButtonText}>Find donors</Text>
        </Pressable>
      </View>

      {/* location status: grey when all is fine, orange with buttons when there is a problem */}
      <Text style={vm.hasLocationProblem ? styles.notice : styles.info}>{vm.locationMessage}</Text>
      {vm.hasLocationProblem && (
        <View style={styles.row}>
          <Pressable style={styles.smallButton} onPress={vm.retryLocation}>
            <Text style={styles.smallButtonText}>Try again</Text>
          </Pressable>
          {vm.showOpenSettings && (
            <Pressable style={styles.smallButton} onPress={vm.openLocationSettings}>
              <Text style={styles.smallButtonText}>Open settings</Text>
            </Pressable>
          )}
        </View>
      )}

      {vm.notice !== '' && <Text style={styles.notice}>{vm.notice}</Text>}

      {vm.loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />
      ) : vm.error !== '' ? (
        <View style={styles.errorBox}>
          <Text style={styles.error}>{vm.error}</Text>
          <Pressable style={styles.smallButton} onPress={vm.reload}>
            <Text style={styles.smallButtonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={vm.hospitals}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ gap: 10 }}
          renderItem={({ item }) => (
            <Pressable style={styles.card} onPress={() => router.push(`/hospital/${item.id}`)}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.info}>
                {item.area}
                {item.distance !== null ? ` - ${item.distance} km` : ''}
              </Text>
              {item.hasBloodBank && <Text style={styles.badge}>Blood bank</Text>}
            </Pressable>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.info}>{vm.emptyMessage}</Text>
              {vm.hasSearch && (
                <Pressable style={styles.smallButton} onPress={vm.clearSearch}>
                  <Text style={styles.smallButtonText}>Clear search</Text>
                </Pressable>
              )}
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: Colors.background },
  input: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, padding: 12 },
  error: { color: Colors.primary },
  errorBox: { gap: 10, marginTop: 10 },
  notice: { color: Colors.orange },
  mapPlaceholder: { height: 200, backgroundColor: '#E6ECF0', borderRadius: 12 },
  selectedCard: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: Colors.white, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.primary },
  detailsButton: { backgroundColor: Colors.lightRed, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10 },
  close: { color: Colors.grey, fontSize: 16 },
  row: { flexDirection: 'row', gap: 8 },
  smallButton: { flex: 1, backgroundColor: Colors.lightRed, padding: 10, borderRadius: 10, alignItems: 'center' },
  smallButtonText: { color: Colors.primary, fontWeight: '600' },
  card: { backgroundColor: Colors.white, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.border },
  name: { fontSize: 16, fontWeight: '600', color: Colors.text },
  info: { color: Colors.grey, marginTop: 2 },
  empty: { gap: 10 },
  badge: { color: Colors.primary, fontSize: 12, fontWeight: 'bold', marginTop: 6 },
});
