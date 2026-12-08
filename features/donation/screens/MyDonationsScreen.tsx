import { useEffect } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Stack } from 'expo-router';
import Colors from '@/shared/Colors';
import { useDonationViewModel } from '@/features/donation/viewmodels/donationViewModel';
import { getHospitalName } from '@/shared/utils';

// accept "Completed", "completed", "COMPLETED"... in case the value was typed by hand in Supabase
function isCompleted(status: string) {
  return status.trim().toLowerCase() === 'completed';
}

export default function MyDonationsScreen() {
  // donations: only this user's donations, newest first (filtered and sorted in the ViewModel)
  const { donations, loading, error, loadDonations } = useDonationViewModel();
  const completed = donations.filter((d) => isCompleted(d.status)).length;

  // load from Supabase when the screen opens.
  // loadDonations only changes when the user id changes, so this does not repeat on every render,
  // and it runs again once the profile (user id) has finished loading.
  useEffect(() => {
    loadDonations();
  }, [loadDonations]);

  return (
    <View style={styles.screen}>
      {/* show "Back" instead of the folder name "(tabs)" next to the back arrow */}
      <Stack.Screen options={{ headerBackTitle: 'Back' }} />

      <FlatList
        data={donations}
        keyExtractor={(item) => item.id}
        // iOS: start the content below the see-through header instead of behind it
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.summary}>
              <Text style={styles.number}>{completed}</Text>
              <Text style={styles.text}>donations completed</Text>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
                <Pressable onPress={loadDonations}>
                  <Text style={styles.retry}>Try again</Text>
                </Pressable>
              </View>
            ) : null}

            {/* first load: big spinner. Later reloads use the pull-to-refresh spinner instead */}
            {loading && donations.length === 0 ? (
              <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} />
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.hospital}>{getHospitalName(item.hospitalId)}</Text>
              <Text style={styles.info}>
                {item.date} at {item.time}
              </Text>
            </View>
            <Text style={[styles.status, { color: isCompleted(item.status) ? Colors.green : Colors.primary }]}>
              {isCompleted(item.status) ? 'Completed' : item.status}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          loading || error ? undefined : <Text style={styles.info}>You have no donations yet.</Text>
        }
        refreshing={loading && donations.length > 0}
        onRefresh={loadDonations}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 8 },
  header: { gap: 12, marginBottom: 4 },
  summary: { backgroundColor: Colors.white, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  number: { fontSize: 36, fontWeight: 'bold', color: Colors.primary },
  text: { color: Colors.text },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.white, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.border },
  hospital: { fontSize: 16, fontWeight: '600', color: Colors.text },
  info: { color: Colors.grey, marginTop: 2 },
  status: { fontWeight: 'bold' },
  errorBox: { backgroundColor: Colors.lightRed, padding: 12, borderRadius: 10, gap: 4 },
  errorText: { color: Colors.primary },
  retry: { color: Colors.primary, fontWeight: 'bold' },
});
