import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  FlatList,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
  StatusBar,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { launchImageLibrary } from 'react-native-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';

 const API_BASE_URL = 'http://192.168.100.97:8000/api';

//const API_BASE_URL = 'http://192.168.31.247:8000/api';
// 172.17.80.221
// const API_BASE_URL = 'http://172.17.80.221:8000/api';

export default function ChildManagementScreen({ route, navigation }) {
  const { userId: routeUserId, userName } = route.params || {};

  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingChild, setEditingChild] = useState(null);

  // Form state
  const [childName, setChildName] = useState('');
  const [dob, setDob] = useState(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [childPhoto, setChildPhoto] = useState(null);
  const [photoPreviewUri, setPhotoPreviewUri] = useState(null);
  const [formError, setFormError] = useState('');

  const [token, setToken] = useState(null);
  const [userId, setUserId] = useState(routeUserId || null);

  useEffect(() => {
    const init = async () => {
      const t = await AsyncStorage.getItem('token');
      const userStr = await AsyncStorage.getItem('user');
      if (!t) { 
        navigation.replace('Login'); 
        return; 
      }
      setToken(t);
      if (!routeUserId && userStr) {
        try { 
          const user = JSON.parse(userStr);
          setUserId(user.id); 
        } catch (e) {
          console.error('Error parsing user:', e);
        }
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (token && userId) loadChildren();
  }, [token, userId]);

  // ── Helpers ───────────────────────────────────────────────────────────────
  const formatDateForAPI = (date) => {
    if (!date) return '';
    const d = date instanceof Date ? date : new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatDateForDisplay = (date) => {
    if (!date) return '';
    const d = date instanceof Date ? date : new Date(date);
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  };

  const calculateAge = (dobDate) => {
    if (!dobDate) return null;
    const today = new Date();
    const birth = new Date(dobDate);
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age;
  };

  const onDateChange = (event, selectedDate) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setDob(selectedDate);
    }
  };

  // ── Pick image ────────────────────────────────────────────────────────────
  const pickImage = () => {
    launchImageLibrary(
      { mediaType: 'photo', maxWidth: 500, maxHeight: 500, quality: 0.8 },
      (response) => {
        if (response.didCancel) return;
        if (response.errorCode) { 
          Alert.alert('غلطی', 'تصویر نہیں چنی جا سکی'); 
          return; 
        }
        if (response.assets?.length > 0) {
          const asset = response.assets[0];
          setChildPhoto({
            uri: asset.uri,
            type: asset.type || 'image/jpeg',
            name: asset.fileName || 'child_photo.jpg',
          });
          setPhotoPreviewUri(asset.uri);
        }
      }
    );
  };

  // ── Load children from API ────────────────────────────────────────────────
  const loadChildren = async () => {
    setListLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/children/?user=${userId}`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setChildren(data);
      } else {
        console.error('Failed to load children:', response.status);
      }
    } catch (err) {
      console.error('Error loading children:', err);
    } finally {
      setListLoading(false);
    }
  };

  // ── Create learner for child ──────────────────────────────────────────────
  const createLearnerForChild = async (childId) => {
    try {
      const childResponse = await fetch(`${API_BASE_URL}/children/${childId}/`, {
        headers: { Authorization: `Token ${token}` }
      });
      const childData = await childResponse.json();
      
      const learnerData = {
        type: 'child',
        child: childId,
        user: null
      };
      
      const response = await fetch(`${API_BASE_URL}/learners/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify(learnerData)
      });
      
      if (response.ok) {
        console.log('Learner created for child:', childData.name);
      } else {
        console.log('Learner creation failed:', await response.json());
      }
    } catch (error) {
      console.error('Error creating learner:', error);
    }
  };

  // ── Validate form ─────────────────────────────────────────────────────────
  const validateForm = () => {
    if (!childName.trim()) { 
      setFormError('بچے کا نام لکھیں'); 
      return false; 
    }
    if (!dob) { 
      setFormError('تاریخ پیدائش درج کریں'); 
      return false; 
    }
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (dob > today) {
      setFormError('تاریخ پیدائش آج کے بعد کی نہیں ہو سکتی');
      return false;
    }
    
    return true;
  };

  // ── Add or Update child ───────────────────────────────────────────────────
  const handleSaveChild = async () => {
    if (!validateForm()) return;
    setLoading(true);
    setFormError('');

    try {
      const isEditing = !!editingChild;
      
      const submitData = new FormData();
      submitData.append('name', childName.trim());
      submitData.append('date_of_birth', formatDateForAPI(dob));
      submitData.append('user', String(userId));
      
      if (childPhoto) {
        submitData.append('image', {
          uri: childPhoto.uri,
          type: childPhoto.type,
          name: childPhoto.name,
        });
      }

      const url = isEditing
        ? `${API_BASE_URL}/children/${editingChild.id}/`
        : `${API_BASE_URL}/children/`;
      const method = isEditing ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 
          Authorization: `Token ${token}`,
        },
        body: submitData,
      });

      const data = await response.json();

      if (response.ok) {
        if (!isEditing) {
          await createLearnerForChild(data.id);
        }
        Alert.alert(
          'کامیاب', 
          isEditing ? 'بچے کی معلومات بدل دی گئیں' : 'بچہ شامل ہو گیا'
        );
        resetForm();
        setModalVisible(false);
        loadChildren();
      } else {
        if (data.name) {
          setFormError(`نام: ${Array.isArray(data.name) ? data.name.join(', ') : data.name}`);
        } else if (data.date_of_birth) {
          setFormError(`تاریخ پیدائش: ${Array.isArray(data.date_of_birth) ? data.date_of_birth.join(', ') : data.date_of_birth}`);
        } else if (data.non_field_errors) {
          setFormError(Array.isArray(data.non_field_errors) ? data.non_field_errors.join(', ') : data.non_field_errors);
        } else if (data.detail) {
          setFormError(data.detail);
        } else {
          setFormError('محفوظ نہیں ہو سکا۔ دوبارہ کوشش کریں');
        }
      }
    } catch (err) {
      console.error('Save child error:', err);
      setFormError('سرور سے رابطہ نہیں ہو پایا');
    } finally {
      setLoading(false);
    }
  };

  // ── Delete child ──────────────────────────────────────────────────────────
  const handleDeleteChild = (child) => {
    Alert.alert(
      'حذف کرنے کی تصدیق',
      `کیا آپ "${child.name}" کو حذف کرنا چاہتے ہیں؟`,
      [
        { text: 'منسوخ', style: 'cancel' },
        {
          text: 'حذف کریں',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await fetch(`${API_BASE_URL}/children/${child.id}/`, {
                method: 'DELETE',
                headers: { Authorization: `Token ${token}` },
              });
              if (response.ok || response.status === 204) {
                Alert.alert('کامیاب', 'بچہ حذف ہو گیا');
                loadChildren();
              } else {
                Alert.alert('غلطی', 'حذف نہیں ہو سکا');
              }
            } catch (err) {
              Alert.alert('غلطی', 'سرور سے رابطہ نہیں ہو پایا');
            }
          },
        },
      ]
    );
  };

  // ── Edit: populate form ───────────────────────────────────────────────────
  const handleEditChild = (child) => {
    setEditingChild(child);
    setChildName(child.name);
    
    if (child.date_of_birth) {
      setDob(new Date(child.date_of_birth));
    } else {
      setDob(null);
    }
    
    setPhotoPreviewUri(child.image || null);
    setChildPhoto(null);
    setFormError('');
    setModalVisible(true);
  };

  const resetForm = () => {
    setChildName('');
    setDob(null);
    setChildPhoto(null);
    setPhotoPreviewUri(null);
    setEditingChild(null);
    setFormError('');
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  // ── Render each child row ─────────────────────────────────────────────────
  const renderChildItem = ({ item }) => {
    const displayAge = item.date_of_birth 
      ? calculateAge(item.date_of_birth) 
      : item.age;
    
    return (
      <View style={styles.childItem}>
        <View style={styles.childInfo}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.childImage} />
          ) : (
            <View style={styles.childImagePlaceholder}>
              <Text style={styles.placeholderInitial}>
                {item.name?.charAt(0)?.toUpperCase()}
              </Text>
            </View>
          )}
          <View style={styles.childDetails}>
            <Text style={styles.childName}>{item.name}</Text>
            <Text style={styles.childAge}>
              عمر: {displayAge} سال
            </Text>
            {item.date_of_birth && (
              <Text style={styles.childDob}>
                تاریخ پیدائش: {formatDateForDisplay(item.date_of_birth)}
              </Text>
            )}
          </View>
        </View>
        <View style={styles.childActions}>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.editBtn]} 
            onPress={() => handleEditChild(item)}
          >
            <Text style={styles.actionBtnText}>ترمیم</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.actionBtn, styles.deleteBtn]} 
            onPress={() => handleDeleteChild(item)}
          >
            <Text style={styles.actionBtnText}>حذف</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1890ff" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>← واپس</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>بچوں کا انتظام</Text>
        <TouchableOpacity
          style={styles.selectionBtn}
          onPress={() => navigation.navigate('Selection', { userId, userName })}
        >
          <Text style={styles.selectionBtnText}>ہوم</Text>
        </TouchableOpacity>
      </View>

      {/* Parent Info */}
      {userName && (
        <View style={styles.parentInfo}>
          <Text style={styles.parentInfoText}>
            والدین: {userName}
          </Text>
        </View>
      )}

      {/* Children List */}
      {listLoading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#1890ff" />
          <Text style={styles.loadingText}>بچوں کی فہرست لوڈ ہو رہی ہے...</Text>
        </View>
      ) : (
        <FlatList
          data={children}
          renderItem={renderChildItem}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>👶</Text>
              <Text style={styles.emptyText}>ابھی تک کوئی بچہ شامل نہیں</Text>
              <Text style={styles.emptySubText}>نیچے دیے بٹن سے بچہ شامل کریں</Text>
            </View>
          }
        />
      )}

      {/* Debug Info */}
      <View style={styles.debugInfo}>
        <Text style={styles.debugText}>
          ٹوکن: {token ? 'موجود' : 'غائب'}
        </Text>
        <Text style={styles.debugText}>
          صارف: {userName || 'لاگ ان نہیں'}
        </Text>
      </View>

      {/* Add Child FAB Button */}
      <TouchableOpacity style={styles.fabBtn} onPress={openAddModal}>
        <Text style={styles.fabBtnText}>+ نیا بچہ شامل کریں</Text>
      </TouchableOpacity>

      {/* ── Add / Edit Modal ──────────────────────────────────────────────── */}
      <Modal
        animationType="slide"
        transparent
        visible={modalVisible}
        onRequestClose={() => { setModalVisible(false); resetForm(); }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingChild ? 'بچے کی معلومات تبدیل کریں' : 'نیا بچہ شامل کریں'}
            </Text>

            {/* Error */}
            {formError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>⚠️ {formError}</Text>
              </View>
            ) : null}

            {/* Photo */}
            <TouchableOpacity style={styles.modalImageBtn} onPress={pickImage}>
              {photoPreviewUri ? (
                <Image source={{ uri: photoPreviewUri }} style={styles.modalImagePreview} />
              ) : (
                <View style={styles.modalImagePlaceholder}>
                  <Text style={styles.modalImageIcon}>📷</Text>
                  <Text style={styles.modalImageText}>
                    {editingChild ? 'تصویر بدلیں' : 'بچے کی تصویر (اختیاری)'}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Name */}
            <Text style={styles.modalLabel}>بچے کا نام *</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="بچے کا نام لکھیں"
              value={childName}
              onChangeText={setChildName}
              placeholderTextColor="#aaa"
              textAlign="right"
            />

            {/* Date of Birth */}
            <Text style={styles.modalLabel}>تاریخ پیدائش *</Text>
            <TouchableOpacity
              style={styles.dobButton}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.8}
            >
              <Text style={[styles.dobText, !dob && styles.dobPlaceholder]}>
                {dob
                  ? `📅  ${formatDateForDisplay(dob)}   (${calculateAge(dob)} سال)`
                  : editingChild
                  ? `📅  موجودہ عمر: ${editingChild.age} سال — نئی تاریخ چنیں`
                  : '📅  تاریخ منتخب کریں'}
              </Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={dob || new Date(2015, 0, 1)}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'calendar'}
                maximumDate={new Date()}
                minimumDate={new Date(2006, 0, 1)}
                onChange={onDateChange}
              />
            )}
            <Text style={styles.dobHint}>
              تاریخ پیدائش: سال-مہینہ-دن (مثال: 2015-03-25)
            </Text>

            {/* Buttons */}
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => { setModalVisible(false); resetForm(); }}
              >
                <Text style={styles.cancelBtnText}>منسوخ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.saveBtn, loading && styles.btnDisabled]}
                onPress={handleSaveChild}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>
                    {editingChild ? 'محفوظ کریں' : 'شامل کریں'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },

  // Header
  header: {
    backgroundColor: '#1890ff',
    paddingHorizontal: 20,
    paddingVertical: 45,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 4,
  },
  backButton: { padding: 5 },
  backButtonText: { color: '#fff', fontSize: 15, fontWeight: '500' },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  selectionBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  selectionBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  // Parent Info
  parentInfo: {
    backgroundColor: '#e6f7ff',
    borderWidth: 1,
    borderColor: '#91d5ff',
    borderRadius: 8,
    padding: 12,
    margin: 16,
  },
  parentInfoText: {
    fontSize: 14,
    color: '#0050b3',
    textAlign: 'center',
  },

  // Loading / empty
  centerBox: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666', fontSize: 14 },
  emptyBox: { alignItems: 'center', paddingVertical: 60 },
  emptyIcon: { fontSize: 50, marginBottom: 12 },
  emptyText: { fontSize: 18, color: '#7f8c8d', marginBottom: 6 },
  emptySubText: { fontSize: 13, color: '#bbb', textAlign: 'center' },

  // Debug Info
  debugInfo: {
    margin: 16,
    padding: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 5,
  },
  debugText: {
    fontSize: 12,
    color: '#666',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },

  // List
  listContent: { padding: 18, paddingBottom: 90 },
  childItem: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 3,
  },
  childInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  childImage: { width: 52, height: 52, borderRadius: 26, marginRight: 14, resizeMode: 'cover' },
  childImagePlaceholder: {
    width: 52, height: 52, borderRadius: 26,
    backgroundColor: '#1890ff', justifyContent: 'center', alignItems: 'center', marginRight: 14,
  },
  placeholderInitial: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  childDetails: { flex: 1 },
  childName: { fontSize: 17, fontWeight: '600', color: '#2c3e50', textAlign: 'right' },
  childAge: { fontSize: 13, color: '#7f8c8d', textAlign: 'right', marginTop: 3 },
  childDob: { fontSize: 11, color: '#999', textAlign: 'right', marginTop: 2 },
  childActions: { flexDirection: 'row', gap: 6 },
  actionBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8 },
  editBtn: { backgroundColor: '#3498db' },
  deleteBtn: { backgroundColor: '#e74c3c' },
  actionBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  // FAB
  fabBtn: {
    position: 'absolute', bottom: 22, left: 20, right: 20,
    backgroundColor: '#2ecc71', borderRadius: 14, paddingVertical: 17,
    alignItems: 'center', elevation: 6,
  },
  fabBtnText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },

  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalCard: { backgroundColor: '#fff', borderRadius: 18, padding: 24, width: '100%', maxWidth: 420 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center', marginBottom: 16 },
  errorBox: { backgroundColor: '#fff2f0', borderWidth: 1, borderColor: '#ffccc7', borderRadius: 8, padding: 10, marginBottom: 12 },
  errorText: { color: '#ff4d4f', fontSize: 12, textAlign: 'center' },

  modalImageBtn: {
    width: 100, height: 100, borderRadius: 50, borderWidth: 2, borderColor: '#1890ff',
    alignSelf: 'center', overflow: 'hidden', marginBottom: 18,
    backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center',
  },
  modalImagePreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  modalImagePlaceholder: { alignItems: 'center' },
  modalImageIcon: { fontSize: 26, marginBottom: 4 },
  modalImageText: { fontSize: 10, color: '#aaa', textAlign: 'center' },

  modalLabel: { fontSize: 13, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  modalInput: {
    backgroundColor: '#f8f9fa', borderWidth: 1.5, borderColor: '#e0e0e0',
    borderRadius: 10, paddingHorizontal: 15, paddingVertical: 13,
    fontSize: 15, color: '#333', marginBottom: 14, textAlign: 'right',
  },

  dobButton: {
    backgroundColor: '#f8f9fa', borderWidth: 1.5, borderColor: '#1890ff',
    borderRadius: 10, paddingHorizontal: 15, paddingVertical: 13, marginBottom: 8,
  },
  dobText: { fontSize: 14, color: '#333', textAlign: 'right' },
  dobPlaceholder: { color: '#aaa' },
  dobHint: { fontSize: 11, color: '#999', marginBottom: 18, textAlign: 'right' },

  modalBtnRow: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#e74c3c' },
  saveBtn: { backgroundColor: '#2ecc71' },
  btnDisabled: { opacity: 0.6 },
  cancelBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  saveBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});