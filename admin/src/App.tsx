import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  'https://swsnnvvlgjlanlimuneo.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3c25udnZsZ2psYW5saW11bmVvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNTM5NTMsImV4cCI6MjA5MTkyOTk1M30.cKdPwDwup5GhseY1PXSOg8wtIxIvT_XzHGxc0pSlkvw'
)

const STATUS_COLOR: Record<string, string> = {
  pending: '#f59e0b',
  accepted: '#3b82f6',
  picked_up: '#8b5cf6',
  delivered: '#10b981',
  cancelled: '#ef4444',
}

export default function App() {
  const [orders, setOrders] = useState<any[]>([])
  const [couriers, setCouriers] = useState<any[]>([])
  const [tab, setTab] = useState<'orders' | 'couriers'>('orders')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchData()

    // Real-time updates
    const channel = supabase
      .channel('admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, fetchData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'couriers' }, fetchData)
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function fetchData() {
    const [{ data: ordersData }, { data: couriersData }] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('couriers').select('*, profiles(full_name)').order('total_earnings', { ascending: false }),
    ])
    setOrders(ordersData || [])
    setCouriers(couriersData || [])
    setLoading(false)
  }

  async function approveCourier(id: string) {
    await supabase.from('couriers').update({ is_approved: true }).eq('id', id)
    fetchData()
  }

  // Stats
  const totalRevenue = orders
    .filter(o => o.status === 'delivered')
    .reduce((sum, o) => sum + Number(o.platform_fee), 0)

  const totalOrders = orders.length
  const deliveredOrders = orders.filter(o => o.status === 'delivered').length
  const pendingOrders = orders.filter(o => o.status === 'pending').length
  const onlineCouriers = couriers.filter(c => c.is_online).length

  if (loading) {
    return (
      <div style={styles.centered}>
        <div style={styles.spinner}>🚴</div>
        <p style={{ color: '#6b7280' }}>Loading Velox Admin...</p>
      </div>
    )
  }

  return (
    <div style={styles.app}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        <div style={styles.logo}>
          <span style={{ fontSize: 24 }}>🚴</span>
          <div>
            <div style={styles.logoTitle}>Velox</div>
            <div style={styles.logoSub}>Admin Panel</div>
          </div>
        </div>

        {/* Nav */}
        {(['orders', 'couriers'] as const).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              ...styles.navButton,
              ...(tab === t ? styles.navButtonActive : {}),
            }}
          >
            {t === 'orders' ? '📦 Orders' : '🚴 Couriers'}
          </button>
        ))}

        {/* Stats */}
        <div style={styles.sidebarStats}>
          <div style={styles.statRow}>
            <span style={styles.statLabel}>Platform revenue</span>
            <span style={styles.statValue}>€{totalRevenue.toFixed(2)}</span>
          </div>
          <div style={styles.statRow}>
            <span style={styles.statLabel}>Total orders</span>
            <span style={styles.statValue}>{totalOrders}</span>
          </div>
          <div style={styles.statRow}>
            <span style={styles.statLabel}>Delivered</span>
            <span style={{ ...styles.statValue, color: '#10b981' }}>{deliveredOrders}</span>
          </div>
          <div style={styles.statRow}>
            <span style={styles.statLabel}>Pending</span>
            <span style={{ ...styles.statValue, color: '#f59e0b' }}>{pendingOrders}</span>
          </div>
          <div style={styles.statRow}>
            <span style={styles.statLabel}>Online couriers</span>
            <span style={{ ...styles.statValue, color: '#10b981' }}>{onlineCouriers}</span>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div style={styles.main}>
        <div style={styles.mainHeader}>
          <h1 style={styles.mainTitle}>
            {tab === 'orders' ? '📦 All Orders' : '🚴 Couriers'}
          </h1>
          <button onClick={fetchData} style={styles.refreshButton}>↻ Refresh</button>
        </div>

        {/* Orders tab */}
        {tab === 'orders' && (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {['Order ID', 'Pickup', 'Dropoff', 'Distance', 'Price', 'Status', 'Created'].map(h => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.map(order => (
                  <tr key={order.id} style={styles.tr}>
                    <td style={styles.td}>
                      <span style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</span>
                    </td>
                    <td style={{ ...styles.td, maxWidth: 160 }}>
                      <span style={styles.address}>{order.pickup_address}</span>
                    </td>
                    <td style={{ ...styles.td, maxWidth: 160 }}>
                      <span style={styles.address}>{order.dropoff_address}</span>
                    </td>
                    <td style={styles.td}>{order.distance_km} km</td>
                    <td style={styles.td}>€{Number(order.price).toFixed(2)}</td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.badge,
                        backgroundColor: `${STATUS_COLOR[order.status]}20`,
                        color: STATUS_COLOR[order.status],
                        border: `1px solid ${STATUS_COLOR[order.status]}40`,
                      }}>
                        {order.status}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <span style={styles.date}>
                        {new Date(order.created_at).toLocaleDateString('de-DE', {
                          day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Couriers tab */}
        {tab === 'couriers' && (
          <div style={styles.tableWrapper}>
            <table style={styles.table}>
              <thead>
                <tr>
                  {['Name', 'Status', 'Approved', 'Deliveries', 'Earnings', 'Rating', 'Action'].map(h => (
                    <th key={h} style={styles.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {couriers.map(courier => (
                  <tr key={courier.id} style={styles.tr}>
                    <td style={styles.td}>
                      <span style={styles.courierName}>
                        {courier.profiles?.full_name || 'Unknown'}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.badge,
                        backgroundColor: courier.is_online ? '#10b98120' : '#37414120',
                        color: courier.is_online ? '#10b981' : '#6b7280',
                        border: `1px solid ${courier.is_online ? '#10b98140' : '#37414140'}`,
                      }}>
                        {courier.is_online ? '● Online' : '○ Offline'}
                      </span>
                    </td>
                    <td style={styles.td}>
                      <span style={{
                        ...styles.badge,
                        backgroundColor: courier.is_approved ? '#10b98120' : '#ef444420',
                        color: courier.is_approved ? '#10b981' : '#ef4444',
                        border: `1px solid ${courier.is_approved ? '#10b98140' : '#ef444440'}`,
                      }}>
                        {courier.is_approved ? '✓ Approved' : '✗ Pending'}
                      </span>
                    </td>
                    <td style={styles.td}>{courier.total_deliveries}</td>
                    <td style={styles.td}>€{Number(courier.total_earnings).toFixed(2)}</td>
                    <td style={styles.td}>⭐ {Number(courier.rating_avg).toFixed(1)}</td>
                    <td style={styles.td}>
                      {!courier.is_approved && (
                        <button
                          onClick={() => approveCourier(courier.id)}
                          style={styles.approveButton}
                        >
                          Approve
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

const styles: Record<string, React.CSSProperties> = {
  app: {
    display: 'flex',
    minHeight: '100vh',
    backgroundColor: '#0a0a0f',
    fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
  },
  centered: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    backgroundColor: '#0a0a0f',
  },
  spinner: {
    fontSize: 48,
    marginBottom: 16,
  },
  sidebar: {
    width: 240,
    backgroundColor: '#0d0d1a',
    borderRight: '1px solid #1e2040',
    padding: '24px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    marginBottom: 24,
    paddingLeft: 8,
  },
  logoTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 800,
  },
  logoSub: {
    color: '#6b7280',
    fontSize: 11,
  },
  navButton: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#6b7280',
    padding: '10px 12px',
    borderRadius: 8,
    cursor: 'pointer',
    textAlign: 'left',
    fontSize: 14,
    fontWeight: 600,
  },
  navButtonActive: {
    backgroundColor: '#111128',
    color: '#fff',
  },
  sidebarStats: {
    marginTop: 'auto',
    backgroundColor: '#111128',
    borderRadius: 12,
    padding: 16,
    border: '1px solid #1e2040',
  },
  statRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statLabel: {
    color: '#6b7280',
    fontSize: 12,
  },
  statValue: {
    color: '#fff',
    fontSize: 13,
    fontWeight: 700,
  },
  main: {
    marginLeft: 240,
    flex: 1,
    padding: 32,
  },
  mainHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  mainTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 800,
    margin: 0,
  },
  refreshButton: {
    backgroundColor: '#111128',
    border: '1px solid #1e2040',
    color: '#9ca3af',
    padding: '8px 16px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 13,
    fontWeight: 600,
  },
  tableWrapper: {
    backgroundColor: '#111128',
    borderRadius: 14,
    border: '1px solid #1e2040',
    overflow: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    color: '#6b7280',
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    padding: '12px 16px',
    textAlign: 'left',
    borderBottom: '1px solid #1e2040',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid #1a1a30',
  },
  td: {
    padding: '12px 16px',
    color: '#d1d5db',
    fontSize: 13,
    verticalAlign: 'middle',
  },
  orderId: {
    fontFamily: 'monospace',
    color: '#6b7280',
    fontSize: 12,
  },
  address: {
    display: 'block',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    maxWidth: 160,
  },
  badge: {
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 700,
  },
  date: {
    color: '#6b7280',
    fontSize: 11,
  },
  courierName: {
    color: '#fff',
    fontWeight: 600,
  },
  approveButton: {
    backgroundColor: '#10b981',
    border: 'none',
    color: '#fff',
    padding: '6px 14px',
    borderRadius: 6,
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 700,
  },
}