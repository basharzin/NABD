import { StyleSheet, Text, View } from 'react-native';
import Colors from '@/shared/Colors';
import { Hospital } from '@/shared/models/types';
import { hospitalsWithValidCoordinates } from '@/features/map/viewmodels/hospitalsViewModel';

// Web version of HospitalMap. Expo uses this file automatically on web (".web.tsx"),
// because react-native-maps only works on Android and iOS. The phone uses HospitalMap.tsx.

export type MapHospital = Pick<Hospital, 'id' | 'name' | 'area' | 'latitude' | 'longitude'>;

type HospitalMapProps = {
  hospitals: MapHospital[];
  showUserLocation?: boolean;
  selectedHospitalId?: string | null;
  onSelectHospital?: (id: string) => void;
  height?: number;
  interactive?: boolean;
};

export default function HospitalMap({ hospitals, height = 200 }: HospitalMapProps) {
  const count = hospitalsWithValidCoordinates(hospitals).length;

  return (
    <View style={[styles.box, { height }]}>
      <Text style={styles.title}>Map</Text>
      <Text style={styles.text}>The map is available in the phone app.</Text>
      <Text style={styles.text}>{count} hospitals with a location</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: '#E6ECF0', borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 4 },
  title: { fontSize: 18, fontWeight: 'bold', color: Colors.grey },
  text: { color: Colors.grey },
});
