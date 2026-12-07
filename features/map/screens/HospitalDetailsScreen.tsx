import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import Colors from '@/shared/Colors';
import { useHospitalDetailsViewModel } from '@/features/map/viewmodels/hospitalsViewModel';

export default function HospitalDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { hospital, loading, error, reload, openDirections, directionsError } = useHospitalDetailsViewModel(id);

  return (
    // ScrollView + contentInsetAdjustmentBehavior="automatic": on iOS 26 the screen is drawn
    // under the top bar, so iOS adds exactly the space needed at the top. It does nothing on Android.
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: hospital ? hospital.name : 'Hospital Details', headerBackTitle: 'Back' }} />

      {loading ? (
        <ActivityIndicator color={Colors.primary} style={{ marginTop: 40 }} />
      ) : error !== '' || !hospital ? (
        <>
          <Text style={styles.error}>{error || 'Hospital not found.'}</Text>
          <Pressable style={styles.secondButton} onPress={reload}>
            <Text style={styles.secondButtonText}>Try again</Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.name}>{hospital.name}</Text>
            <Text style={styles.text}>Area: {hospital.area}</Text>
            {hospital.distance !== null && <Text style={styles.text}>Distance: {hospital.distance} km</Text>}
            <Text style={styles.text}>Hours: {hospital.hours}</Text>
            <Text style={styles.text}>Phone: {hospital.phone}</Text>
            <Text style={styles.text}>Blood bank: {hospital.hasBloodBank ? 'Yes' : 'No'}</Text>
          </View>

          {hospital.hasBloodBank && (
            <View style={styles.card}>
              <Text style={styles.subtitle}>Blood needed most</Text>
              <Text style={styles.text}>
                {hospital.lowStock.length > 0 ? hospital.lowStock.join(', ') : 'Stock is good for all types'}
              </Text>
            </View>
          )}

          <Pressable style={styles.secondButton} onPress={openDirections}>
            <Text style={styles.secondButtonText}>Directions</Text>
          </Pressable>
          {directionsError !== '' && <Text style={styles.error}>{directionsError}</Text>}

          {hospital.hasBloodBank && (
            <Pressable style={styles.button} onPress={() => router.push('/book')}>
              <Text style={styles.buttonText}>Book a Donation Here</Text>
            </Pressable>
          )}
          <Pressable style={styles.secondButton} onPress={() => router.push('/new-request')}>
            <Text style={styles.secondButtonText}>Post a Request</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 16, gap: 12 },
  error: { color: Colors.primary, textAlign: 'center' },
  card: { backgroundColor: Colors.white, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, gap: 6 },
  name: { fontSize: 20, fontWeight: 'bold', color: Colors.text },
  subtitle: { fontSize: 16, fontWeight: '600', color: Colors.text },
  text: { fontSize: 15, color: Colors.text },
  button: { backgroundColor: Colors.primary, padding: 14, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: Colors.white, fontWeight: 'bold', fontSize: 16 },
  secondButton: { backgroundColor: Colors.lightRed, padding: 14, borderRadius: 12, alignItems: 'center' },
  secondButtonText: { color: Colors.primary, fontWeight: 'bold', fontSize: 16 },
});