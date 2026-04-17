import { useState, useEffect } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { supabase } from '../../lib/supabase'

// Haversine formula — calculates distance between 2 coordinates in km
function getDistanceKm(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) *
    Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c * 100) / 100
}

function calculatePrice(distanceKm: number, surgeMultiplier: number = 1.0) {
  const base = 3.0
  const perKm = 1.2
  const total = Math.round((base + distanceKm * perKm) * surgeMultiplier * 100) / 100
  const platformFee = Math.round(total * 0.2 * 100) / 100
  const courierEarnings = Math.round((total - platformFee) * 100) / 100
  return { total, platformFee, courierEarnings, surgeMultiplier }
}

// Berlin test locations for demo
const BERLIN_LOCATIONS = [
  { name: 'Brandenburg Gate', address: 'Pariser Platz, 10117 Berlin', lat: 52.5163, lng: 13.3777 },
  { name: 'Alexanderplatz', address: 'Alexanderplatz, 10178 Berlin', lat: 52.5219, lng: 13.4132 },
  { name: 'Kreuzberg', address: 'Oranienstraße, 10999 Berlin', lat: 52.4994, lng: 13.4186 },
  { name: 'Prenzlauer Berg', address: 'Kollwitzplatz, 10435 Berlin', lat: 52.5378, lng: 13.4156 },
  { name: 'Mitte', address: 'Hackescher Markt, 10178 Berlin', lat: 52.5235, lng: 13.4022 },
  { name: 'Neukölln', address: 'Karl-Marx-Straße, 12043 Berlin', lat: 52.4827, lng: 13.4342 },
  { name: 'Friedrichshain', address: 'Boxhagener Platz, 10245 Berlin', lat: 52.5145, lng: 13.4544 },
  { name: 'Charlottenburg', address: 'Kurfürstendamm, 10719 Berlin', lat: 52.5027, lng: 13.3322 },
]

type Location = {
  name: string
  address: string
  lat: number
  lng: number
}

