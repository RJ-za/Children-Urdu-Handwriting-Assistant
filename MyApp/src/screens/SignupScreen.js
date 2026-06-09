import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  Alert,
  ImageBackground,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary } from 'react-native-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';

 const API_BASE_URL = 'http://192.168.100.97:8000/api';
//const API_BASE_URL = 'http://192.168.31.247:8000/api';
//  const API_BASE_URL = 'http://172.17.80.221:8000/api';
export default function SignupScreen({ navigation }) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    pin: '', // ✅ Added missing pin field
  });
  const [dob, setDob] = useState(null); // Date object
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [profileImage, setProfileImage] = useState(null); // For preview only
  const [imageFile, setImageFile] = useState(null); // ✅ For actual upload
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [createLearner, setCreateLearner] = useState(false);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // ── Profile image picker ──────────────────────────────────────────────────
  const handlePickImage = () => {
    launchImageLibrary(
      { 
        mediaType: 'photo', 
        quality: 0.8, 
        selectionLimit: 1,
        includeBase64: false, // We'll use the file URI
      },
      (response) => {
        if (response.didCancel) return;
        if (response.errorCode) {
          Alert.alert('Error', response.errorMessage || 'Could not open image picker');
          return;
        }
        if (response.assets && response.assets.length > 0) {
          const asset = response.assets[0];
          setProfileImage(asset.uri); // For preview
          setImageFile({
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            name: asset.fileName || 'profile_image.jpg',
          }); // ✅ Store file info for upload
        }
      }
    );
  };

  // ✅ Format date as YYYY-MM-DD (matching Next.js)
  const formatDateForAPI = (date) => {
    if (!date) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Format date for display only
  const formatDateForDisplay = (date) => {
    if (!date) return '';
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios'); // keep open on iOS
    if (selectedDate) {
      setDob(selectedDate);
    }
  };

  // ── Create learner (mirrors Next.js createLearnerForUser) ─────────────────
  const createLearnerForUser = async (userId, token) => {
    try {
      const learnerData = {
        type: 'user',
        user: userId,
        child: null,
      };

      const learnerResponse = await fetch(`${API_BASE_URL}/learners/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${token}`,
        },
        body: JSON.stringify(learnerData),
      });

      if (learnerResponse.ok) {
        console.log('Learner created successfully');
      } else {
        const errData = await learnerResponse.json();
        console.log('Learner creation failed:', errData);
      }
    } catch (err) {
      console.error('Error creating learner:', err);
    }
  };

  // ── Main submit handler (NOW MATCHES Next.js EXACTLY) ────────────────────
  const handleSubmit = async () => {
    // Validation (mirrors Next.js)
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords don't match!");
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters!');
      return;
    }

    if (!formData.name.trim()) {
      setError('Name is required!');
      return;
    }

    if (!formData.email.trim()) {
      setError('Email is required!');
      return;
    }

    if (!dob) {
      setError('تاریخ پیدائش درج کریں (Date of birth is required)!');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // ✅ Use FormData to send image file (EXACTLY like Next.js)
      const submitData = new FormData();
      submitData.append('name', formData.name);
      submitData.append('email', formData.email);
      submitData.append('password', formData.password);
      submitData.append('date_of_birth', formatDateForAPI(dob)); // ✅ Send as YYYY-MM-DD string
      
      // ✅ Add pin if provided (matching Next.js)
      if (formData.pin) {
        submitData.append('pin', formData.pin);
      }
      
      // ✅ Add image if selected (matching Next.js)
      if (imageFile) {
        submitData.append('image', {
          uri: imageFile.uri,
          type: imageFile.type,
          name: imageFile.name,
        });
      }

      const response = await fetch(`${API_BASE_URL}/register/`, {
        method: 'POST',
        // ✅ Do NOT set Content-Type header; fetch will set it with boundary for FormData
        headers: {
          Accept: 'application/json',
        },
        body: submitData,
      });

      const data = await response.json();
      console.log('Register response:', data);

      if (response.ok) {
        const token = data.token;

        // Check different possible response structures (mirrors Next.js)
        let userId = null;
        if (data.user && data.user.id) {
          userId = data.user.id;
        } else if (data.id) {
          userId = data.id;
        }

        if (createLearner && userId) {
          await createLearnerForUser(userId, token);
        }

        // Store data (mirrors Next.js localStorage → AsyncStorage)
        if (token) await AsyncStorage.setItem('token', token);
        if (userId) await AsyncStorage.setItem('user_id', String(userId));
        if (data.user) await AsyncStorage.setItem('user', JSON.stringify(data.user));

        setSuccess(true);

        // Reset form (matching Next.js)
        setFormData({ name: '', email: '', password: '', confirmPassword: '', pin: '' });
        setDob(null);
        setProfileImage(null);
        setImageFile(null); // ✅ Clear image file
        setCreateLearner(false);

        // Redirect to login after 2 seconds (mirrors Next.js setTimeout)
        setTimeout(() => {
          navigation.navigate('Login');
        }, 2000);
      } else {
        // Handle Django validation errors (mirrors Next.js error parsing)
        if (data.email) {
          setError(`Email: ${Array.isArray(data.email) ? data.email.join(', ') : data.email}`);
        } else if (data.password) {
          setError(`Password: ${Array.isArray(data.password) ? data.password.join(', ') : data.password}`);
        } else if (data.name) {
          setError(`Name: ${Array.isArray(data.name) ? data.name.join(', ') : data.name}`);
        } else if (data.detail) {
          setError(data.detail);
        } else {
          setError('Registration failed. Please try again.');
        }
      }
    } catch (err) {
      console.error('Signup error:', err);
      setError('Cannot connect to server. Make sure Django is running.');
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
        {/* Back Button */}
        <View style={styles.backBtnContainer}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backBtnText}>← Back to Login</Text>
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.formCard}>
              <Text style={styles.title}>Create New Account</Text>
              <Text style={styles.subtitle}>اندراج — Register to get started</Text>

              {/* ── Profile Image ─────────────────────────── */}
              <TouchableOpacity
                style={styles.imageContainer}
                onPress={handlePickImage}
                disabled={loading || success}
                activeOpacity={0.8}
              >
                {profileImage ? (
                  <Image source={{ uri: profileImage }} style={styles.profileImage} />
                ) : (
                  <View style={styles.imagePlaceholder}>
                    <Text style={styles.imagePlaceholderIcon}>📷</Text>
                    <Text style={styles.imagePlaceholderText}>Upload Photo</Text>
                  </View>
                )}
              </TouchableOpacity>

              {/* ── Status Messages ───────────────────────── */}
              {success && (
                <View style={styles.successBox}>
                  <Text style={styles.successText}>
                    ✅ Account created successfully! Redirecting to login...
                  </Text>
                </View>
              )}

              {error ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>⚠️ {error}</Text>
                </View>
              ) : null}

              {/* ── Form Fields ───────────────────────────── */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>نام (Name)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your name"
                  value={formData.name}
                  onChangeText={val => handleInputChange('name', val)}
                  placeholderTextColor="#aaa"
                  editable={!loading && !success}
                />
              </View>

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
                  editable={!loading && !success}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>تاریخ پیدائش (Date of Birth)</Text>
                <TouchableOpacity
                  style={styles.dobButton}
                  onPress={() => setShowDatePicker(true)}
                  disabled={loading || success}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.dobButtonText, !dob && styles.dobPlaceholder]}>
                    {dob ? `📅  ${formatDateForDisplay(dob)}` : '📅  تاریخ منتخب کریں'}
                  </Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    value={dob || new Date(2000, 0, 1)}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
                    maximumDate={new Date()}
                    minimumDate={new Date(1940, 0, 1)}
                    onChange={onDateChange}
                  />
                )}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>رمز عبور (Password)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Min. 6 characters"
                  value={formData.password}
                  onChangeText={val => handleInputChange('password', val)}
                  secureTextEntry
                  placeholderTextColor="#aaa"
                  editable={!loading && !success}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>تصدیق رمز عبور (Confirm Password)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Re-enter your password"
                  value={formData.confirmPassword}
                  onChangeText={val => handleInputChange('confirmPassword', val)}
                  secureTextEntry
                  placeholderTextColor="#aaa"
                  editable={!loading && !success}
                />
              </View>

              {/* ✅ Added PIN field (matching Next.js) */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>پن (PIN) – Optional</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter PIN (optional)"
                  value={formData.pin}
                  onChangeText={val => handleInputChange('pin', val)}
                  keyboardType="numeric"
                  maxLength={6}
                  placeholderTextColor="#aaa"
                  editable={!loading && !success}
                />
              </View>

              {/* ── Learner Checkbox (mirrors Next.js) ────── */}
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setCreateLearner(p => !p)}
                disabled={loading || success}
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, createLearner && styles.checkboxChecked]}>
                  {createLearner && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <Text style={styles.checkboxLabel}>
                  اسے بطور سیکھنے والا بھی شامل کریں
                </Text>
              </TouchableOpacity>

              {/* ── Submit Button ─────────────────────────── */}
              <TouchableOpacity
                style={[styles.registerBtn, (loading || success) && styles.btnDisabled]}
                onPress={handleSubmit}
                disabled={loading || success}
                activeOpacity={0.85}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.registerBtnText}>اندراج (Register)</Text>
                )}
              </TouchableOpacity>

              {/* ── Login Link ────────────────────────────── */}
              <View style={styles.loginRow}>
                <Text style={styles.loginText}>Already have an account? </Text>
                <TouchableOpacity
                  onPress={() => navigation.navigate('Login')}
                  disabled={loading}
                >
                  <Text style={styles.loginLink}>Login</Text>
                </TouchableOpacity>
              </View>

              {/* API debug info (mirrors Next.js apiInfo) */}
              <Text style={styles.apiInfo}>
                API: POST {API_BASE_URL}/register/
              </Text>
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

  backBtnContainer: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 20,
  },
  backBtn: {
    backgroundColor: 'rgba(24,144,255,0.9)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    elevation: 4,
  },
  backBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 80,
  },

  // Card
  formCard: {
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1890ff',
    textAlign: 'center',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 20,
  },

  // Profile image
  imageContainer: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: '#1890ff',
    alignSelf: 'center',
    overflow: 'hidden',
    marginBottom: 18,
    backgroundColor: '#f5f5f5',
  },
  profileImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderIcon: { fontSize: 28, marginBottom: 4 },
  imagePlaceholderText: { fontSize: 11, color: '#999' },

  // Status boxes
  successBox: {
    backgroundColor: '#f6ffed',
    borderWidth: 1,
    borderColor: '#b7eb8f',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  successText: { color: '#52c41a', fontSize: 13, textAlign: 'center' },
  errorBox: {
    backgroundColor: '#fff2f0',
    borderWidth: 1,
    borderColor: '#ffccc7',
    borderRadius: 8,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: '#ff4d4f', fontSize: 13, textAlign: 'center' },

  // Inputs
  inputGroup: { marginBottom: 15 },
  label: { fontSize: 13, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1.5,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 13,
    fontSize: 15,
    color: '#333',
    textAlign: 'right',
  },

  // Checkbox (mirrors Next.js checkboxGroup)
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 10,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 2,
    borderColor: '#1890ff',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  checkboxChecked: { backgroundColor: '#1890ff' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  checkboxLabel: {
    fontSize: 13,
    color: '#333',
    flex: 1,
    textAlign: 'right',
  },

  // Register button
  registerBtn: {
    backgroundColor: '#1890ff',
    borderRadius: 12,
    paddingVertical: 17,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 6,
  },
  btnDisabled: { backgroundColor: '#bae7ff' },
  registerBtnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  // Login link
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loginText: { fontSize: 14, color: '#7f8c8d' },
  loginLink: { fontSize: 14, color: '#1890ff', fontWeight: '600' },

  // DOB picker
  dobButton: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1.5,
    borderColor: '#1890ff',
    borderRadius: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dobButtonText: {
    fontSize: 15,
    color: '#333',
    flex: 1,
    textAlign: 'right',
  },
  dobPlaceholder: {
    color: '#aaa',
  },

  // API info
  apiInfo: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 10,
    color: '#bbb',
  },
});