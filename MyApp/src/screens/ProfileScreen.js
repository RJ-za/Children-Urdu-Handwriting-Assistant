import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
  TextInput,
  Image,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { launchImageLibrary } from 'react-native-image-picker';

 const API_BASE_URL = 'http://192.168.100.97:8000/api';
//const API_BASE_URL = 'http://192.168.31.247:8000/api';
// const API_BASE_URL = 'http://192.168.100.97:8000/api';
// ── Helper Functions ────────────────────────────────────────────────────────
const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith('http')) return imagePath;
  return `${API_BASE_URL.replace('/api', '')}${imagePath}`;
};

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

const formatDateForDisplay = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const formatDateForAPI = (date) => {
  if (!date) return '';
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function ProfileScreen({ navigation, route }) {
  const {
    userId: paramUserId,
    userName: paramUserName,
    userEmail: paramUserEmail,
    userDateOfBirth: paramUserDateOfBirth,
    learnerId: paramLearnerId,
  } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);

  // Profile data
  const [profile, setProfile] = useState({
    id: paramUserId || null,
    name: paramUserName || '',
    email: paramUserEmail || '',
    date_of_birth: paramUserDateOfBirth || null,
    image: null,
    learnerId: paramLearnerId || null,
  });

  // Editable fields
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editDob, setEditDob] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  // ✅ Image states
  const [profileImage, setProfileImage] = useState(null); // For preview URI
  const [imageFile, setImageFile] = useState(null); // For upload

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [])
  );

  // ── Load profile data ─────────────────────────────────────────────────────
  const loadProfile = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const userStr = await AsyncStorage.getItem('user');

      if (!token || !userStr) {
        navigation.replace('Login');
        return;
      }

      let storedUser;
      try {
        storedUser = JSON.parse(userStr);
      } catch {
        navigation.replace('Login');
        return;
      }

      const resolvedId = paramUserId || storedUser?.id;
      if (!resolvedId) {
        setProfile({
          id: storedUser?.id,
          name: storedUser?.name || '',
          email: storedUser?.email || '',
          date_of_birth: storedUser?.date_of_birth || null,
          image: storedUser?.image || null,
          learnerId: paramLearnerId || null,
        });
        setLoading(false);
        return;
      }

      const response = await fetch(`${API_BASE_URL}/user/${resolvedId}/`, {
        headers: {
          Authorization: `Token ${token}`,
          Accept: 'application/json',
        },
      });

      console.log('Profile fetch status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Profile data received:', data);

        const fresh = {
          id: data.id || resolvedId,
          name: data.name || data.username || storedUser?.name || '',
          email: data.email || storedUser?.email || '',
          date_of_birth: data.date_of_birth || storedUser?.date_of_birth || null,
          image: data.image || storedUser?.image || null,
          learnerId: paramLearnerId || null,
        };
        setProfile(fresh);

        await AsyncStorage.setItem(
          'user',
          JSON.stringify({ ...storedUser, ...data })
        );
      } else {
        console.warn('Profile API returned', response.status, '— using stored data');
        setProfile({
          id: storedUser?.id,
          name: storedUser?.name || '',
          email: storedUser?.email || '',
          date_of_birth: storedUser?.date_of_birth || null,
          image: storedUser?.image || null,
          learnerId: paramLearnerId || null,
        });
      }
    } catch (err) {
      console.error('loadProfile error:', err.message);
      try {
        const userStr = await AsyncStorage.getItem('user');
        if (userStr) {
          const storedUser = JSON.parse(userStr);
          setProfile({
            id: storedUser?.id,
            name: storedUser?.name || '',
            email: storedUser?.email || '',
            date_of_birth: storedUser?.date_of_birth || null,
            image: storedUser?.image || null,
            learnerId: paramLearnerId || null,
          });
        }
      } catch (_) {}
      Alert.alert('خرابی', 'پروفائل لوڈ نہیں ہو سکی۔');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Image picker function
  const handlePickImage = () => {
    launchImageLibrary(
      { 
        mediaType: 'photo', 
        quality: 0.8, 
        selectionLimit: 1,
        maxWidth: 500,
        maxHeight: 500,
      },
      (response) => {
        if (response.didCancel) return;
        if (response.errorCode) {
          Alert.alert('خرابی', 'تصویر منتخب کرنے میں مسئلہ ہوا۔');
          return;
        }
        if (response.assets && response.assets.length > 0) {
          const asset = response.assets[0];
          setProfileImage(asset.uri); // For preview
          setImageFile({
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            name: asset.fileName || 'profile_image.jpg',
          });
        }
      }
    );
  };

  // ✅ Remove selected image
  const handleRemoveImage = () => {
    setProfileImage(null);
    setImageFile(null);
  };

  // ── Enter edit mode ────────────────────────────────────────────────────────
  const startEdit = () => {
    setEditName(profile.name);
    setEditEmail(profile.email);
    setEditDob(profile.date_of_birth ? new Date(profile.date_of_birth) : null);
    setProfileImage(null); // Reset preview
    setImageFile(null); // Reset file
    setEditMode(true);
  };

  // ── Save updated profile ───────────────────────────────────────────────────
  const saveProfile = async () => {
    if (!editName.trim()) {
      Alert.alert('خرابی', 'نام خالی نہیں ہو سکتا۔');
      return;
    }

    setSaving(true);
    try {
      const token = await AsyncStorage.getItem('token');
      
      // ✅ Use FormData for image upload
      const submitData = new FormData();
      submitData.append('name', editName.trim());
      
      if (editDob) {
        submitData.append('date_of_birth', formatDateForAPI(editDob));
      }
      
      // Only include email if changed
      if (editEmail.trim() !== profile.email) {
        submitData.append('email', editEmail.trim());
      }

      // ✅ Add image if selected
      if (imageFile) {
        submitData.append('image', {
          uri: imageFile.uri,
          type: imageFile.type,
          name: imageFile.name,
        });
      }

      const response = await fetch(`${API_BASE_URL}/user/update/${profile.id}/`, {
        method: 'PUT',
        headers: {
          Authorization: `Token ${token}`,
          Accept: 'application/json',
        },
        body: submitData,
      });

      console.log('Update status:', response.status);

      if (response.ok) {
        const updated = await response.json();
        const fresh = {
          ...profile,
          name: updated.name || editName.trim(),
          email: updated.email || editEmail.trim(),
          date_of_birth: updated.date_of_birth || formatDateForAPI(editDob),
          image: updated.image || profile.image,
        };
        setProfile(fresh);

        const userStr = await AsyncStorage.getItem('user');
        if (userStr) {
          const storedUser = JSON.parse(userStr);
          await AsyncStorage.setItem(
            'user',
            JSON.stringify({ ...storedUser, ...updated })
          );
        }

        // Clear image states
        setImageFile(null);
        setProfileImage(null);
        setEditMode(false);
        Alert.alert('کامیابی', 'پروفائل کامیابی سے اپ ڈیٹ ہو گئی۔');
      } else {
        const errText = await response.text();
        console.error('Update failed:', errText);
        Alert.alert('خرابی', 'پروفائل اپ ڈیٹ نہیں ہو سکی۔');
      }
    } catch (err) {
      console.error('saveProfile error:', err.message);
      Alert.alert('خرابی', 'سرور سے رابطہ نہیں ہو سکا۔');
    } finally {
      setSaving(false);
    }
  };

  // Date picker handler
  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setEditDob(selectedDate);
    }
  };

  // ── Loading ────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ActivityIndicator size="large" color="#C8F547" />
        <Text style={styles.loadingText}>پروفائل لوڈ ہو رہی ہے...</Text>
      </SafeAreaView>
    );
  }

  // ✅ Determine which image to show
  const displayImage = profileImage || getImageUrl(profile.image);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← واپس</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>میری پروفائل</Text>
        <TouchableOpacity
          style={styles.editBtn}
          onPress={editMode ? saveProfile : startEdit}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator size="small" color="#2c3e50" />
          ) : (
            <Text style={styles.editBtnText}>
              {editMode ? '✔ محفوظ کریں' : '✏️ تبدیل کریں'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* ── Avatar Section with Edit Option ───────────────────────────── */}
        <View style={styles.avatarContainer}>
          <TouchableOpacity 
            style={styles.avatarCircle}
            onPress={editMode ? handlePickImage : null}
            disabled={!editMode}
            activeOpacity={editMode ? 0.7 : 1}
          >
            {displayImage ? (
              <Image
                source={{ uri: displayImage }}
                style={styles.avatarImage}
              />
            ) : (
              <Text style={styles.avatarText}>
                {profile.name?.charAt(0)?.toUpperCase() || '👤'}
              </Text>
            )}
            {/* ✅ Camera icon overlay when in edit mode */}
            {editMode && (
              <View style={styles.cameraOverlay}>
                <Text style={styles.cameraIcon}>📷</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* ✅ Image action buttons in edit mode */}
          {editMode && (
            <View style={styles.imageActions}>
              <TouchableOpacity 
                style={styles.imageActionBtn}
                onPress={handlePickImage}
              >
                <Text style={styles.imageActionBtnText}>📷 تصویر منتخب کریں</Text>
              </TouchableOpacity>
              {profileImage && (
                <TouchableOpacity 
                  style={[styles.imageActionBtn, styles.removeImageBtn]}
                  onPress={handleRemoveImage}
                >
                  <Text style={styles.removeImageBtnText}>✕ ہٹائیں</Text>
                </TouchableOpacity>
              )}
            </View>
          )}

          <Text style={styles.avatarName}>{profile.name || 'نامعلوم'}</Text>
          <Text style={styles.avatarEmail}>{profile.email || '—'}</Text>
        </View>

        {/* ── Info Card ─────────────────────────────────────────────────── */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📋 ذاتی معلومات</Text>

          {/* Name */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>نام</Text>
            {editMode ? (
              <TextInput
                style={styles.fieldInput}
                value={editName}
                onChangeText={setEditName}
                placeholder="اپنا نام لکھیں"
                placeholderTextColor="#aaa"
                textAlign="right"
              />
            ) : (
              <Text style={styles.fieldValue}>{profile.name || '—'}</Text>
            )}
          </View>

          {/* Email */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>ای میل</Text>
            {editMode ? (
              <TextInput
                style={styles.fieldInput}
                value={editEmail}
                onChangeText={setEditEmail}
                placeholder="ای میل لکھیں"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor="#aaa"
                textAlign="right"
              />
            ) : (
              <Text style={styles.fieldValue}>{profile.email || '—'}</Text>
            )}
          </View>

          {/* Date of Birth */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>تاریخ پیدائش</Text>
            {editMode ? (
              <TouchableOpacity
                style={styles.dobButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={[styles.dobText, !editDob && styles.dobPlaceholder]}>
                  {editDob ? formatDateForDisplay(editDob) : 'تاریخ منتخب کریں'}
                </Text>
              </TouchableOpacity>
            ) : (
              <Text style={styles.fieldValue}>
                {profile.date_of_birth 
                  ? `${formatDateForDisplay(profile.date_of_birth)} (عمر: ${calculateAge(profile.date_of_birth)} سال)`
                  : '—'}
              </Text>
            )}
          </View>

          {/* Date Picker */}
          {editMode && showDatePicker && (
            <DateTimePicker
              value={editDob || new Date(2000, 0, 1)}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
              maximumDate={new Date()}
              minimumDate={new Date(1940, 0, 1)}
              onChange={onDateChange}
            />
          )}

          {/* User ID (read-only) */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>شناختی نمبر</Text>
            <Text style={styles.fieldValue}>{profile.id || '—'}</Text>
          </View>

          {/* Learner Status */}
          <View style={styles.fieldRow}>
            <Text style={styles.fieldLabel}>سیکھنے کی سہولت</Text>
            <Text style={[
              styles.fieldValue,
              { color: profile.learnerId ? '#4CAF50' : '#ff9800' }
            ]}>
              {profile.learnerId ? '✅ فعال' : '❌ غیر فعال'}
            </Text>
          </View>
        </View>

        {/* Cancel edit */}
        {editMode && (
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => {
              setEditMode(false);
              setShowDatePicker(false);
              setProfileImage(null);
              setImageFile(null);
            }}
          >
            <Text style={styles.cancelBtnText}>✕ منسوخ کریں</Text>
          </TouchableOpacity>
        )}

        {/* ── Logout ────────────────────────────────────────────────────── */}
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={() =>
            Alert.alert(
              'لاگ آؤٹ', 
              'کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں؟',
              [
                { text: 'نہیں', style: 'cancel' },
                {
                  text: 'ہاں، لاگ آؤٹ',
                  style: 'destructive',
                  onPress: async () => {
                    await AsyncStorage.multiRemove([
                      'token', 'user', 'username', 'user_id', 'auth_data', 'login_message',
                    ]);
                    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
                  },
                },
              ]
            )
          }
        >
          <Text style={styles.logoutBtnText}>🚪 لاگ آؤٹ</Text>
        </TouchableOpacity>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    backgroundColor: '#fff',
  },
  loadingText: { 
    marginTop: 12, 
    fontSize: 16, 
    color: '#2c3e50' 
  },

  container: { 
    flex: 1, 
    backgroundColor: '#f5f6fa' 
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 50 : 45,
    paddingBottom: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  backBtn: { padding: 8 },
  backBtnText: { fontSize: 15, color: '#2c3e50', fontWeight: '600' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50' },
  editBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8, 
    backgroundColor: '#C8F547', 
    borderRadius: 8,
  },
  editBtnText: { fontSize: 14, color: '#2c3e50', fontWeight: '700' },

  scrollContent: { padding: 20, paddingBottom: 50 },

  // Avatar
  avatarContainer: { alignItems: 'center', marginBottom: 24, marginTop: 8 },
  avatarCircle: {
    width: 100, 
    height: 100, 
    borderRadius: 50,
    backgroundColor: '#C8F547',
    justifyContent: 'center', 
    alignItems: 'center',
    marginBottom: 12,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15, 
    shadowRadius: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  avatarText: { fontSize: 40, fontWeight: 'bold', color: '#2c3e50' },
  avatarImage: { 
    width: '100%', 
    height: '100%', 
    resizeMode: 'cover',
  },
  // ✅ Camera overlay on avatar
  cameraOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingVertical: 4,
    alignItems: 'center',
  },
  cameraIcon: {
    fontSize: 14,
    color: '#fff',
  },
  // ✅ Image action buttons
  imageActions: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  imageActionBtn: {
    backgroundColor: '#1890ff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  imageActionBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  removeImageBtn: {
    backgroundColor: '#ff4d4f',
  },
  removeImageBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  avatarName: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50', marginBottom: 4 },
  avatarEmail: { fontSize: 14, color: '#7f8c8d' },

  // Card
  card: {
    backgroundColor: '#fff', 
    borderRadius: 16, 
    padding: 18,
    marginBottom: 16, 
    elevation: 3,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, 
    shadowRadius: 6,
  },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 16 },

  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  fieldLabel: { fontSize: 14, color: '#7f8c8d', fontWeight: '600', flex: 1 },
  fieldValue: { fontSize: 15, color: '#2c3e50', flex: 2, textAlign: 'right' },
  fieldInput: {
    flex: 2,
    fontSize: 15,
    color: '#2c3e50', 
    borderBottomWidth: 2,
    borderBottomColor: '#C8F547', 
    paddingVertical: 4,
    textAlign: 'right',
  },

  // DOB styles
  dobButton: {
    flex: 2,
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#C8F547',
    borderRadius: 8,
  },
  dobText: {
    fontSize: 15,
    color: '#2c3e50',
    textAlign: 'right',
  },
  dobPlaceholder: {
    color: '#aaa',
  },

  cancelBtn: {
    backgroundColor: '#ecf0f1', 
    borderRadius: 10,
    padding: 13, 
    alignItems: 'center', 
    marginBottom: 12,
  },
  cancelBtnText: { fontSize: 15, color: '#7f8c8d', fontWeight: '600' },

  logoutBtn: {
    backgroundColor: '#ffebee', 
    borderRadius: 12,
    padding: 15, 
    alignItems: 'center', 
    marginTop: 8,
  },
  logoutBtnText: { fontSize: 16, color: '#c62828', fontWeight: '700' },
});