import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { AppProvider, useApp } from '@/shared/AppContext';
import Colors from '@/shared/Colors';

function RootStack() {
  const { session, loading } = useApp();

  // wait until we know if a user is saved on the phone
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const loggedIn = session !== null;

  return (
    <Stack screenOptions={{ headerTintColor: Colors.primary }}>
      {/* only when logged in */}
      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="new-request" options={{ title: 'New Request' }} />
        <Stack.Screen name="request/[id]" options={{ title: 'Request Details' }} />
        <Stack.Screen name="hospital/[id]" options={{ title: 'Hospital Details' }} />
        <Stack.Screen name="find-donors" options={{ title: 'Find Donors' }} />
        <Stack.Screen name="book" options={{ title: 'Book Appointment' }} />
        <Stack.Screen name="donations" options={{ title: 'My Donations' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack.Protected>

      {/* only when logged out */}
      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <RootStack />
    </AppProvider>
  );
}
