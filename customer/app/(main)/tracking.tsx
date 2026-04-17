import { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native'
import { supabase } from '../../lib/supabase'
import type { Order } from '../../types'

const STATUS_STEPS = [
  { key: 'pending',    label: 'Order placed',       emoji: '📦', desc: 'Looking for a courier...' },
  { key: 'accepted',   label: 'Courier assigned',   emoji: '🚴', desc: 'Courier is heading to pickup' },
  { key: 'picked_up', label: 'Package picked up',  emoji: '🛣️', desc: 'On the way to dropoff' },
  { key: 'delivered', label: 'Delivered!',          emoji: '✅', desc: 'Your package has arrived' },
]

function getStepIndex(status: string) {
  return STATUS_STEPS.findIndex(s => s.key === status)
}

export default function TrackingScreen({ navigation, route }: any) {
  const { orderId } = route.params
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch order once
    fetchOrder()

    // Subscribe to real-time changes on this order
    const channel = supabase
      .channel(`order-${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          setOrder(payload.new as Order)
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [orderId])

  async function fetchOrder() {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single()

    if (error) {
      Alert.alert('Error', 'Could not load order')
      navigation.goBack()
      return
    }

    setOrder(data)
    setLoading(false)
  }

  async function handleCancel() {
    Alert.alert(
      'Cancel order?',
      'This will cancel your delivery request.',
      [
        { text: 'Keep it', style: 'cancel' },
        {
          text: 'Cancel order',
          style: 'destructive',
          onPress: async () => {
            await supabase
              .from('orders')
              .update({
                status: 'cancelled',
                cancelled_at: new Date().toISOString(),
              })
              .eq('id', orderId)

            navigation.navigate('Home')
          },
        },
      ]
    )
  }

  if (loading || !order) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    )
  }

  const currentStepIndex = getStepIndex(order.status)
  const currentStep = STATUS_STEPS[currentStepIndex]
  const isDelivered = order.status === 'delivered'
  const isCancelled = order.status === 'cancelled'

  return (
    <View style={styles.container}>

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Live Tracking</Text>
        <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
      </View>

      {/* Status hero */}
      <View style={styles.statusHero}>
        <Text style={styles.statusEmoji}>
          {isCancelled ? '❌' : currentStep.emoji}
        </Text>
        <Text style={styles.statusLabel}>
          {isCancelled ? 'Order cancelled' : currentStep.label}
        </Text>
        <Text style={styles.statusDesc}>
          {isCancelled ? 'Your order was cancelled' : currentStep.desc}
        </Text>
      </View>

      {/* Progress steps */}
      {!isCancelled && (
        <View style={styles.stepsContainer}>
          {STATUS_STEPS.map((step, index) => {
            const isDone = index <= currentStepIndex
            const isActive = index === currentStepIndex
            return (
              <View key={step.key} style={styles.stepRow}>
                <View style={styles.stepLeft}>
                  <View style={[
                    styles.stepDot,
                    isDone && styles.stepDotDone,
                    isActive && styles.stepDotActive,
                  ]}>
                    {isDone && !isActive && (
                      <Text style={styles.stepDotCheck}>✓</Text>
                    )}
                  </View>
                  {index < STATUS_STEPS.length - 1 && (
                    <View style={[
                      styles.stepLine,
                      index < currentStepIndex && styles.stepLineDone,
                    ]} />
                  )}
                </View>
                <View style={styles.stepContent}>
                  <Text style={[
                    styles.stepLabel,
                    isActive && styles.stepLabelActive,
                    !isDone && styles.stepLabelInactive,
                  ]}>
                    {step.label}
                  </Text>
                </View>
              </View>
            )
          })}
        </View>
      )}

      {/* Order details */}
      <View style={styles.detailsCard}>
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>📍</Text>
          <View style={styles.detailText}>
            <Text style={styles.detailLabel}>Pickup</Text>
            <Text style={styles.detailValue}>{order.pickup_address}</Text>
          </View>
        </View>
        <View style={styles.detailDivider} />
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>🏁</Text>
          <View style={styles.detailText}>
            <Text style={styles.detailLabel}>Dropoff</Text>
            <Text style={styles.detailValue}>{order.dropoff_address}</Text>
          </View>
        </View>
        <View style={styles.detailDivider} />
        <View style={styles.detailRow}>
          <Text style={styles.detailIcon}>💶</Text>
          <View style={styles.detailText}>
            <Text style={styles.detailLabel}>Total paid</Text>
            <Text style={styles.detailValue}>€{order.price.toFixed(2)}</Text>
          </View>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {order.status === 'pending' && (
          <TouchableOpacity style={styles.cancelButton} onPress={handleCancel}>
            <Text style={styles.cancelText}>Cancel order</Text>
          </TouchableOpacity>
        )}

        {(isDelivered || isCancelled) && (
          <TouchableOpacity
            style={styles.doneButton}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.doneText}>Back to home</Text>
          </TouchableOpacity>
        )}
      </View>

    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    padding: 24,
    paddingTop: 60,
  },
  centered: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  headerTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
  },
  orderId: {
    color: '#4b5563',
    fontSize: 12,
    fontFamily: 'monospace',
  },
  statusHero: {
    alignItems: 'center',
    marginBottom: 36,
  },
  statusEmoji: {
    fontSize: 56,
    marginBottom: 12,
  },
  statusLabel: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  statusDesc: {
    color: '#6b7280',
    fontSize: 14,
  },
  stepsContainer: {
    marginBottom: 24,
    paddingLeft: 8,
  },
  stepRow: {
    flexDirection: 'row',
    gap: 16,
    minHeight: 48,
  },
  stepLeft: {
    alignItems: 'center',
    width: 20,
  },
  stepDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#1e2040',
    borderWidth: 2,
    borderColor: '#2a2a5a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDotDone: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  stepDotActive: {
    backgroundColor: '#0a0a0f',
    borderColor: '#10b981',
    borderWidth: 3,
  },
  stepDotCheck: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '800',
  },
  stepLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#1e2040',
    marginVertical: 2,
  },
  stepLineDone: {
    backgroundColor: '#10b981',
  },
  stepContent: {
    paddingBottom: 24,
    justifyContent: 'flex-start',
    paddingTop: 2,
  },
  stepLabel: {
    color: '#d1d5db',
    fontSize: 14,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: '#10b981',
  },
  stepLabelInactive: {
    color: '#374151',
  },
  detailsCard: {
    backgroundColor: '#111128',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1e2040',
    padding: 16,
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
    paddingVertical: 8,
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#1e2040',
  },
  detailIcon: {
    fontSize: 16,
    marginTop: 2,
  },
  detailText: {
    flex: 1,
  },
  detailLabel: {
    color: '#6b7280',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  detailValue: {
    color: '#d1d5db',
    fontSize: 13,
  },
  actions: {
    gap: 12,
  },
  cancelButton: {
    backgroundColor: '#1a0f0f',
    borderWidth: 1,
    borderColor: '#ef444430',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  cancelText: {
    color: '#ef4444',
    fontSize: 15,
    fontWeight: '600',
  },
  doneButton: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  doneText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
})