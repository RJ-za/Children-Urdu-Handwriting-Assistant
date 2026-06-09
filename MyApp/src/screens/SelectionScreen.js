import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Dimensions,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  Platform,
  ImageBackground,
  Image,
  Animated,
  TouchableWithoutFeedback,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import Sound from 'react-native-sound';

// Enable playback
Sound.setCategory('Playback');

const { width, height } = Dimensions.get('window');
const API_BASE_URL = 'http://192.168.100.97:8000/api';
const SIDEBAR_WIDTH = width * 0.78;

// ─────────────────────────────────────────────────────────────────────
// ✅ AUDIO FILES - ONLY THOSE USED IN THIS SCREEN
// ─────────────────────────────────────────────────────────────────────
const AUDIO_FILES = {
  welcome: 'khush_amdeed.mp3',
  child_management: 'bachon_ka_intazam.mp3',
  progress: 'progress.mp3',
  mistakes: 'ghaltiyan.mp3',
  add_child: 'naya_bacha_shamil_karein.mp3',
  letters: 'alif_se_yay.mp3',
  half_shapes: 'aadhi_ashkaal.mp3',
  joined_letters: 'jurray_huroof.mp3',
  words: 'alfaz.mp3',
};

// ✅ Sound Cache for pre-loaded sounds
const soundCache = {};

// ✅ Pre-load all sounds on app start
const preloadSounds = () => {
  Object.entries(AUDIO_FILES).forEach(([key, filename]) => {
    if (soundCache[key]) return;
    
    const sound = new Sound(filename, Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log(`❌ Failed to load ${key}:`, error);
        return;
      }
      console.log(`✅ Pre-loaded: ${key}`);
      soundCache[key] = sound;
    });
  });
};

// ✅ Play sound function - SIMPLE & RELIABLE
const playSound = (key) => {
  if (!key || !soundCache[key]) {
    console.log(`❌ Sound not available: ${key}`);
    return;
  }

  try {
    const sound = soundCache[key];
    
    // Stop if already playing
    sound.stop(() => {
      sound.setCurrentTime(0);
      sound.play((success) => {
        if (success) {
          console.log(`▶️ Playing: ${key}`);
        } else {
          console.log(`❌ Playback failed: ${key}`);
          // Reset and retry
          sound.reset();
          sound.play();
        }
      });
    });
  } catch (error) {
    console.log(`❌ Sound error for ${key}:`, error.message);
  }
};

// ✅ Play sound THEN navigate (for practice categories)
const playAndNavigate = (key, navigateFn, soundEnabled) => {
  if (!soundEnabled || !key || !soundCache[key]) {
    navigateFn();
    return;
  }

  const sound = soundCache[key];
  
  sound.stop(() => {
    sound.setCurrentTime(0);
    sound.play((success) => {
      // Navigate after sound completes
      const duration = sound.getDuration() || 1;
      setTimeout(() => {
        navigateFn();
      }, Math.min(duration * 1000 + 300, 3000));
    });
  });
};

// Safe image URL builder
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
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) age--;
  return age;
};

const displayAge = (dateOfBirth) => {
  const age = calculateAge(dateOfBirth);
  return age !== null ? `${age} سال` : 'دستیاب نہیں';
};

const ProfileImage = ({ uri, style, fallbackText }) => {
  const [imgError, setImgError] = useState(false);
  if (uri && !imgError) {
    return (
      <Image
        source={{ uri }}
        style={style}
        onError={() => setImgError(true)}
      />
    );
  }
  return (
    <View style={[style, { justifyContent: 'center', alignItems: 'center', backgroundColor: '#C8F547' }]}>
      <Text style={{ fontSize: style.width ? style.width * 0.4 : 16, fontWeight: 'bold', color: '#2c3e50' }}>
        {fallbackText || '👤'}
      </Text>
    </View>
  );
};

