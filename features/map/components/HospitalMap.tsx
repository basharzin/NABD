import { StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import Colors from '@/shared/Colors';
import { Hospital } from '@/shared/models/types';
import { hospitalsWithValidCoordinates, mapRegionFor } from '@/features/map/viewmodels/hospitalsViewModel';

// Reusable map with one marker per hospital.
// Used in Hospitals Map, and by Bashar in Request Details, for example:
//   <HospitalMap hospitals={[hospital]} height={150} interactive={false} />

// false: default map, works in Expo Go without an API key
//        (Google Maps on Android, Apple Maps on iPhone).
// true:  Google Maps on both. Only after the Google Maps API key is configured
//        and the app runs as a development build (it does not work in Expo Go on iPhone).
const USE_GOOGLE_PROVIDER = false;

const SELECTED_PIN = Colors.primary; // red: the chosen hospital
const NORMAL_PIN = '#2563EB'; // blue: the other hospitals

// Only the fields the map needs, so any hospital object can be passed in.
export type MapHospital = Pick<Hospital, 'id' | 'name' | 'area' | 'latitude' | 'longitude'>;

type HospitalMapProps = {
  hospitals: MapHospital[];
  showUserLocation?: boolean; // blue dot for the user; only true when location permission is granted
  selectedHospitalId?: string | null;
  onSelectHospital?: (id: string) => void; // called when a marker is tapped
  height?: number;
  interactive?: boolean; // false = small fixed preview (no moving or zooming)
};

export default function HospitalMap({
  hospitals,
  showUserLocation = false,
  selectedHospitalId = null,
  onSelectHospital,
  height = 200,
  interactive = true,
}: HospitalMapProps) {
  // hospitals with missing or invalid coordinates are skipped, not drawn in the wrong place
  const onMap = hospitalsWithValidCoordinates(hospitals);

  if (onMap.length === 0) {
    return (
      <View style={[styles.box, styles.empty, { height }]}>
        <Text style={styles.emptyText}>No hospital locations to show.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.box, { height }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        provider={USE_GOOGLE_PROVIDER ? PROVIDER_GOOGLE : undefined}
        initialRegion={mapRegionFor(onMap)}
        showsUserLocation={showUserLocation}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        rotateEnabled={interactive}
        pitchEnabled={interactive}>
        {onMap.map((h) => {
          const selected = h.id === selectedHospitalId;
          return (
            <Marker
              // the key changes when the marker is selected, so its colour also updates on Android
              key={`${h.id}-${selected}`}
              coordinate={{ latitude: h.latitude, longitude: h.longitude }}
              title={h.name}
              description={h.area}
              pinColor={selected ? SELECTED_PIN : NORMAL_PIN}
              onPress={() => onSelectHospital?.(h.id)}
            />
          );
        })}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  empty: { backgroundColor: '#E6ECF0', alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: Colors.grey },
});
