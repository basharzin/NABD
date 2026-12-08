import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, UrlTile } from 'react-native-maps';
import Colors from '@/shared/Colors';
import { Hospital } from '@/shared/models/types';
import {
  hospitalsWithValidCoordinates,
  isValidCoordinate,
  mapRegionFor,
  Position,
} from '@/features/map/viewmodels/hospitalsViewModel';

// Reusable map: one marker per hospital, plus a dot for the user.
// It only shows data it receives through props: no Supabase, no location permission, no navigation.
// Used in Hospitals Map, and by Bashar in Request Details, for example:
//   <HospitalMap hospitals={[hospital]} height={150} interactive={false} />

// false: default map, works in Expo Go without an API key
//        (Google Maps on Android, Apple Maps on iPhone).
// true:  Google Maps on both. Only after the Google Maps API key is configured
//        and the app runs as a development build (it does not work in Expo Go on iPhone).
const USE_GOOGLE_PROVIDER = false;

// MapTiler: map images based on OpenStreetMap, drawn instead of the phone's own map.
// The key is read from .env.local (EXPO_PUBLIC_MAPTILER_KEY). Without a key, the default map is used.
const MAPTILER_KEY = process.env.EXPO_PUBLIC_MAPTILER_KEY;
// false: MapTiler only on iPhone (instead of Apple Maps); Android keeps Google Maps.
// true:  MapTiler on Android too.
const MAPTILER_ON_ANDROID = false;
const USE_MAPTILER = !!MAPTILER_KEY && (Platform.OS === 'ios' || MAPTILER_ON_ANDROID);
const MAPTILER_TILES = `https://api.maptiler.com/maps/streets-v4/256/{z}/{x}/{y}.png?key=${MAPTILER_KEY}`;

const SELECTED_PIN = Colors.primary; // red: the chosen hospital
const NORMAL_PIN = '#2563EB'; // blue: the other hospitals

// The fields the map needs. Any hospital object that has them can be passed in
// (Karim's HospitalItem, or the Hospital type used in Request Details).
export type MapHospital = Pick<Hospital, 'id' | 'name' | 'area' | 'latitude' | 'longitude'>;

// <T extends MapHospital>: T is "whatever hospital type the parent passes in".
// onHospitalSelect gives back that same object, so the parent gets its own full hospital.
type HospitalMapProps<T extends MapHospital> = {
  hospitals: T[]; // hospitals to show as markers
  userLocation?: Position | null; // the user's position, or null/undefined if unknown
  onHospitalSelect?: (hospital: T) => void; // called when a hospital marker is tapped
  selectedHospitalId?: string | null; // this hospital's marker is drawn in red
  height?: number; // map height in pixels (default 200)
  interactive?: boolean; // false = fixed preview, no moving or zooming (default true)
};

export default function HospitalMap<T extends MapHospital>({
  hospitals,
  userLocation = null,
  onHospitalSelect,
  selectedHospitalId = null,
  height = 200,
  interactive = true,
}: HospitalMapProps<T>) {
  // 1. Only hospitals with a valid latitude and longitude get a marker.
  const hospitalsOnMap = hospitalsWithValidCoordinates(hospitals);

  // 2. The user's dot is only shown if the position is known and valid.
  const user = userLocation && isValidCoordinate(userLocation.latitude, userLocation.longitude) ? userLocation : null;

  // 3. First view: around the hospitals; if there are none, around the user; if neither, Cairo.
  const initialRegion = hospitalsOnMap.length > 0 ? mapRegionFor(hospitalsOnMap) : mapRegionFor(user ? [user] : []);

  return (
    <View style={[styles.box, { height }]}>
      <MapView
        style={StyleSheet.absoluteFill}
        provider={USE_GOOGLE_PROVIDER ? PROVIDER_GOOGLE : undefined}
        // on Android, 'none' hides Google's own map so only the MapTiler images show
        mapType={USE_MAPTILER && Platform.OS === 'android' ? 'none' : 'standard'}
        initialRegion={initialRegion}
        scrollEnabled={interactive}
        zoomEnabled={interactive}
        rotateEnabled={interactive}
        pitchEnabled={interactive}>
        {USE_MAPTILER && (
          // shouldReplaceMapContent: on iPhone, show the MapTiler images instead of Apple Maps
          <UrlTile urlTemplate={MAPTILER_TILES} tileSize={256} maximumZ={19} shouldReplaceMapContent />
        )}

        {/* one marker per hospital */}
        {hospitalsOnMap.map((hospital) => {
          const selected = hospital.id === selectedHospitalId;
          return (
            <Marker
              // the key changes when the marker is selected, so its colour also updates on Android
              key={`${hospital.id}-${selected}`}
              coordinate={{ latitude: hospital.latitude, longitude: hospital.longitude }}
              title={hospital.name}
              description={hospital.area}
              pinColor={selected ? SELECTED_PIN : NORMAL_PIN}
              onPress={() => onHospitalSelect?.(hospital)}
            />
          );
        })}

        {/* the user's position: a blue dot (only when we know it) */}
        {user && (
          <Marker coordinate={user} title="You are here" anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.userDot} />
          </Marker>
        )}
      </MapView>

      {hospitalsOnMap.length === 0 && (
        <View style={styles.emptyNote}>
          <Text style={styles.emptyText}>No hospitals to show on the map.</Text>
        </View>
      )}

      {/* MapTiler and OpenStreetMap require this credit line on the map */}
      {USE_MAPTILER && <Text style={styles.credit}>© MapTiler © OpenStreetMap contributors</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: Colors.border },
  userDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#2F80ED',
    borderWidth: 3,
    borderColor: Colors.white,
  },
  emptyNote: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  emptyText: { color: Colors.grey },
  credit: {
    position: 'absolute',
    right: 4,
    bottom: 4,
    fontSize: 10,
    color: Colors.text,
    backgroundColor: 'rgba(255,255,255,0.8)',
    paddingHorizontal: 4,
    borderRadius: 4,
  },
});
