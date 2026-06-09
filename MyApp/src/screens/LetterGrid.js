// src/screens/LetterGrid.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ImageBackground,
  Image,
  FlatList,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from 'react-native-sound';  // ✅ ADDED

// Enable playback
Sound.setCategory('Playback');  // ✅ ADDED

const { width } = Dimensions.get('window');
const COLS = 5;
const CARD_SIZE = (width - 50 - (COLS - 1) * 8) / COLS;

const API_BASE = 'http://192.168.100.97:8000/api';
const MEDIA_BASE = 'http://192.168.100.97:8000';

// ─────────────────────────────────────────────────────────────────────
// ✅ AUDIO MAPPING - Letter names to audio files
// ─────────────────────────────────────────────────────────────────────
const LETTER_AUDIO_MAP = {
 'ا': 'alif.mp3',
  'ب': 'be.mp3',
  'ت': 'te.mp3',
  'ث': 'se.mp3',
  'ج': 'jeem.mp3',
  'ح': 'ha_mohal.mp3',
  'خ': 'khe.mp3',
  'د': 'daal.mp3',
  'ذ': 'zaal.mp3',
  'ر': 're.mp3',
  'ز': 'ze.mp3',
  'س': 'seen.mp3',
  'ش': 'sheen.mp3',
  'ص': 'suaad.mp3',
  'ض': 'zuaad.mp3',
  'ط': 'toay.mp3',
  'ظ': 'zoay.mp3',
  'ع': 'ain.mp3',
  'غ': 'ghain.mp3',
  'ف': 'fe.mp3',
  'ق': 'qaaf.mp3',
  'ل': 'laam.mp3',
  'م': 'meem.mp3',
  'ن': 'noon.mp3',
  'و': 'wao.mp3',
  'ہ': 'he_gol.mp3',
  'ء': 'hamza.mp3',
  'ی': 'ye_bari.mp3',
  'ے': 'ye_bari.mp3',
  'ٹ': 'tte.mp3',
  'پ': 'pe.mp3',
  'چ': 'che.mp3',
  'ڈ': 'ddaal.mp3',
  'ڑ': 'rre.mp3',
  'ژ': 'zhe.mp3',
  'ک': 'kaaf.mp3',
  'گ': 'gaaf.mp3',
  'ھ': 'he_do_chashmi.mp3',
  'ۓ': 'ye_hamza.mp3',
};

// ✅ Sound Cache
const soundCache = {};

// ✅ Pre-load all letter sounds
const preloadLetterSounds = () => {
  Object.values(LETTER_AUDIO_MAP).forEach((filename) => {
    if (soundCache[filename]) return;
    
    const sound = new Sound(filename, Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log(`❌ Failed to load: ${filename}`);
        return;
      }
      soundCache[filename] = sound;
    });
  });
  console.log('📁 Letter sounds pre-loaded');
};

// ✅ Play letter sound
const playLetterSound = (letterName) => {
  try {
    // Clean letter name (remove extra parts like ":initial")
    const cleanName = letterName?.split(':')[0] || letterName;
    const audioFile = LETTER_AUDIO_MAP[cleanName];
    
    if (!audioFile || !soundCache[audioFile]) {
      console.log(`❌ No audio for: ${cleanName}`);
      return;
    }

    const sound = soundCache[audioFile];
    sound.stop(() => {
      sound.setCurrentTime(0);
      sound.play((success) => {
        if (!success) {
          console.log(`❌ Playback failed: ${cleanName}`);
          sound.reset();
          sound.play();
        }
      });
    });
  } catch (error) {
    console.log('❌ Sound error:', error.message);
  }
};

