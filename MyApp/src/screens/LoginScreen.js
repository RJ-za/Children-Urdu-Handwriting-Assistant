import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ImageBackground,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

   const API_BASE_URL = 'http://192.168.100.97:8000/api';
//const API_BASE_URL = 'http://192.168.31.247:8000/api';

// const API_BASE_URL = 'http://172.17.80.221:8000/api';
export default function LoginScreen({ navigation }) {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleLogin = async () => {
    // Validation (mirrors Next.js logic)
    if (!formData.email.trim() || !formData.password.trim()) {
      setError('Username and password are required!');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const userData = {
        username: formData.email,
        password: formData.password,
      };

      const response = await fetch(`${API_BASE_URL}/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(userData),
      });

      const data = await response.json();
      console.log('Login response:', data);

      if (response.ok) {
        // ✅ SUCCESS — mirrors Next.js storage logic using AsyncStorage
        console.log('Login successful:', data);

        await AsyncStorage.setItem('token', data.token || '');
        await AsyncStorage.setItem('user', JSON.stringify(data.user));
        await AsyncStorage.setItem('username', data.user?.name || formData.email);
        await AsyncStorage.setItem('user_id', String(data.user?.id || ''));
        await AsyncStorage.setItem('login_message', data.message || '');
        await AsyncStorage.setItem('auth_data', JSON.stringify(data));

        // Navigate to Selection screen after login
        navigation.replace('Selection', {
          userId: data.user?.id,
          userName: data.user?.name || formData.email,
        });
      } else {
        setError(data.detail || 'Login failed');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Cannot connect to server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />

      <ImageBackground
        source={require('../assets/image/image.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Logo / App Name */}
            <View style={styles.logoContainer}>
              <Text style={styles.logoText}>📝</Text>
              <Text style={styles.appTitle}>Urdu Handwriting</Text>
              <Text style={styles.appSubtitle}>Assistant for Kids</Text>
            </View>

            {/* Form Card */}
            <View style={styles.formCard}>
              <Text style={styles.title}>خوش آمدید</Text>
              <Text style={styles.subtitle}>Welcome Back — Login to continue</Text>

              {/* Error Message */}
              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>⚠️ {error}</Text>
                </View>
              ) : null}

              {/* Email Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>ای میل (Email)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your email"
                  value={formData.email}
                  onChangeText={val => handleInputChange('email', val)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholderTextColor="#aaa"
                  editable={!loading}
                />
              </View>

              {/* Password Input */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>رمز عبور (Password)</Text>
                <View style={styles.passwordRow}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    placeholder="Enter your password"
                    value={formData.password}
                    onChangeText={val => handleInputChange('password', val)}
                    secureTextEntry={!showPassword}
                    placeholderTextColor="#aaa"
                    editable={!loading}
                  />
                  <TouchableOpacity
                    style={styles.eyeBtn}
                    onPress={() => setShowPassword(p => !p)}
                    disabled={loading}
                  >
                    <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Login Button */}
              <TouchableOpacity
                style={[styles.loginBtn, loading && styles.btnDisabled]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#000" />
                ) : (
                  <Text style={styles.loginBtnText}>لاگ ان (Login)</Text>
                )}
              </TouchableOpacity>

              {/* Signup Link */}
              <View style={styles.signupRow}>
                <Text style={styles.signupText}>Create Account? </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Signup')}
                  disabled={loading}
                >
                  <Text style={styles.signupLink}>signup</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1 },
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 40,
  },

  // Logo
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logoText: { fontSize: 60, marginBottom: 8 },
  appTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  appSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  // Card
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 22,
  },

  // Error
  errorBox: {
    backgroundColor: '#fff2f0',
    borderWidth: 1,
    borderColor: '#ffccc7',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: { color: '#ff4d4f', fontSize: 13, textAlign: 'center' },

  // Inputs
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 7 },
  input: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 15,
    color: '#333',
    textAlign: 'right',
  },
  passwordRow: { position: 'relative' },
  passwordInput: { paddingRight: 52 },
  eyeBtn: { position: 'absolute', right: 14, top: 14, zIndex: 10 },
  eyeIcon: { fontSize: 20 },

  // Button
  loginBtn: {
    backgroundColor: '#C8F547',
    borderRadius: 12,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    marginBottom: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 6,
  },
  btnDisabled: { backgroundColor: '#a0b536' },
  loginBtnText: { color: '#000', fontSize: 17, fontWeight: 'bold' },

  // Signup link
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signupText: { fontSize: 14, color: '#7f8c8d' },
  signupLink: { fontSize: 14, color: '#1890ff', fontWeight: '600' },
});