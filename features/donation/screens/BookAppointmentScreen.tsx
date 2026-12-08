import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Colors from '@/shared/Colors';
import { TIMES } from '@/shared/models/data';
import { Request } from '@/shared/models/types';
import { getHospitalName, getRequestDeadline, isRequestOpen, requestTimeText, toDateString, unitsLeft } from '@/shared/utils';
import {
  checkBookingTime,
  getRequestSlots,
  useDonationViewModel,
} from '@/features/donation/viewmodels/donationViewModel';

// the days the donor can choose from
function getDayOptions(request: Request | undefined, now: Date): string[] {
  const days: string[] = [];
  if (request) {
    // for a request: from today until the request closes
    const deadline = getRequestDeadline(request);
    const day = new Date(now);
    while (toDateString(day) <= toDateString(deadline)) {
      days.push(toDateString(day));
      day.setDate(day.getDate() + 1);
    }
  } else {
    // normal donation: the next 5 days, starting tomorrow
    for (let i = 1; i <= 5; i++) {
      const day = new Date(now);
      day.setDate(day.getDate() + i);
      days.push(toDateString(day));
    }
  }
  return days;
}

// the times the donor can choose on a day:
// a request: every half hour until the request closes
// a normal donation: the blood bank times
function getTimeOptions(day: string, request: Request | undefined, now: Date): string[] {
  if (request) {
    return getRequestSlots(day, getRequestDeadline(request), now);
  }
  return TIMES.filter((time) => new Date(`${day}T${time}:00`) > now);
}

