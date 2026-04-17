import { useState } from 'react'
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from 'react-native'
import { supabase } from '../../lib/supabase'
import type { Role } from '../../types'

export default function RegisterScreen({ navigation }: any) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('customer')
  const [loading, setLoading] = useState(false)

  async function handleRegister() {
    if (!fullName || !email || !password) {
      Alert.alert('Error', 'Please fill in all fields')
      return
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters')
      return
    }

    setLoading(true)

    // 1. Create auth user
    const { data, error } = await supabase.auth.signUp({ email, password })

    if (error) {
      Alert.alert('Registration failed', error.message)
      setLoading(false)
      return
    }

    if (!data.user) {
      Alert.alert('Error', 'Something went wrong')
      setLoading(false)
      return
    }

    // 2. Create profile row
    const { error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: data.user.id,
        full_name: fullName,
        role,
      })

    if (profileError) {
      Alert.alert('Error', profileError.message)
      setLoading(false)
      return
    }

    // 3. If courier, create courier row too
    if (role === 'courier') {
      await supabase
        .from('couriers')
        .insert({ id: data.user.id })
    }

    // Auth state change in App.tsx handles navigation automatically
    setLoading(false)
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.inner}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.emoji}>🚴</Text>
          <Text style={styles.title}>Create account</Text>
          <Text style={styles.subtitle}>Join Velox Berlin</Text>
        </View>

        {/* Role selector */}
        <Text style={styles.label}>I am a...</Text>
        <View style={styles.roleRow}>
          {(['customer', 'courier'] as Role[]).map(r => (
            <TouchableOpacity
              key={r}
              style={[styles.roleButton, role === r && styles.roleButtonActive]}
              onPress={() => setRole(r)}
            >
              <Text style={styles.roleEmoji}>
                {r === 'customer' ? '📦' : '🚴'}
              </Text>
              <Text style={[styles.roleText, role === r && styles.roleTextActive]}>
                {r === 'customer' ? 'Customer' : 'Courier'}
              </Text>
              <Text style={styles.roleSubtext}>
                {r === 'customer' ? 'Send packages' : 'Deliver packages'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Form */}
        <Text style={styles.label}>Full name</Text>
        <TextInput
          style={styles.input}
          placeholder="Max Mustermann"
          placeholderTextColor="#4b5563"
          value={fullName}
          onChangeText={setFullName}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          placeholder="you@example.com"
          placeholderTextColor="#4b5563"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Min. 6 characters"
          placeholderTextColor="#4b5563"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {role === 'courier' && (
          <View style={styles.courierNote}>
            <Text style={styles.courierNoteText}>
              🔍 Courier accounts need admin approval before going live. You can still explore the app.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleRegister}
          disabled={loading}
        >
          <Text style={styles.buttonText}>
            {loading ? 'Creating account...' : 'Create account'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkButton}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.linkText}>
            Already have an account?{' '}
            <Text style={styles.linkHighlight}>Sign in</Text>
          </Text>
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0f',
  },
  inner: {
    paddingHorizontal: 28,
    paddingTop: 80,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 36,
  },
  emoji: {
    fontSize: 40,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  label: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 16,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 8,
  },
  roleButton: {
    flex: 1,
    backgroundColor: '#111128',
    borderWidth: 1,
    borderColor: '#1e2040',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  roleButtonActive: {
    borderColor: '#10b981',
    backgroundColor: '#10b98115',
  },
  roleEmoji: {
    fontSize: 24,
    marginBottom: 4,
  },
  roleText: {
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '700',
  },
  roleTextActive: {
    color: '#10b981',
  },
  roleSubtext: {
    color: '#4b5563',
    fontSize: 11,
  },
  input: {
    backgroundColor: '#111128',
    borderWidth: 1,
    borderColor: '#1e2040',
    borderRadius: 12,
    padding: 16,
    color: '#ffffff',
    fontSize: 15,
  },
  courierNote: {
    backgroundColor: '#1a1a0a',
    borderWidth: 1,
    borderColor: '#f59e0b30',
    borderRadius: 10,
    padding: 12,
    marginTop: 16,
  },
  courierNoteText: {
    color: '#f59e0b',
    fontSize: 12,
    lineHeight: 18,
  },
  button: {
    backgroundColor: '#10b981',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  linkButton: {
    alignItems: 'center',
    marginTop: 16,
    padding: 8,
  },
  linkText: {
    color: '#6b7280',
    fontSize: 14,
  },
  linkHighlight: {
    color: '#10b981',
    fontWeight: '600',
  },
})