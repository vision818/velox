import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
import 'react-native-url-polyfill/auto'

const SUPABASE_URL = 'https://swsnnvvlgjlanlimuneo.supabase.co'
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN3c25udnZsZ2psYW5saW11bmVvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzNTM5NTMsImV4cCI6MjA5MTkyOTk1M30.cKdPwDwup5GhseY1PXSOg8wtIxIvT_XzHGxc0pSlkvw'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})