export default function BookAppointmentScreen() {
  const { requestId } = useLocalSearchParams<{ requestId?: string }>();
  const {
    user,
    canDonate,
    nextDate,
    activeBooking,
    bloodBanks,
    loadBloodBanks,
    loadDonations,
    bookAppointment,
    getRequest,
  } = useDonationViewModel();
  const request = requestId ? getRequest(requestId) : undefined;

  // load this user's donations, to know if they already have a booked appointment,
  // and the blood banks from Supabase
  useEffect(() => {
    loadDonations();
    loadBloodBanks();
  }, [user.id]);

  // the current time. it is updated every minute, so a half hour that has passed
  // disappears from the list while the donor is still on this screen
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60 * 1000);
    return () => clearInterval(timer); // stop the timer when the screen closes
  }, []);

  const [hospitalId, setHospitalId] = useState(request ? request.hospitalId : bloodBanks[0].id);
  const [day, setDay] = useState('');
  const [time, setTime] = useState('');
  const [units, setUnits] = useState(1);
  const [saving, setSaving] = useState(false);

  // only days that still have at least one free time
  const dayOptions = getDayOptions(request, now).filter((d) => getTimeOptions(d, request, now).length > 0);
  // if the chosen day is not in the list any more, use the first one
  const selectedDay = dayOptions.includes(day) ? day : (dayOptions[0] ?? '');
  const timeOptions = selectedDay ? getTimeOptions(selectedDay, request, now) : [];
  // if the chosen time has passed, nothing is selected and the donor chooses again
  const selectedTime = timeOptions.includes(time) ? time : '';
  // a request lets the donor choose how many units, up to what is still needed
  const unitOptions = request ? Array.from({ length: unitsLeft(request) }, (_, i) => i + 1) : [1];

  async function confirm() {
    if (!hospitalId || !selectedDay || !selectedTime) {
      Alert.alert('Missing information', 'Please choose a blood bank, a day and a time.');
      return;
    }
    // for a request the time must be after now and before the request closes
    if (request) {
      const timeError = checkBookingTime(selectedDay, selectedTime, getRequestDeadline(request));
      if (timeError !== '') {
        Alert.alert('Wrong time', timeError);
        return;
      }
    }
    setSaving(true);
    try {
      await bookAppointment(hospitalId, selectedDay, selectedTime, units, request ? request.id : null);
      Alert.alert('Booked', `Your appointment is on ${selectedDay} at ${selectedTime}.`);
      router.replace('/donations');
    } catch (e) {
      Alert.alert('Booking failed', e instanceof Error ? e.message : 'Could not book your appointment.');
    } finally {
      setSaving(false);
    }
  }

  // the donor still has to wait for the 90 days
  if (!canDonate) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>You can't book yet</Text>
        <Text style={styles.text}>You can donate again on {nextDate ? nextDate.toDateString() : ''}.</Text>
      </View>
    );
  }

  // only one booked appointment at a time
  if (activeBooking) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>You already have an appointment</Text>
        <Text style={styles.text}>
          {getHospitalName(activeBooking.hospitalId)}, {activeBooking.date} at {activeBooking.time}. In My Donations you can
          press "I donated" after the appointment time, or Cancel it to book a different one.
        </Text>
        <Pressable style={styles.button} onPress={() => router.replace('/donations')}>
          <Text style={styles.buttonText}>Go to My Donations</Text>
        </Pressable>
      </View>
    );
  }

  // the request is closed, has all its units, or has no time left today
  if (requestId && (!request || !isRequestOpen(request) || dayOptions.length === 0)) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>You can't book for this request</Text>
        <Text style={styles.text}>
          This request is closed, has all the units it needs, or has no time left. You can call the requester instead.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ gap: 8 }}>
      {request ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>For a {request.bloodType} request</Text>
          <Text style={styles.text}>{getHospitalName(request.hospitalId)}</Text>
          <Text style={styles.text}>
            {unitsLeft(request)} of {request.units} units still needed
          </Text>
          <Text style={[styles.text, request.urgent && { color: Colors.primary, fontWeight: 'bold' }]}>
            {requestTimeText(request, now)}
          </Text>
        </View>
      ) : (
        <>
          <Text style={styles.label}>Blood bank</Text>
          <View style={styles.wrap}>
            {bloodBanks.map((h) => (
              <Pressable
                key={h.id}
                style={[styles.chip, hospitalId === h.id && styles.chipActive]}
                onPress={() => setHospitalId(h.id)}>
                <Text style={hospitalId === h.id ? styles.chipTextActive : styles.chipText}>{h.name}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      <Text style={styles.label}>Day</Text>
      <View style={styles.wrap}>
        {dayOptions.map((d) => (
          <Pressable key={d} style={[styles.chip, selectedDay === d && styles.chipActive]} onPress={() => setDay(d)}>
            <Text style={selectedDay === d ? styles.chipTextActive : styles.chipText}>{d}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Time</Text>
      <View style={styles.wrap}>
        {timeOptions.map((t) => (
          <Pressable key={t} style={[styles.chip, selectedTime === t && styles.chipActive]} onPress={() => setTime(t)}>
            <Text style={selectedTime === t ? styles.chipTextActive : styles.chipText}>{t}</Text>
          </Pressable>
        ))}
      </View>

      {request ? (
        <>
          <Text style={styles.label}>Units you will give</Text>
          <View style={styles.wrap}>
            {unitOptions.map((u) => (
              <Pressable key={u} style={[styles.chip, units === u && styles.chipActive]} onPress={() => setUnits(u)}>
                <Text style={units === u ? styles.chipTextActive : styles.chipText}>{u}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      <Pressable style={[styles.button, saving && { opacity: 0.6 }]} onPress={confirm} disabled={saving}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Confirm Appointment'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 8, backgroundColor: Colors.background },
  title: { fontSize: 22, fontWeight: 'bold', color: Colors.text },
  text: { fontSize: 15, color: Colors.text },
  card: { backgroundColor: Colors.white, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, gap: 4 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: Colors.primary },
  label: { fontWeight: '600', color: Colors.text, marginTop: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 20, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.white },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { color: Colors.text },
  chipTextActive: { color: Colors.white, fontWeight: '600' },
  button: { backgroundColor: Colors.primary, padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 16 },
  buttonText: { color: Colors.white, fontWeight: 'bold', fontSize: 16 },
});
