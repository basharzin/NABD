import { useEffect } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Colors from '@/shared/Colors';
import RequestCard from '@/features/requests/components/RequestCard';
import { useRequestsViewModel } from '@/features/requests/viewmodels/requestsViewModel';

export default function RequestsListScreen() {
  const { user, shownRequests, onlyMatching, setOnlyMatching, loading, error, loadRequests } = useRequestsViewModel();

  // load the requests from Supabase once, when the screen opens
  useEffect(() => {
    loadRequests();
  }, []);

  return (
    <View style={styles.screen}>
      <Pressable style={styles.button} onPress={() => router.push('/new-request')}>
        <Text style={styles.buttonText}>Post Urgent Request</Text>
      </Pressable>

      <View style={styles.row}>
        <Pressable
          style={[styles.filter, onlyMatching && styles.filterActive]}
          onPress={() => setOnlyMatching(true)}>
          <Text style={onlyMatching ? styles.filterTextActive : styles.filterText}>My type ({user.bloodType})</Text>
        </Pressable>
        <Pressable
          style={[styles.filter, !onlyMatching && styles.filterActive]}
          onPress={() => setOnlyMatching(false)}>
          <Text style={!onlyMatching ? styles.filterTextActive : styles.filterText}>All requests</Text>
        </Pressable>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <Pressable onPress={loadRequests}>
            <Text style={styles.retry}>Try again</Text>
          </Pressable>
        </View>
      ) : null}

      {loading ? <ActivityIndicator size="large" color={Colors.primary} style={{ marginTop: 40 }} /> : null}

      <FlatList
        data={shownRequests}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <RequestCard request={item} />}
        contentContainerStyle={{ gap: 10 }}
        ListEmptyComponent={loading || error ? undefined : <Text style={styles.empty}>No requests match your blood type right now.</Text>}
        refreshing={loading}
        onRefresh={loadRequests}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: Colors.background },
  button: { backgroundColor: Colors.primary, padding: 14, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: Colors.white, fontWeight: 'bold', fontSize: 16 },
  row: { flexDirection: 'row', gap: 8 },
  filter: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  filterActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterText: { color: Colors.text },
  filterTextActive: { color: Colors.white, fontWeight: '600' },
  empty: { textAlign: 'center', color: Colors.grey, marginTop: 40 },
  errorBox: { backgroundColor: Colors.lightRed, padding: 12, borderRadius: 10, gap: 4 },
  errorText: { color: Colors.primary },
  retry: { color: Colors.primary, fontWeight: 'bold' },
});