export default function SelectionScreen({ navigation, route }) {
  const routeParams = route?.params || {};

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [parentInfo, setParentInfo] = useState(null);
  const [childrenList, setChildrenList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLearner, setHasLearner] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [pendingProfile, setPendingProfile] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const sidebarAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const overlayAnim = useRef(new Animated.Value(0)).current;

  // ✅ Pre-load sounds on mount
  useEffect(() => {
    preloadSounds();
    
    // Play welcome after pre-loading
    setTimeout(() => {
      if (soundEnabled) {
        playSound('welcome');
      }
    }, 1000);
    
    return () => {
      // Release all sounds on unmount
      Object.values(soundCache).forEach(sound => {
        try { sound.release(); } catch (e) {}
      });
    };
  }, []);

  const openSidebar = () => {
    setSidebarOpen(true);
    Animated.parallel([
      Animated.timing(sidebarAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      Animated.timing(overlayAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
  };

  const closeSidebar = (callback) => {
    Animated.parallel([
      Animated.timing(sidebarAnim, { toValue: -SIDEBAR_WIDTH, duration: 300, useNativeDriver: true }),
      Animated.timing(overlayAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => {
      setSidebarOpen(false);
      if (callback) callback();
    });
  };

  const fetchParentAndChildren = useCallback(async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) { navigation.replace('Login'); return; }
      const userStr = await AsyncStorage.getItem('user');
      if (!userStr) { navigation.replace('Login'); return; }

      let user;
      try { user = JSON.parse(userStr); } 
      catch (parseErr) { navigation.replace('Login'); return; }

      let parentLearnerId = null;
      try {
        const learnersResponse = await fetch(`${API_BASE_URL}/learners/`, {
          headers: { Authorization: `Token ${token}`, Accept: 'application/json' },
        });
        if (learnersResponse.ok) {
          const allLearners = await learnersResponse.json();
          const parentLearner = allLearners.find(l => l.type === 'user' && l.user === user.id);
          if (parentLearner) parentLearnerId = parentLearner.id;
        }
      } catch (learnerErr) {}

      let children = [];
      try {
        const childrenResponse = await fetch(`${API_BASE_URL}/children/?user=${user.id}`, {
          headers: { Authorization: `Token ${token}`, Accept: 'application/json' },
        });
        if (childrenResponse.ok) children = await childrenResponse.json();
      } catch (childErr) {}

      const childrenWithLearners = [];
      for (const child of children) {
        try {
          const childLearnerResponse = await fetch(`${API_BASE_URL}/learners/?child=${child.id}`, {
            headers: { Authorization: `Token ${token}`, Accept: 'application/json' },
          });
          if (childLearnerResponse.ok) {
            const childLearners = await childLearnerResponse.json();
            const childLearner = childLearners.find(l => l.type === 'child');
            childrenWithLearners.push({ ...child, learnerId: childLearner ? childLearner.id : null });
          } else {
            childrenWithLearners.push({ ...child, learnerId: null });
          }
        } catch (clErr) {
          childrenWithLearners.push({ ...child, learnerId: null });
        }
      }

      const newParentInfo = { 
        id: user.id, name: user.name, date_of_birth: user.date_of_birth, 
        email: user.email, image: user.image, pin: user.pin, learnerId: parentLearnerId 
      };
      setParentInfo(newParentInfo);
      setChildrenList(childrenWithLearners);

      let defaultProfile;
      let hasLearnerValue = false;

      if (parentLearnerId) {
        hasLearnerValue = true;
        defaultProfile = { 
          type: 'parent', id: user.id, name: user.name, 
          date_of_birth: user.date_of_birth, image: user.image, learnerId: parentLearnerId 
        };
      } else if (childrenWithLearners.length > 0 && childrenWithLearners[0].learnerId) {
        hasLearnerValue = true;
        defaultProfile = { 
          type: 'child', id: childrenWithLearners[0].id, name: childrenWithLearners[0].name,
          date_of_birth: childrenWithLearners[0].date_of_birth, image: childrenWithLearners[0].image,
          learnerId: childrenWithLearners[0].learnerId 
        };
      } else {
        hasLearnerValue = false;
        defaultProfile = { 
          type: 'parent', id: user.id, name: user.name,
          date_of_birth: user.date_of_birth, image: user.image, learnerId: null 
        };
      }

      setSelectedProfile(defaultProfile);
      setHasLearner(hasLearnerValue);
    } catch (error) {
      Alert.alert('نیٹ ورک کی خرابی', 'سرور سے رابطہ نہیں ہو سکا۔', [
        { text: 'دوبارہ کوشش', onPress: () => fetchParentAndChildren() },
        { text: 'ٹھیک ہے', style: 'cancel' },
      ]);
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  useFocusEffect(useCallback(() => { 
    fetchParentAndChildren(); 
  }, [fetchParentAndChildren]));

  const navigateAndCloseSidebar = useCallback((screenName, params = {}) => {
    closeSidebar(() => {
      setTimeout(() => {
        navigation.navigate(screenName, params);
      }, 100);
    });
  }, [navigation]);

  // ✅ Category audio mapping
  const categoryAudioMap = {
    'ا-ے': 'letters',
    'آدھی اشکال': 'half_shapes',
    'جڑے حروف': 'joined_letters',
    'الفاظ': 'words',
  };

  // ✅ Practice selection - Play sound THEN navigate
  const handlePracticeSelection = useCallback((practiceType) => {
    if (!hasLearner) {
      Alert.alert('رسائی نہیں', 'اس پروفائل میں مشق کی سہولت نہیں۔');
      return;
    }

    const audioKey = categoryAudioMap[practiceType];
    
    const doNavigate = () => {
      navigation.navigate('ModeSelection', {
        category: practiceType,
        learnerId: selectedProfile?.learnerId,
        learnerName: selectedProfile?.name,
        userName: selectedProfile?.name,
        userId: selectedProfile?.id,
      });
    };

    // Play sound then navigate
    playAndNavigate(audioKey, doNavigate, soundEnabled);

  }, [hasLearner, selectedProfile, navigation, soundEnabled]);

  const handleAddChild = useCallback(() => {
    if (soundEnabled) playSound('add_child');
    navigateAndCloseSidebar('ChildManagement', { 
      userId: parentInfo?.id, userName: parentInfo?.name 
    });
  }, [parentInfo, soundEnabled, navigateAndCloseSidebar]);

  const handleViewMistakes = useCallback(() => {
    if (soundEnabled) playSound('mistakes');
    if (selectedProfile?.learnerId) {
      navigateAndCloseSidebar('Mistakes', { 
        learnerId: selectedProfile.learnerId, 
        userId: selectedProfile.id, 
        userName: selectedProfile.name 
      });
    }
  }, [selectedProfile, soundEnabled, navigateAndCloseSidebar]);

  const handleViewProgress = useCallback(() => {
    if (soundEnabled) playSound('progress');
    if (selectedProfile?.learnerId) {
      navigateAndCloseSidebar('Progress', { 
        learnerId: selectedProfile.learnerId, 
        userId: selectedProfile.id, 
        userName: selectedProfile.name 
      });
    }
  }, [selectedProfile, soundEnabled, navigateAndCloseSidebar]);

  const handleSwitchToParent = useCallback(() => {
    closeSidebar(() => {
      setPendingProfile({ type: 'parent' });
      setShowPinModal(true);
    });
  }, []);

  const handleSwitchToChild = useCallback((child) => {
    closeSidebar(() => {
      setPendingProfile({ type: 'child', child });
      setShowPinModal(true);
    });
  }, []);

  const verifyPinAndSwitch = useCallback(() => {
    if (!pendingProfile || !parentInfo) return;
    if (pinInput === parentInfo.pin) {
      if (pendingProfile.type === 'parent') {
        setSelectedProfile({ 
          type: 'parent', id: parentInfo.id, name: parentInfo.name,
          date_of_birth: parentInfo.date_of_birth, image: parentInfo.image, 
          learnerId: parentInfo.learnerId || null 
        });
        setHasLearner(!!parentInfo?.learnerId);
      } else {
        const child = pendingProfile.child;
        setSelectedProfile({ 
          type: 'child', id: child.id, name: child.name,
          date_of_birth: child.date_of_birth, image: child.image,
          learnerId: child.learnerId 
        });
        setHasLearner(true);
      }
      setShowPinModal(false);
      setPendingProfile(null);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('غلط پن');
      setTimeout(() => setPinError(''), 2000);
    }
  }, [pendingProfile, parentInfo, pinInput]);

  const handleLogout = useCallback(() => {
    closeSidebar(() => {
      Alert.alert('لاگ آؤٹ', 'کیا آپ واقعی لاگ آؤٹ کرنا چاہتے ہیں؟', [
        { text: 'منسوخ', style: 'cancel' },
        {
          text: 'لاگ آؤٹ', style: 'destructive',
          onPress: async () => {
            await AsyncStorage.multiRemove(['token', 'user', 'username', 'user_id', 'auth_data', 'login_message']);
            navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
          },
        },
      ]);
    });
  }, [navigation]);

  const learningModules = [
    { id: 1, title: 'ا-ے', subtitle: 'پورے حروف', level: 'ابتدائی', icon: '🔤' },
    { id: 2, title: 'آدھی اشکال', subtitle: 'حصّے', level: 'درمیانی', icon: '✏️' },
    { id: 3, title: 'جڑے حروف', subtitle: 'متصل', level: 'درمیانی', icon: '🔄' },
    { id: 4, title: 'الفاظ', subtitle: 'مکمل الفاظ', level: 'اعلیٰ', icon: '📝' },
  ];

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ActivityIndicator size="large" color="#C8F547" />
        <Text style={styles.loadingText}>ڈیٹا لوڈ ہو رہا ہے...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="rgba(255,255,255,0.95)" />
      <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
        
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.menuBtn} onPress={openSidebar}>
            <Text style={styles.menuBtnText}>☰</Text>
          </TouchableOpacity>

          <View style={styles.profileBadge}>
            <Text style={styles.profileBadgeName}>👤 {selectedProfile?.name || 'کوئی نہیں'}</Text>
            {selectedProfile?.type === 'child' && <View style={styles.childBadge}><Text style={styles.badgeText}>بچہ</Text></View>}
            {selectedProfile?.type === 'parent' && <View style={styles.parentBadge}><Text style={styles.badgeText}>والدین</Text></View>}
          </View>

          <View style={styles.topRightBtns}>
            <TouchableOpacity style={styles.soundToggle} onPress={() => setSoundEnabled(!soundEnabled)}>
              <Text style={styles.soundToggleText}>{soundEnabled ? '🔊' : '🔇'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileIconBtn} onPress={() => navigation.navigate('Profile', { 
              userId: parentInfo?.id, userName: parentInfo?.name, 
              userEmail: parentInfo?.email, userDateOfBirth: parentInfo?.date_of_birth, 
              learnerId: selectedProfile?.learnerId 
            })}>
              <ProfileImage uri={getImageUrl(selectedProfile?.image)} style={styles.profileIconImg} fallbackText={selectedProfile?.name?.charAt(0)?.toUpperCase() || '👤'} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Content */}
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          {!hasLearner && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>⚠️ اس پروفائل میں سیکھنے کی سہولت نہیں۔</Text>
            </View>
          )}
          <View style={styles.welcomeBox}>
            <Text style={styles.welcomeTitle}>خوش آمدید {selectedProfile?.name || 'مہمان'}!</Text>
            <Text style={styles.welcomeText}>اپنی پسند کا طریقہ منتخب کریں</Text>
          </View>
          <TouchableOpacity 
            style={styles.childBtn} 
            onPress={() => { 
              if (soundEnabled) playSound('child_management'); 
              navigation.navigate('ChildManagement', { 
                userId: parentInfo?.id, userName: parentInfo?.name 
              }); 
            }}
          >
            <Text style={styles.childBtnText}>👤 بچہ شامل کریں</Text>
          </TouchableOpacity>
          <View style={styles.grid}>
            {learningModules.map((item) => (
              <TouchableOpacity 
                key={item.id} 
                style={[styles.card, !hasLearner && styles.cardDisabled]} 
                onPress={() => handlePracticeSelection(item.title)} 
                activeOpacity={hasLearner ? 0.8 : 1}
              >
                <View style={[styles.cardIcon, !hasLearner && styles.cardIconDisabled]}>
                  <Text style={styles.cardIconText}>{item.icon}</Text>
                </View>
                <Text style={[styles.cardTitle, !hasLearner && styles.txtDisabled]}>{item.title}</Text>
                <Text style={styles.cardSub}>{item.subtitle}</Text>
                <View style={styles.levelBadge}><Text style={styles.levelTxt}>{item.level}</Text></View>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={styles.appName}>بچوں کی اُردو ہینڈ رائٹنگ اسسٹنٹ</Text>
        </ScrollView>

        {/* Sidebar */}
        {sidebarOpen && (
          <View style={styles.sidebarContainer}>
            <TouchableWithoutFeedback onPress={() => closeSidebar()}>
              <Animated.View style={[styles.sidebarOverlay, { opacity: overlayAnim }]} />
            </TouchableWithoutFeedback>
            <Animated.View style={[styles.sidebarPanel, { transform: [{ translateX: sidebarAnim }] }]}>
              <ScrollView contentContainerStyle={styles.sidebarContent} showsVerticalScrollIndicator={false}>

                <View style={styles.profileSection}>
                  <View style={styles.sidebarAvatarCircle}>
                    {selectedProfile?.image ? (
                      <Image source={{ uri: selectedProfile.image }} style={styles.profileImage} />
                    ) : (
                      <Text style={styles.profileIconEmoji}>👤</Text>
                    )}
                  </View>
                  <View>
                    <Text style={styles.profileName}>{selectedProfile?.name}</Text>
                    <Text style={styles.profileType}>
                      {selectedProfile?.type === 'parent' ? 'Parent' : 'Child'} •{' '}
                      {displayAge(selectedProfile?.date_of_birth)}
                    </Text>
                  </View>
                </View>

                {selectedProfile?.type === 'parent' && (
                  <TouchableOpacity style={styles.sidebarButton} onPress={handleAddChild}>
                    <Text style={styles.sidebarButtonText}>➕ بچہ شامل کریں</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[styles.sidebarButton, !selectedProfile?.learnerId && styles.sidebarBtnDisabled]}
                  onPress={handleViewProgress}
                  disabled={!selectedProfile?.learnerId}
                >
                  <Text style={styles.sidebarButtonText}>📊 لرننگ پروگریس</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.sidebarButton, !selectedProfile?.learnerId && styles.sidebarBtnDisabled]}
                  onPress={handleViewMistakes}
                  disabled={!selectedProfile?.learnerId}
                >
                  <Text style={styles.sidebarButtonText}>❌ مسٹیکس</Text>
                </TouchableOpacity>

                <View style={styles.switchSection}>
                  <Text style={styles.switchTitle}>🔄 پروفائل سوئچ</Text>

                  <TouchableOpacity
                    style={[styles.profileOption, selectedProfile?.type === 'parent' && styles.activeProfile]}
                    onPress={handleSwitchToParent}
                  >
                    <View style={styles.profileOptionContent}>
                      <Text>👤</Text>
                      <Text style={styles.profileOptionName}>{parentInfo?.name}</Text>
                      <Text style={styles.ageBadge}>{displayAge(parentInfo?.date_of_birth)}</Text>
                      {!parentInfo?.learnerId && (
                        <View style={styles.noLearnerBadge}>
                          <Text style={styles.noLearnerText}>No Learner</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>

                  {childrenList.map((child) => (
                    <TouchableOpacity
                      key={child.id}
                      style={[
                        styles.profileOption,
                        selectedProfile?.id === child.id && selectedProfile?.type === 'child' && styles.activeProfile,
                      ]}
                      onPress={() => handleSwitchToChild(child)}
                    >
                      <View style={styles.profileOptionContent}>
                        {child.image ? (
                          <Image source={{ uri: child.image }} style={styles.smallProfileImage} />
                        ) : (
                          <Text>👶</Text>
                        )}
                        <Text style={styles.profileOptionName}>{child.name}</Text>
                        <Text style={styles.ageBadge}>{displayAge(child.date_of_birth)}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}

                  {childrenList.length === 0 && (
                    <View style={styles.noLearnersBox}>
                      <Text style={styles.noLearnersText}>No children added yet</Text>
                      <Text style={styles.noLearnersSmall}>Click ADD CHILD to create one</Text>
                    </View>
                  )}
                </View>

                {!selectedProfile?.learnerId && (
                  <View style={styles.sidebarWarning}>
                    <Text style={styles.sidebarWarningText}>
                      ⚠️ This profile has no learner record. Practice options are disabled.
                    </Text>
                  </View>
                )}

                <TouchableOpacity style={styles.closeButton} onPress={() => closeSidebar()}>
                  <Text style={styles.closeButtonText}>✕ بند کریں</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
                  <Text style={styles.logoutBtnText}>🚪 LOGOUT</Text>
                </TouchableOpacity>

              </ScrollView>
            </Animated.View>
          </View>
        )}

        {/* PIN Modal */}
        <Modal visible={showPinModal} transparent animationType="fade" onRequestClose={() => { setShowPinModal(false); setPinInput(''); }}>
          <View style={styles.pinOverlay}>
            <View style={styles.pinBox}>
              <Text style={styles.pinTitle}>پن درج کریں</Text>
              <TextInput style={styles.pinInput} value={pinInput} onChangeText={(t) => { setPinInput(t); setPinError(''); }} placeholder="پن" placeholderTextColor="#999" secureTextEntry keyboardType="numeric" maxLength={6} />
              {pinError ? <Text style={styles.pinErr}>{pinError}</Text> : null}
              <View style={styles.pinBtns}>
                <TouchableOpacity style={styles.pinConfirm} onPress={verifyPinAndSwitch}><Text style={styles.pinConfirmTxt}>تصدیق</Text></TouchableOpacity>
                <TouchableOpacity style={styles.pinCancel} onPress={() => { setShowPinModal(false); setPinInput(''); }}><Text style={styles.pinCancelTxt}>منسوخ</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </ImageBackground>
    </SafeAreaView>
  );
}

// ✅ ALL STYLES SAME AS YOUR ORIGINAL
const styles = StyleSheet.create({
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  loadingText: { marginTop: 12, fontSize: 16, color: '#2c3e50' },
  container: { flex: 1 },
  bgImage: { flex: 1, width: '100%', height: '100%' },
  topBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 50 : 45, paddingBottom: 14,
    borderBottomLeftRadius: 20, borderBottomRightRadius: 20, elevation: 5,
  },
  menuBtn: { padding: 8, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.05)' },
  menuBtnText: { fontSize: 22, color: '#2c3e50' },
  profileBadge: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  profileBadgeName: { fontSize: 15, fontWeight: '500', color: '#2c3e50' },
  childBadge: { backgroundColor: '#4CAF50', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  parentBadge: { backgroundColor: '#2196F3', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  badgeText: { fontSize: 11, color: '#fff', fontWeight: '600' },
  topRightBtns: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  soundToggle: { padding: 6, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.05)' },
  soundToggleText: { fontSize: 18 },
  profileIconBtn: { padding: 4 },
  profileIconImg: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#C8F547' },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingVertical: 20, paddingBottom: 40 },
  warningBox: { backgroundColor: '#fff3cd', borderRadius: 12, padding: 14, marginBottom: 16 },
  warningText: { color: '#856404', fontSize: 13, textAlign: 'center' },
  welcomeBox: { backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 20, padding: 20, marginBottom: 16, alignItems: 'center', elevation: 4 },
  welcomeTitle: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50', marginBottom: 8 },
  welcomeText: { fontSize: 14, color: '#34495e', textAlign: 'center' },
  childBtn: { backgroundColor: 'rgba(52,152,219,0.9)', borderRadius: 15, padding: 15, marginBottom: 18, alignItems: 'center' },
  childBtnText: { fontSize: 15, color: '#fff', fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 22 },
  card: { width: '48%', backgroundColor: 'rgba(255,255,255,0.97)', borderRadius: 18, padding: 18, marginBottom: 14, alignItems: 'center', elevation: 6, borderWidth: 2, borderColor: 'rgba(200,245,71,0.3)' },
  cardDisabled: { opacity: 0.5 },
  cardIcon: { width: 58, height: 58, borderRadius: 29, backgroundColor: '#C8F547', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  cardIconDisabled: { backgroundColor: '#e0e0e0' },
  cardIconText: { fontSize: 26 },
  cardTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', marginBottom: 4, textAlign: 'center' },
  cardSub: { fontSize: 12, color: '#3498db', fontWeight: '600', marginBottom: 10 },
  levelBadge: { backgroundColor: '#ecf0f1', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  levelTxt: { fontSize: 10, color: '#2c3e50', fontWeight: '600' },
  txtDisabled: { color: '#aaa' },
  appName: { fontSize: 13, color: 'rgba(255,255,255,0.9)', textAlign: 'center', marginTop: 16 },
  sidebarContainer: { ...StyleSheet.absoluteFillObject, zIndex: 9999, elevation: 9999 },
  sidebarOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)' },
  sidebarPanel: { position: 'absolute', top: 0, left: 0, bottom: 0, width: SIDEBAR_WIDTH, backgroundColor: '#fff', shadowColor: '#000', shadowOffset: { width: 4, height: 0 }, shadowOpacity: 0.3, shadowRadius: 10, elevation: 25 },
  sidebarContent: { paddingTop: Platform.OS === 'ios' ? 60 : 45, paddingHorizontal: 20, paddingBottom: 40 },
  profileSection: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, backgroundColor: '#f5f5f5', borderRadius: 12, marginBottom: 15 },
  sidebarAvatarCircle: { width: 50, height: 50, borderRadius: 25, overflow: 'hidden', backgroundColor: '#ecf0f1', justifyContent: 'center', alignItems: 'center' },
  profileIconEmoji: { fontSize: 28 },
  profileImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  profileName: { fontSize: 17, fontWeight: 'bold', color: '#2c3e50' },
  profileType: { fontSize: 12, color: '#7f8c8d', marginTop: 2 },
  sidebarButton: { width: '100%', padding: 15, backgroundColor: '#f0f0f0', borderRadius: 10, marginBottom: 10 },
  sidebarBtnDisabled: { backgroundColor: '#e8e8e8', opacity: 0.6 },
  sidebarButtonText: { fontSize: 15, color: '#2c3e50', fontWeight: '500' },
  switchSection: { padding: 12, backgroundColor: '#f9f9f9', borderRadius: 10, marginTop: 4, marginBottom: 10 },
  switchTitle: { fontSize: 13, fontWeight: 'bold', color: '#7f8c8d', marginBottom: 10 },
  profileOption: { width: '100%', padding: 10, borderRadius: 8, marginBottom: 6 },
  activeProfile: { backgroundColor: '#e3f2fd' },
  profileOptionContent: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  profileOptionName: { fontSize: 14, color: '#2c3e50', flex: 1 },
  ageBadge: { fontSize: 11, color: '#999' },
  smallProfileImage: { width: 28, height: 28, borderRadius: 14, resizeMode: 'cover' },
  noLearnerBadge: { backgroundColor: '#ff9800', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 8 },
  noLearnerText: { fontSize: 10, color: '#fff' },
  noLearnersBox: { alignItems: 'center', paddingVertical: 12 },
  noLearnersText: { fontSize: 13, color: '#999' },
  noLearnersSmall: { fontSize: 11, color: '#bbb', marginTop: 4 },
  sidebarWarning: { backgroundColor: '#fff3cd', borderRadius: 8, padding: 12, marginBottom: 10 },
  sidebarWarningText: { color: '#856404', fontSize: 12, lineHeight: 18 },
  closeButton: { width: '100%', padding: 15, backgroundColor: '#e0e0e0', borderRadius: 10, marginBottom: 10, alignItems: 'center' },
  closeButtonText: { fontSize: 15, color: '#333', fontWeight: '600' },
  logoutBtn: { width: '100%', padding: 15, backgroundColor: '#ffebee', borderRadius: 10 },
  logoutBtnText: { fontSize: 15, color: '#c62828', fontWeight: '600' },
  pinOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  pinBox: { backgroundColor: 'white', borderRadius: 15, padding: 30, width: '85%', maxWidth: 350, alignItems: 'center', elevation: 10 },
  pinTitle: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50', marginBottom: 20 },
  pinInput: { width: '100%', padding: 12, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, fontSize: 18, textAlign: 'center', marginBottom: 10, color: '#333' },
  pinErr: { color: '#ff4d4f', fontSize: 13, marginBottom: 10 },
  pinBtns: { flexDirection: 'row', gap: 12, marginTop: 10 },
  pinConfirm: { paddingHorizontal: 24, paddingVertical: 10, backgroundColor: '#1890ff', borderRadius: 8 },
  pinConfirmTxt: { color: '#fff', fontSize: 15, fontWeight: '600' },
  pinCancel: { paddingHorizontal: 24, paddingVertical: 10, backgroundColor: '#ccc', borderRadius: 8 },
  pinCancelTxt: { color: '#333', fontSize: 15, fontWeight: '600' },
});