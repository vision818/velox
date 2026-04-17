import { useEffect, useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native'
import { supabase } from '../../lib/supabase'
import type { Order } from '../../types'

const STATUS_COLOR: Record<string, string> = {
  pending: '#f59e0b',
  accepted: '#3b82f6',
  picked_up: '#8b5cf6',
  delivered: '#10b981',
  cancelled: '#ef4444',
}

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  accepted: 'Accepted',
  picked_up: 'Picked up',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export default function HistoryScreen({ navigation }: any) {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchOrders()
  }, [])

  async function fetchOrders() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('orders')
      .select('*')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false })

    setOrders(data || [])
    setLoading(false)
  }

  function renderOrder({ item }: { item: Order }) {
    const color = STATUS_COLOR[item.status]
    const date = new Date(item.created_at).toLocaleDateString('de-DE', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })

    return (
      <TouchableOpacity
        style={styles.orderCard}
        onPress={() => {
          if (item.status !== 'delivered' && item.status !== 'cancelled') {
            navigation.navigate('Tracking', { orderId: item.id })
          }
        }}
      >
        {/* Top row */}
        <View style={styles.orderTop}>
          <Text style={styles.orderId}>
            #{item.id.slice(0, 8).toUpperCase()}
          </Text>
          <View style={[styles.statusBadge, { backgroundColor: `${color}20`, borderColor: `${color}40` }]}>
            <Text style={[styles.statusText, { color }]}>
              {STATUS_LABEL[item.status]}
            </Text>
          </View>
        </View>

        {/* Route */}
        <View style={styles.routeRow}>
          <Text style={styles.routeIcon}>📍</Text>
          <Text style={styles.routeText} numberOfLines={1}>
            {item.pickup_address}
          </Text>
        </View>
        <View style={styles.routeLine} />
        <View style={styles.routeRow}>
          <Text style={styles.routeIcon}>🏁</Text>
          <Text style={styles.routeText} numberOfLines={1}>
            {item.dropoff_address}
          </Text>
        </View>

        {/* Bottom row */}
        <View style={styles.orderBottom}>
          <Text style={styles.orderDate}>{date}</Text>
          <Text style={styles.orderPrice}>€{item.price.toFixed(2)}</Text>
        </View>
      </TouchableOpacity>
    )
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#10b981" />
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Order History</Text>
      </View>

      {orders.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>📭</Text>
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptySubtitle}>
            Your deliveries will appear here
          </Text>
          <TouchableOpacity
            style={styles.newOrderButton}
            onPress={() => navigation.navigate('Booking')}
          >
            <Text style={styles.newOrderText}>Place first order</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={item => item.id}
          renderItem={renderOrder}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    paddingTop: 60,
  },
  centered: {
    flex: 1,
    backgroundColor: '#0a0a0f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 24,
    marginBottom: 24,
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
  list: {
    padding: 24,
    paddingTop: 0,
    gap: 12,
  },
  orderCard: {
    backgroundColor: '#111128',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#1e2040',
    padding: 16,
  },
  orderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  orderId: {
    color: '#4b5563',
    fontSize: 12,
    fontFamily: 'monospace',
    fontWeight: '600',
  },
  statusBadge: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  routeIcon: {
    fontSize: 14,
    width: 20,
  },
  routeText: {
    color: '#d1d5db',
    fontSize: 13,
    flex: 1,
  },
  routeLine: {
    width: 2,
    height: 12,
    backgroundColor: '#1e2040',
    marginLeft: 9,
    marginVertical: 3,
  },
  orderBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#1e2040',
  },
  orderDate: {
    color: '#4b5563',
    fontSize: 12,
  },
  orderPrice: {
    color: '#10b981',
    fontSize: 16,
    fontWeight: '800',
  },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyEmoji: {
    fontSize: 56,
    marginBottom: 16,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptySubtitle: {
    color: '#6b7280',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 32,
  },
  newOrderButton: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  newOrderText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
})