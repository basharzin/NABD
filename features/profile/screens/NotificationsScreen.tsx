import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import Colors from '@/shared/Colors';
import { Notification } from '@/shared/models/types';
import { useNotificationsViewModel } from '@/features/profile/viewmodels/profileViewModel';

export default function NotificationsScreen() {
  const { notifications, loading, error, loadNotifications, markAsRead, markAllAsRead } = useNotificationsViewModel();

  function open(item: Notification) {
    markAsRead(item.id);
    if (item.requestId) {
      router.push(`/request/${item.requestId}`);
    }
  }

  return (
    <View style={styles.screen}>
      <Pressable onPress={markAllAsRead}>
        <Text style={styles.markAll}>Mark all as read</Text>
      </Pressable>

      {loading && <ActivityIndicator color={Colors.primary} />}
      {error ? (
        <Pressable onPress={loadNotifications}>
          <Text style={styles.error}>{error} Tap to try again.</Text>
        </Pressable>
      ) : null}

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ gap: 8 }}
        renderItem={({ item }) => (
          <Pressable style={[styles.card, !item.read && styles.unread]} onPress={() => open(item)}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.message}>{item.message}</Text>
            <Text style={styles.date}>{item.date}</Text>
          </Pressable>
        )}
        ListEmptyComponent={loading || error ? undefined : <Text style={styles.date}>No notifications.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 8, backgroundColor: Colors.background },
  markAll: { color: Colors.primary, fontWeight: '600', textAlign: 'right' },
  card: { backgroundColor: Colors.white, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, gap: 2 },
  unread: { borderLeftWidth: 4, borderLeftColor: Colors.primary },
  title: { fontSize: 16, fontWeight: 'bold', color: Colors.text },
  message: { color: Colors.text },
  date: { color: Colors.grey, fontSize: 12 },
  error: { color: Colors.primary },
});
