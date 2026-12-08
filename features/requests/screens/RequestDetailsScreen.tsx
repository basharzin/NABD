import HospitalMap from "@/features/map/components/HospitalMap";
import { useRequestsViewModel } from "@/features/requests/viewmodels/requestsViewModel";
import Colors from "@/shared/Colors";
import { BLOOD_TYPES, HOSPITALS } from "@/shared/models/data";
import { canGiveTo, getHospitalName, isRequestOpen, requestTimeText, unitsLeft } from "@/shared/utils";
import { router, useLocalSearchParams } from "expo-router";
import {
  Linking,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function RequestDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, getRequest } = useRequestsViewModel();
  const request = getRequest(id);

  if (!request) {
    return <Text style={styles.notFound}>Request not found</Text>;
  }

  const donorTypes = BLOOD_TYPES.filter((type) =>
    canGiveTo(type, request.bloodType),
  );
  const iCanHelp = canGiveTo(user.bloodType, request.bloodType);

  const hospital = HOSPITALS.find((h) => h.id === request.hospitalId);

  // a donor can book for this request if the blood type matches,
  // the request is still open, and it is not their own request
  const canBookForRequest = iCanHelp && isRequestOpen(request) && request.requesterId !== user.id;

  async function shareRequest() {
    try {
      await Share.share({
        message:
          `Urgent blood request on Nabd\n` +
          `Blood type: ${request!.bloodType}\n` +
          `Units: ${request!.units}\n` +
          `Hospital: ${getHospitalName(request!.hospitalId)}\n` +
          `Contact: ${request!.phone}`,
      });
    } catch (e) {
      alert("Could not open sharing. Please try again.");
    }
  }

  async function openDirections() {
    if (!hospital) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${hospital.latitude},${hospital.longitude}`;
    try {
      await Linking.openURL(url);
    } catch (e) {
      alert("Could not open Google Maps.");
    }
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <Text style={styles.bloodType}>{request.bloodType}</Text>
        {request.urgent && <Text style={styles.urgent}>Urgent</Text>}
        <Text style={styles.hospital}>
          {getHospitalName(request.hospitalId)}
        </Text>
        <Text style={styles.text}>
          Units still needed: {unitsLeft(request)} of {request.units}
        </Text>
        <Text style={[styles.text, request.urgent && styles.urgentText]}>{requestTimeText(request)}</Text>
        <Text style={styles.text}>Contact: {request.phone}</Text>
        <Text style={styles.text}>Posted: {request.date}</Text>
        {request.note !== "" && (
          <Text style={styles.text}>Note: {request.note}</Text>
        )}
      </View>

      {hospital ? (
        <HospitalMap hospitals={[hospital]} selectedHospitalId={hospital.id} height={150} interactive={false} />
      ) : null}

      {canBookForRequest ? (
        <Pressable
          style={styles.button}
          onPress={() => router.push({ pathname: "/book", params: { requestId: request.id } })}
        >
          <Text style={styles.buttonText}>Book donation for this request</Text>
        </Pressable>
      ) : null}

      <Pressable style={styles.button} onPress={openDirections}>
        <Text style={styles.buttonText}>Get Directions</Text>
      </Pressable>

      <Pressable style={styles.buttonOutline} onPress={shareRequest}>
        <Text style={styles.buttonOutlineText}>Share on WhatsApp</Text>
      </Pressable>

      <View style={styles.card}>
        <Text style={styles.text}>Who can donate: {donorTypes.join(", ")}</Text>
        <Text
          style={[
            styles.text,
            { color: iCanHelp ? Colors.green : Colors.grey },
          ]}
        >
          {iCanHelp
            ? "Your blood type matches this request."
            : "Your blood type does not match this request."}
        </Text>
      </View>

      <Pressable
        style={styles.button}
        onPress={() => router.push(`/hospital/${request.hospitalId}`)}
      >
        <Text style={styles.buttonText}>View Hospital</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: Colors.background },
  notFound: { padding: 20, textAlign: "center" },
  card: {
    backgroundColor: Colors.white,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 6,
  },
  bloodType: { fontSize: 40, fontWeight: "bold", color: Colors.primary },
  urgent: { color: Colors.orange, fontWeight: "bold" },
  urgentText: { color: Colors.orange, fontWeight: "600" },
  hospital: { fontSize: 18, fontWeight: "600", color: Colors.text },
  text: { fontSize: 15, color: Colors.text },
  button: {
    backgroundColor: Colors.primary,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonText: { color: Colors.white, fontWeight: "bold", fontSize: 16 },
  buttonOutline: {
    borderWidth: 1,
    borderColor: Colors.primary,
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  buttonOutlineText: {
    color: Colors.primary,
    fontWeight: "bold",
    fontSize: 16,
  },
});