export default function LetterGrid({ navigation, route }) {
  const { lessonId, learnerId, learnerName, userName, category } = route?.params || {};

  const [exercises, setExercises] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [imgErrors, setImgErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ✅ Pre-load sounds on mount
  useEffect(() => {
    preloadLetterSounds();
    
    return () => {
      // Release sounds on unmount
      Object.values(soundCache).forEach(sound => {
        try { sound.release(); } catch (e) {}
      });
    };
  }, []);

  useEffect(() => {
    if (!lessonId) return;
    fetchExercises();
    fetchProgress();
  }, [lessonId]);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (lessonId) fetchProgress();
    });
    return unsubscribe;
  }, [navigation, lessonId]);

  const fetchExercises = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(`${API_BASE}/exercises/?lesson_id=${lessonId}`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch exercises');
      const data = await res.json();
      setExercises(data);
      setImgErrors({});
    } catch (err) {
      setError(err.message);
    }
  };

  const fetchProgress = async () => {
    if (!learnerId) { setLoading(false); return; }
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(`${API_BASE}/progress/?learner_id=${learnerId}`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const map = {};
      data.forEach(p => {
        map[p.exercise] = { attempts_count: p.attempts_count, completed: p.completed };
      });
      setProgressMap(map);
    } catch (err) {
      console.error('Progress fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const isUnlocked = useCallback((index) => {
    if (index === 0) return true;
    const prevExercise = exercises[index - 1];
    if (!prevExercise) return false;
    const prevProgress = progressMap[prevExercise.id];
    if (!prevProgress) return false;
    return prevProgress.attempts_count >= 3 || prevProgress.completed === true;
  }, [exercises, progressMap]);

  const handleImageError = useCallback((exerciseId) => {
    setImgErrors(prev => ({ ...prev, [exerciseId]: true }));
  }, []);

  // ✅ Play sound THEN navigate to tracing
  const handleExercisePress = (exercise, index) => {
    if (!isUnlocked(index)) return;
    
    // Play letter sound first
    playLetterSound(exercise.name);
    
    // Navigate after small delay
    setTimeout(() => {
      navigation.navigate('LetterTracing', {
        letter: exercise.name,
        traceImg: exercise.trace_img,
        hintImg: exercise.hint_img,
        voice: exercise.voice,
        lessonId,
        learnerId,
        learnerName: learnerName || userName,
        exerciseId: exercise.id,
      });
    }, 400); // 400ms delay for sound
  };

  const renderExerciseTile = useCallback(({ item, index }) => {
    const unlocked = isUnlocked(index);
    const prog = progressMap[item.id];
    const completed = prog?.completed || false;
    const attempts = prog?.attempts_count || 0;
    const hasImgError = imgErrors[item.id] || false;
    const letterPart = item.name?.split(':')[0] || item.name?.[0] || 'ا';
    const imageUrl = `${MEDIA_BASE}/URDU/${letterPart}.jpg`;

    return (
      <TouchableOpacity
        style={[styles.tile, !unlocked && styles.tileLocked, unlocked && styles.tileUnlocked]}
        onPress={() => handleExercisePress(item, index)}
        disabled={!unlocked}
        activeOpacity={unlocked ? 0.7 : 1}
      >
        {!hasImgError ? (
          <Image
            source={{ uri: imageUrl }}
            style={styles.tileImage}
            resizeMode="contain"
            onError={() => handleImageError(item.id)}
          />
        ) : (
          <View style={[styles.tileImage, styles.fallbackBox]}>
            <Text style={styles.fallbackText}>{letterPart}</Text>
          </View>
        )}

        <Text style={[styles.tileName, !unlocked && styles.tileNameLocked]} numberOfLines={1}>
          {item.name}
        </Text>

        {completed && (
          <View style={styles.completedBadge}>
            <Text style={styles.completedText}>✓</Text>
          </View>
        )}

        {!completed && unlocked && attempts > 0 && (
          <View style={styles.attemptsBadge}>
            <Text style={styles.attemptsText}>{attempts}/3</Text>
          </View>
        )}

        {!unlocked && (
          <View style={styles.lockOverlay}>
            <Text style={styles.lockIcon}>🔒</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }, [isUnlocked, progressMap, imgErrors, handleImageError]);

  // Loading
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.centerContent}>
            <ActivityIndicator size="large" color="#C8F547" />
            <Text style={styles.loadingText}>لوڈ ہو رہا ہے...</Text>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  // Error
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.centerContent}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => { setError(''); setLoading(true); fetchExercises(); fetchProgress(); }}>
              <Text style={styles.retryText}>دوبارہ کوشش</Text>
            </TouchableOpacity>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  // Empty
  if (!exercises.length) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.centerContent}>
            <Text style={styles.emptyText}>کوئی مشق دستیاب نہیں</Text>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  const totalExercises = exercises.length;
  const completedCount = Object.values(progressMap).filter(p => p.completed).length;

  return (
    <SafeAreaView style={styles.container}>
      <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← واپس</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle} numberOfLines={1}>{category || 'حروف'}</Text>
            <Text style={styles.headerSubtitle}>{learnerName || userName || 'مہمان'}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.progressBtn} onPress={() => navigation.navigate('Progress', { learnerId, lessonId })}>
              <Text style={styles.progressBtnText}>📊</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.mistakesBtn} onPress={() => navigation.navigate('Mistakes', { learnerId, lessonId })}>
              <Text style={styles.mistakesBtnText}>⚠️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressBarWrap}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${totalExercises > 0 ? (completedCount / totalExercises) * 100 : 0}%` }]} />
          </View>
          <Text style={styles.progressBarText}>{completedCount}/{totalExercises} مکمل • {totalExercises > 0 ? Math.round((completedCount / totalExercises) * 100) : 0}%</Text>
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#22c55e' }]} /><Text style={styles.legendText}>مکمل</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} /><Text style={styles.legendText}>جاری</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#94a3b8' }]} /><Text style={styles.legendText}>مقفل</Text></View>
        </View>

        {/* Grid */}
        <FlatList
          data={exercises}
          renderItem={renderExerciseTile}
          keyExtractor={(item) => String(item.id)}
          numColumns={COLS}
          contentContainerStyle={styles.gridContainer}
          showsVerticalScrollIndicator={false}
          extraData={progressMap}
        />
      </ImageBackground>
    </SafeAreaView>
  );
}

// ─── Styles (SAME AS BEFORE - NO CHANGES) ──────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  bgImage: { flex: 1, width: '100%', height: '100%' },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#C8F547', fontWeight: '600' },
  errorText: { color: '#ef4444', fontSize: 14, textAlign: 'center', marginBottom: 12 },
  emptyText: { color: '#94a3b8', fontSize: 16, textAlign: 'center' },
  retryBtn: { backgroundColor: '#C8F547', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  retryText: { color: '#1e293b', fontWeight: '700' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)', paddingTop: 45, paddingHorizontal: 16, paddingBottom: 12,
    borderBottomLeftRadius: 20, borderBottomRightRadius: 20, elevation: 5,
  },
  backBtn: { backgroundColor: '#4CAF50', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, minWidth: 70, alignItems: 'center' },
  backText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  headerCenter: { alignItems: 'center', flex: 1, marginHorizontal: 10 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  headerSubtitle: { fontSize: 11, color: '#7f8c8d', marginTop: 2 },
  headerRight: { flexDirection: 'row', gap: 8 },
  progressBtn: { padding: 8, backgroundColor: 'rgba(34,197,94,0.15)', borderRadius: 10 },
  progressBtnText: { fontSize: 18 },
  mistakesBtn: { padding: 8, backgroundColor: 'rgba(239,68,68,0.15)', borderRadius: 10 },
  mistakesBtnText: { fontSize: 18 },
  progressBarWrap: { marginHorizontal: 15, marginTop: 10 },
  progressBarBg: { height: 6, backgroundColor: '#e2e8f0', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: 6, backgroundColor: '#C8F547', borderRadius: 3 },
  progressBarText: { textAlign: 'center', marginTop: 4, fontSize: 10, color: '#64748b', fontWeight: '600' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginVertical: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 10, color: '#64748b' },
  gridContainer: { paddingHorizontal: 15, paddingBottom: 30 },
  tile: {
    width: CARD_SIZE, height: CARD_SIZE + 22, margin: 4, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', position: 'relative',
    elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 4, overflow: 'hidden',
  },
  tileUnlocked: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#e2e8f0' },
  tileLocked: { backgroundColor: '#4b4b4b', opacity: 0.7 },
  tileImage: { width: CARD_SIZE - 16, height: CARD_SIZE - 16 },
  fallbackBox: { justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  fallbackText: { fontSize: 28, fontWeight: 'bold', color: '#2c3e50' },
  tileName: { fontSize: 9, fontWeight: '600', color: '#1e293b', marginTop: 2, textAlign: 'center', paddingHorizontal: 2 },
  tileNameLocked: { color: '#94a3b8' },
  completedBadge: { position: 'absolute', top: 3, right: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: '#22c55e', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  completedText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  attemptsBadge: { position: 'absolute', bottom: 3, right: 3, backgroundColor: '#f59e0b', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 8, zIndex: 10 },
  attemptsText: { color: '#fff', fontSize: 8, fontWeight: '700' },
  lockOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  lockIcon: { fontSize: 24 },
});