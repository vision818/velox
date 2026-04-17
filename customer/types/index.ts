export type Role = 'customer' | 'courier' | 'admin'

export type OrderStatus = 
  | 'pending' 
  | 'accepted' 
  | 'picked_up' 
  | 'delivered' 
  | 'cancelled'

export interface Profile {
  id: string
  full_name: string
  phone: string | null
  avatar_url: string | null
  role: Role
  created_at: string
}

export interface Courier {
  id: string
  is_online: boolean
  is_approved: boolean
  current_lat: number | null
  current_lng: number | null
  rating_avg: number
  total_deliveries: number
  total_earnings: number
}

export interface Order {
  id: string
  customer_id: string
  courier_id: string | null
  pickup_address: string
  pickup_lat: number
  pickup_lng: number
  dropoff_address: string
  dropoff_lat: number
  dropoff_lng: number
  distance_km: number
  price: number
  platform_fee: number
  courier_earnings: number
  item_description: string | null
  status: OrderStatus
  accepted_at: string | null
  picked_up_at: string | null
  delivered_at: string | null
  cancelled_at: string | null
  created_at: string
}

export interface Rating {
  id: string
  order_id: string
  customer_id: string
  courier_id: string
  stars: number
  comment: string | null
  created_at: string
}

// For displaying order with joined profile data
export interface OrderWithProfiles extends Order {
  customer?: Profile
  courier?: Profile
}