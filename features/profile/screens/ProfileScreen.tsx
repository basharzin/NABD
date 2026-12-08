import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import Colors from '@/shared/Colors';
import { BLOOD_TYPES } from '@/shared/models/data';
import { BloodType } from '@/shared/models/types';
import { useNotificationsViewModel, useProfileViewModel } from '@/features/profile/viewmodels/profileViewModel';

export default function ProfileScreen() {
  const { user, saving, error, saveProfile, clearError } = useProfileViewModel();
  const { unreadCount } = useNotificationsViewModel();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [bloodType, setBloodType] = useState<BloodType | null>(null);

  // fill the form with the current profile
  function startEditing() {
    setName(user.name);
    setPhone(user.phone);
    setArea(user.area);
    setBloodType(user.bloodType);
    clearError();
    setEditing(true);
  }

  function cancel() {
    clearError();
    setEditing(false);
  }

  async function save() {
    const saved = await saveProfile(name, phone, area, bloodType);
    if (saved) {
      setEditing(false);
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ gap: 12, padding: 16 }}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user.name.charAt(0)}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.bloodType}>Blood type {user.bloodType}</Text>
      </View>

      {editing ? (
        <View style={styles.card}>
          <Text style={styles.label}>Name</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} maxLength={50} />
          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="01xxxxxxxxx"
            maxLength={11}
          />
          <Text style={styles.label}>Area</Text>
          <TextInput style={styles.input} value={area} onChangeText={setArea} maxLength={50} />
          <Text style={styles.label}>Blood type</Text>
          <View style={styles.wrap}>
            {BLOOD_TYPES.map((b) => (
              <Pressable key={b} style={[styles.chip, bloodType === b && styles.chipActive]} onPress={() => setBloodType(b)}>
                <Text style={bloodType === b ? styles.chipTextActive : styles.chipText}>{b}</Text>
              </Pressable>
            ))}
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable style={styles.button} onPress={save} disabled={saving}>
            {saving ? <ActivityIndicator color={Colors.white} /> : <Text style={styles.buttonText}>Save</Text>}
          </Pressable>
          <Pressable onPress={cancel} disabled={saving}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.label}>Phone</Text>
          <Text style={styles.value}>{user.phone || '-'}</Text>
          <Text style={styles.label}>Area</Text>
          <Text style={styles.value}>{user.area || '-'}</Text>
          <Text style={styles.label}>Last donation</Text>
          <Text style={styles.value}>{user.lastDonation || '-'}</Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable style={styles.button} onPress={startEditing}>
            <Text style={styles.buttonText}>Edit Profile</Text>
          </Pressable>
        </View>
      )}

      <Pressable style={styles.link} onPress={() => router.push('/notifications')}>
        <Text style={styles.linkText}>Notifications</Text>
        {unreadCount > 0 && <Text style={styles.count}>{unreadCount}</Text>}
      </Pressable>
      <Pressable style={styles.link} onPress={() => router.push('/settings')}>
        <Text style={styles.linkText}>Settings</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: { alignItems: 'center', gap: 4, marginTop: 8 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.white, fontSize: 32, fontWeight: 'bold' },
  name: { fontSize: 22, fontWeight: 'bold', color: Colors.text },
  bloodType: { color: Colors.primary, fontWeight: '600' },
  card: { backgroundColor: Colors.white, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, gap: 4 },
  label: { color: Colors.grey, fontSize: 13, marginTop: 6 },
  value: { fontSize: 16, color: Colors.text },
  input: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, padding: 10 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  error: { color: Colors.primary, marginTop: 8 },
  button: { backgroundColor: Colors.primary, padding: 12, borderRadius: 10, alignItems: 'center', marginTop: 12 },
  buttonText: { color: Colors.white, fontWeight: 'bold' },
  cancel: { color: Colors.grey, textAlign: 'center', marginTop: 10 },
  link: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: Colors.white, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border },
  linkText: { fontSize: 16, color: Colors.text },
  count: { backgroundColor: Colors.primary, color: Colors.white, paddingHorizontal: 8, borderRadius: 10, overflow: 'hidden', fontWeight: 'bold' },
});