export default function BookingScreen({ navigation }: any) {
  const [pickup, setPickup] = useState<Location | null>(null)
  const [dropoff, setDropoff] = useState<Location | null>(null)
  const [itemDescription, setItemDescription] = useState('')
  const [selecting, setSelecting] = useState<'pickup' | 'dropoff' | null>(null)
  const [loading, setLoading] = useState(false)
  const [surgeMultiplier, setSurgeMultiplier] = useState(1.0)
  const [surgeReason, setSurgeReason] = useState('')

  useEffect(() => {
  fetchSurge()
}, [])

async function fetchSurge() {
  const { data } = await supabase
    .from('surge_pricing')
    .select('multiplier, reason')
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  if (data) {
    setSurgeMultiplier(Number(data.multiplier))
    setSurgeReason(data.reason)
  }
}

  const distance = pickup && dropoff
    ? getDistanceKm(pickup.lat, pickup.lng, dropoff.lat, dropoff.lng)
    : null

  const pricing = distance ? calculatePrice(distance, surgeMultiplier) : null

  async function handlePlaceOrder() {
    if (!pickup || !dropoff) {
      Alert.alert('Missing info', 'Please select pickup and dropoff locations')
      return
    }

    if (pickup.name === dropoff.name) {
      Alert.alert('Invalid', 'Pickup and dropoff must be different locations')
      return
    }

    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      Alert.alert('Error', 'Not logged in')
      setLoading(false)
      return
    }

    const { data, error } = await supabase
      .from('orders')
      .insert({
        customer_id: user.id,
        pickup_address: pickup.address,
        pickup_lat: pickup.lat,
        pickup_lng: pickup.lng,
        dropoff_address: dropoff.address,
        dropoff_lat: dropoff.lat,
        dropoff_lng: dropoff.lng,
        distance_km: distance,
        price: pricing!.total,
        platform_fee: pricing!.platformFee,
        courier_earnings: pricing!.courierEarnings,
        item_description: itemDescription || null,
        status: 'pending',
      })
      .select()
      .single()

    setLoading(false)

    if (error) {
      Alert.alert('Error placing order', error.message)
      return
    }

    navigation.navigate('Tracking', { orderId: data.id })
  }

  // Location picker modal
  if (selecting) {
    return (
      <View style={styles.container}>
        <View style={styles.pickerHeader}>
          <TouchableOpacity onPress={() => setSelecting(null)}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.pickerTitle}>
            Select {selecting === 'pickup' ? 'Pickup' : 'Dropoff'}
          </Text>
          <View style={{ width: 60 }} />
        </View>
        <Text style={styles.pickerSubtitle}>Berlin demo locations</Text>
        <ScrollView>
          {BERLIN_LOCATIONS.map(loc => (
            <TouchableOpacity
              key={loc.name}
              style={styles.locationRow}
              onPress={() => {
                if (selecting === 'pickup') setPickup(loc)
                else setDropoff(loc)
                setSelecting(null)
              }}
            >
              <Text style={styles.locationPin}>📍</Text>
              <View>
                <Text style={styles.locationName}>{loc.name}</Text>
                <Text style={styles.locationAddress}>{loc.address}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    )
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.inner}>

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>New Delivery</Text>
      </View>

      {/* Pickup */}
      <Text style={styles.label}>📍 Pickup location</Text>
      <TouchableOpacity
        style={[styles.locationPicker, pickup && styles.locationPickerFilled]}
        onPress={() => setSelecting('pickup')}
      >
        {pickup ? (
          <View>
            <Text style={styles.locationPickedName}>{pickup.name}</Text>
            <Text style={styles.locationPickedAddress}>{pickup.address}</Text>
          </View>
        ) : (
          <Text style={styles.locationPlaceholder}>Select pickup location</Text>
        )}
      </TouchableOpacity>

      {/* Dropoff */}
      <Text style={styles.label}>🏁 Dropoff location</Text>
      <TouchableOpacity
        style={[styles.locationPicker, dropoff && styles.locationPickerFilled]}
        onPress={() => setSelecting('dropoff')}
      >
        {dropoff ? (
          <View>
            <Text style={styles.locationPickedName}>{dropoff.name}</Text>
            <Text style={styles.locationPickedAddress}>{dropoff.address}</Text>
          </View>
        ) : (
          <Text style={styles.locationPlaceholder}>Select dropoff location</Text>
        )}
      </TouchableOpacity>

      {/* Item description */}
      <Text style={styles.label}>📦 What are you sending? (optional)</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. Books, small box, documents..."
        placeholderTextColor="#4b5563"
        value={itemDescription}
        onChangeText={setItemDescription}
      />

      {/* Price breakdown */}
      {pricing && distance && (
        <View style={styles.priceCard}>
          <Text style={styles.priceTitle}>Price breakdown</Text>

          {surgeMultiplier > 1.0 && (
            <View style={styles.surgeBadge}>
              <Text style={styles.surgeText}>
                ⚡ {surgeMultiplier}x surge · {surgeReason}
              </Text>
            </View>
          )}
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Distance</Text>
            <Text style={styles.priceValue}>{distance} km</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Base fee</Text>
            <Text style={styles.priceValue}>€3.00</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Distance charge</Text>
            <Text style={styles.priceValue}>€{(distance * 1.2).toFixed(2)}</Text>
          </View>
          <View style={[styles.priceRow, styles.priceTotalRow]}>
            <Text style={styles.priceTotalLabel}>Total</Text>
            <Text style={styles.priceTotalValue}>€{pricing.total.toFixed(2)}</Text>
          </View>
          <View style={styles.earningsRow}>
            <Text style={styles.earningsText}>
              🚴 Courier earns €{pricing.courierEarnings.toFixed(2)}
            </Text>
          </View>
        </View>

        
      )}

      {/* Place order button */}
      <TouchableOpacity
        style={[
          styles.button,
          (!pickup || !dropoff || loading) && styles.buttonDisabled
        ]}
        onPress={handlePlaceOrder}
        disabled={!pickup || !dropoff || loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>
            {pricing ? `Place order · €${pricing.total.toFixed(2)}` : 'Place order'}
          </Text>
        )}
      </TouchableOpacity>

    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  inner: {
    padding: 24,
    paddingTop: 60,
    paddingBottom: 48,
  },
  header: {
    marginBottom: 32,
  },
  backText: {
    color: '#10b981',
    fontSize: 15,
    marginBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
  },
  label: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 20,
  },
  locationPicker: {
    backgroundColor: '#111128',
    borderWidth: 1,
    borderColor: '#1e2040',
    borderRadius: 12,
    padding: 16,
    minHeight: 56,
    justifyContent: 'center',
  },
  locationPickerFilled: {
    borderColor: '#10b98150',
  },
  locationPlaceholder: {
    color: '#4b5563',
    fontSize: 15,
  },
  locationPickedName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  locationPickedAddress: {
    color: '#6b7280',
    fontSize: 12,
  },
  input: {
    backgroundColor: '#111128',
    borderWidth: 1,
    borderColor: '#1e2040',
    borderRadius: 12,
    padding: 16,
    color: '#fff',
    fontSize: 15,
  },
  priceCard: {
    backgroundColor: '#111128',
    borderWidth: 1,
    borderColor: '#1e2040',
    borderRadius: 14,
    padding: 20,
    marginTop: 24,
  },
  priceTitle: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 16,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  priceLabel: {
    color: '#6b7280',
    fontSize: 14,
  },
  priceValue: {
    color: '#d1d5db',
    fontSize: 14,
    fontWeight: '500',
  },
  priceTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#1e2040',
    paddingTop: 12,
    marginTop: 4,
  },
  priceTotalLabel: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  priceTotalValue: {
    color: '#10b981',
    fontSize: 18,
    fontWeight: '800',
  },
  earningsRow: {
    marginTop: 12,
    backgroundColor: '#0f1a0f',
    borderRadius: 8,
    padding: 10,
  },
  earningsText: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#10b981',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginTop: 28,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#1e2040',
  },
  cancelText: {
    color: '#10b981',
    fontSize: 15,
    width: 60,
  },
  pickerTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  pickerSubtitle: {
    color: '#6b7280',
    fontSize: 12,
    padding: 16,
    paddingBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#111128',
  },
  locationPin: {
    fontSize: 20,
  },
  locationName: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  

  locationAddress: {
    color: '#6b7280',
    fontSize: 12,
  },
  surgeBadge: {
    backgroundColor: '#7c2d1220',
    borderWidth: 1,
    borderColor: '#f59e0b40',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  surgeText: {
    color: '#f59e0b',
    fontSize: 12,
    fontWeight: '600',
  },

})