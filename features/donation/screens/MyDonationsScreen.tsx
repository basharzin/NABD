import { useEffect } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Colors from '@/shared/Colors';
import { Donation } from '@/shared/models/types';
import { getHospitalName } from '@/shared/utils';
import { canMarkAsDonated, useDonationViewModel } from '@/features/donation/viewmodels/donationViewModel';

export default function MyDonationsScreen() {
  const { user, donations, loading, error, loadDonations, markAsDonated, cancelBooking } = useDonationViewModel();
  const completed = donations.filter((d) => d.status === 'Completed').length;

  // load from Supabase when the screen opens, and again when the user id is ready
  useEffect(() => {
    loadDonations();
  }, [user.id]);

  async function handleDonated(donation: Donation) {
    try {
      await markAsDonated(donation);
      Alert.alert('Thank you', 'Your donation is saved. You can donate again after 90 days.');
    } catch (e) {
      Alert.alert('Could not save', 'Please check your internet and try again.');
    }
  }

  async function handleCancel(donation: Donation) {
    try {
      await cancelBooking(donation);
    } catch (e) {
      Alert.alert('Could not cancel', 'Please check your internet and try again.');
    }
  }

  return (
    <View style={styles.screen}>
      <FlatList
        data={donations}
        keyExtractor={(item) => item.id}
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

            {loading ? <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 20 }} /> : null}
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.hospital}>{getHospitalName(item.hospitalId)}</Text>
                <Text style={styles.info}>
                  {item.date} at {item.time}
                </Text>
                {item.requestId ? (
                  <Text style={styles.info}>
                    For a blood request, {item.units} {item.units === 1 ? 'unit' : 'units'}
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.status, { color: item.status === 'Completed' ? Colors.green : Colors.primary }]}>
                {item.status}
              </Text>
            </View>

            {item.status === 'Booked' ? (
              <View style={styles.buttons}>
                {canMarkAsDonated(item, user.lastDonation) ? (
                  <Pressable style={[styles.button, { flex: 1 }]} onPress={() => handleDonated(item)}>
                    <Text style={styles.buttonText}>I donated</Text>
                  </Pressable>
                ) : null}
                <Pressable style={[styles.cancelButton, { flex: 1 }]} onPress={() => handleCancel(item)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        )}
        ListEmptyComponent={loading || error ? undefined : <Text style={styles.info}>You have no donations yet.</Text>}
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
  card: { backgroundColor: Colors.white, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  hospital: { fontSize: 16, fontWeight: '600', color: Colors.text },
  info: { color: Colors.grey, marginTop: 2 },
  status: { fontWeight: 'bold' },
  button: { backgroundColor: Colors.green, padding: 10, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: Colors.white, fontWeight: 'bold' },
  buttons: { flexDirection: 'row', gap: 8 },
  cancelButton: { borderWidth: 1, borderColor: Colors.primary, padding: 10, borderRadius: 10, alignItems: 'center' },
  cancelText: { color: Colors.primary, fontWeight: 'bold' },
  errorBox: { backgroundColor: Colors.lightRed, padding: 12, borderRadius: 10, gap: 4 },
  errorText: { color: Colors.primary },
  retry: { color: Colors.primary, fontWeight: 'bold' },
});
