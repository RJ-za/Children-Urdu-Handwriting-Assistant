// src/screens/WordsGrid.js - FIXED (LetterGrid style)
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  ImageBackground, Image, FlatList, ActivityIndicator, Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from 'react-native-sound';

Sound.setCategory('Playback');

const { width } = Dimensions.get('window');
const COLS = 5;
const CARD_SIZE = (width - 50 - (COLS - 1) * 8) / COLS;

const API_BASE = 'http://192.168.100.97:8000/api';

const WORDS_BY_LETTER = {
  'ا': 'انار', 'ب': 'بکری', 'پ': 'پانی', 'ت': 'تتلی', 'ٹ': 'ٹماٹر',
  'ث': 'ثواب', 'ج': 'جہاز', 'چ': 'چاند', 'ح': 'حلوہ', 'خ': 'خرگوش',
  'د': 'درخت', 'ڈ': 'ڈاک', 'ذ': 'ذہین', 'ر': 'راستہ', 'ڑ': 'ڑکاں',
  'ز': 'زمین', 'ژ': 'ژالہ', 'س': 'سیب', 'ش': 'شیر', 'ص': 'صبر',
  'ض': 'ضمیر', 'ط': 'طالب', 'ظ': 'ظرف', 'ع': 'عقاب', 'غ': 'غبارہ',
  'ف': 'فاختہ', 'ق': 'قلم', 'ک': 'کتاب', 'گ': 'گلاب', 'ل': 'لڑکا',
  'م': 'مچھلی', 'ن': 'ناریل', 'و': 'وقت', 'ہ': 'ہاتھی', 'ء': 'ءاجاز',
  'ی': 'یاقوت', 'ے': 'ےکجا',
};

// ✅ Word Audio Mapping
const WORD_AUDIO_MAP = {
  'انار': 'anaar.mp3', 'بکری': 'bakri.mp3', 'پانی': 'paani.mp3',
  'تتلی': 'titli.mp3', 'ٹماٹر': 'tamaatar.mp3', 'ثواب': 'sawaab.mp3',
  'جہاز': 'jahaaz.mp3', 'چاند': 'chaand.mp3', 'حلوہ': 'halwa.mp3',
  'خرگوش': 'khargosh.mp3', 'درخت': 'darakht.mp3', 'ڈاک': 'daak.mp3',
  'ذہین': 'zaheen.mp3', 'راستہ': 'raasta.mp3', 'ڑکاں': 'rukaan.mp3',
  'زمین': 'zameen.mp3', 'ژالہ': 'zhaala.mp3', 'سیب': 'saib.mp3',
  'شیر': 'sher.mp3', 'صبر': 'sabar.mp3', 'ضمیر': 'zameer.mp3',
  'طالب': 'taalib.mp3', 'ظرف': 'zarf.mp3', 'عقاب': 'uqaab.mp3',
  'غبارہ': 'ghubaara.mp3', 'فاختہ': 'faakhta.mp3', 'قلم': 'qalam.mp3',
  'کتاب': 'kitaab.mp3', 'گلاب': 'gulaab.mp3', 'لڑکا': 'larka.mp3',
  'مچھلی': 'machhli.mp3', 'ناریل': 'naariyal.mp3', 'وقت': 'waqt.mp3',
  'ہاتھی': 'haathi.mp3', 'ءاجاز': 'aajaz.mp3', 'یاقوت': 'yaqoot.mp3',
  'ےکجا': 'yakja.mp3',
};

// ✅ Sound Cache - BILKUL LetterGrid jaisa
const soundCache = {};

// ✅ Pre-load all word sounds - BILKUL LetterGrid jaisa
const preloadWordSounds = () => {
  Object.values(WORD_AUDIO_MAP).forEach((filename) => {
    if (soundCache[filename]) return;
    
    const sound = new Sound(filename, Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('Failed to load:', filename);
        return;
      }
      soundCache[filename] = sound;
    });
  });
  console.log('Word sounds pre-loaded');
};

// ✅ Play word sound - BILKUL LetterGrid jaisa
const playWordSound = (wordName) => {
  try {
    const cleanName = wordName?.split(':')[0]?.trim() || wordName;
    const audioFile = WORD_AUDIO_MAP[cleanName];
    
    if (!audioFile || !soundCache[audioFile]) {
      console.log('No audio for:', cleanName);
      return;
    }

    const sound = soundCache[audioFile];
    sound.stop(() => {
      sound.setCurrentTime(0);
      sound.play((success) => {
        if (!success) {
          console.log('Playback failed:', cleanName);
          sound.reset();
          sound.play();
        }
      });
    });
  } catch (error) {
    console.log('Sound error:', error.message);
  }
};

const WORD_IMAGES = {
  'انار': require('../assets/word/ا/1_انار.png'),
  'بکری': require('../assets/word/ب/1_بکری.png'),
  'پانی': require('../assets/word/پ/1_پانی.png'),
  'تتلی': require('../assets/word/ت/1_تتلی.png'),
  'ٹماٹر': require('../assets/word/ٹ/1_ٹماٹر.png'),
  'ثواب': require('../assets/word/ث/1_ثواب.png'),
  'جہاز': require('../assets/word/ج/1_جہاز.png'),
  'چاند': require('../assets/word/چ/1_چاند.png'),
  'حلوہ': require('../assets/word/ح/1_حلوہ.png'),
  'خرگوش': require('../assets/word/خ/1_خرگوش.png'),
  'درخت': require('../assets/word/د/1_درخت.png'),
  'ڈاک': require('../assets/word/ڈ/1_ڈاک.png'),
  'ذہین': require('../assets/word/ذ/1_ذہین.png'),
  'راستہ': require('../assets/word/ر/1_راستہ.png'),
  'ڑکاں': require('../assets/word/ڑ/1_ڑکاں.png'),
  'زمین': require('../assets/word/ز/1_زمین.png'),
  'ژالہ': require('../assets/word/ژ/1_ژالہ.png'),
  'سیب': require('../assets/word/س/1_سیب.png'),
  'شیر': require('../assets/word/ش/1_شیر.png'),
  'صبر': require('../assets/word/ص/1_صبر.png'),
  'ضمیر': require('../assets/word/ض/1_ضمیر.png'),
  'طالب': require('../assets/word/ط/1_طالب.png'),
  'ظرف': require('../assets/word/ظ/1_ظرف.png'),
  'عقاب': require('../assets/word/ع/1_عقاب.png'),
  'غبارہ': require('../assets/word/غ/1_غبارہ.png'),
  'فاختہ': require('../assets/word/ف/1_فاختہ.png'),
  'قلم': require('../assets/word/ق/1_قلم.png'),
  'کتاب': require('../assets/word/ک/1_کتاب.png'),
  'گلاب': require('../assets/word/گ/1_گلاب.png'),
  'لڑکا': require('../assets/word/ل/1_لڑکا.png'),
  'مچھلی': require('../assets/word/م/1_مچھلی.png'),
  'ناریل': require('../assets/word/ن/1_ناریل.png'),
  'وقت': require('../assets/word/و/1_وقت.png'),
  'ہاتھی': require('../assets/word/ہ/1_ہاتھی.png'),
  'ءاجاز': require('../assets/word/ء/1_ءاجاز.png'),
  'یاقوت': require('../assets/word/ی/1_یاقوت.png'),
  'ےکجا': require('../assets/word/ے/1_ےکجا.png'),
};

const URDU_LETTERS = Object.keys(WORDS_BY_LETTER);

export default function WordsGrid({ navigation, route }) {
  const { lessonId, learnerId, learnerName, userName, category } = route?.params || {};

  const [exercises, setExercises] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ✅ Pre-load sounds on mount - BILKUL LetterGrid jaisa
  useEffect(() => {
    preloadWordSounds();
    return () => {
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
      const res = await fetch(API_BASE + '/exercises/?lesson_id=' + lessonId, {
        headers: { Authorization: 'Token ' + token },
      });
      if (!res.ok) throw new Error('Failed');
      const data = await res.json();
      const filtered = data.filter(ex => {
        const letter = ex.letter || ex.name?.[0];
        return WORDS_BY_LETTER[letter] && ex.name === WORDS_BY_LETTER[letter];
      });
      setExercises(filtered.length > 0 ? filtered : URDU_LETTERS.map((letter, index) => ({
        id: 'word_' + letter, name: WORDS_BY_LETTER[letter], letter: letter, order: index + 1,
      })));
    } catch (err) {
      setExercises(URDU_LETTERS.map((letter, index) => ({
        id: 'word_' + letter, name: WORDS_BY_LETTER[letter], letter: letter, order: index + 1,
      })));
    }
  };

  const fetchProgress = async () => {
    if (!learnerId) { setLoading(false); return; }
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(API_BASE + '/progress/?learner_id=' + learnerId, {
        headers: { Authorization: 'Token ' + token },
      });
      if (!res.ok) return;
      const data = await res.json();
      const map = {};
      data.forEach(p => {
        map[p.exercise] = { attempts_count: p.attempts_count, completed: p.completed };
      });
      setProgressMap(map);
    } catch (err) {}
    finally { setLoading(false); }
  };

  const isUnlocked = useCallback((index) => {
    if (index === 0) return true;
    const prev = exercises[index - 1];
    if (!prev) return false;
    const pp = progressMap[prev.id];
    if (!pp) return false;
    return pp.attempts_count >= 3 || pp.completed === true;
  }, [exercises, progressMap]);

  // ✅ Play sound THEN navigate - BILKUL LetterGrid jaisa
  const handleWordPress = (exercise, index) => {
    if (!isUnlocked(index)) return;
    const word = exercise.name || WORDS_BY_LETTER[exercise.letter];
    
    playWordSound(word);
    
    setTimeout(() => {
      navigation.navigate('WordsTracing', {
        letter: word, word: word, baseLetter: exercise.letter,
        traceImg: exercise.trace_img, hintImg: exercise.hint_img,
        lessonId, learnerId, learnerName: learnerName || userName,
        exerciseId: exercise.id, category: category, wordIndex: 1,
      });
    }, 2000);
  };

  // ✅ BAKI SAB CODE SAME (renderLetterTile, loading, error, empty, return, styles)
  const renderLetterTile = useCallback(({ item, index }) => {
    const unlocked = isUnlocked(index);
    const prog = progressMap[item.id];
    const completed = prog?.completed || false;
    const attempts = prog?.attempts_count || 0;
    const letter = item.letter || item.name?.[0] || '?';
    const word = item.name || WORDS_BY_LETTER[letter] || letter;
    const imageSource = WORD_IMAGES[word];

    return (
      <TouchableOpacity
        style={[styles.tile, !unlocked && styles.tileLocked, unlocked && styles.tileUnlocked]}
        onPress={() => handleWordPress(item, index)}
        disabled={!unlocked}
        activeOpacity={unlocked ? 0.7 : 1}
      >
        {imageSource ? (
          <Image source={imageSource} style={styles.tileImage} resizeMode="contain" />
        ) : (
          <View style={[styles.tileImage, styles.fallbackBox]}><Text style={styles.fallbackText}>{word}</Text></View>
        )}
        <Text style={[styles.tileName, !unlocked && styles.tileNameLocked]} numberOfLines={1}>{word}</Text>
        <View style={styles.letterBadge}><Text style={styles.letterBadgeText}>{letter}</Text></View>
        {completed && <View style={styles.completedBadge}><Text style={styles.completedText}>✓</Text></View>}
        {!completed && unlocked && attempts > 0 && <View style={styles.attemptsBadge}><Text style={styles.attemptsText}>{attempts}/3</Text></View>}
        {!unlocked && <View style={styles.lockOverlay}><Text style={styles.lockIcon}>🔒</Text></View>}
      </TouchableOpacity>
    );
  }, [isUnlocked, progressMap]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.centerContent}><ActivityIndicator size="large" color="#C8F547" /><Text style={styles.loadingText}>لوڈ ہو رہا ہے...</Text></View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.centerContent}>
            <Text style={styles.errorText}>⚠️ {error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => { setError(''); setLoading(true); fetchExercises(); fetchProgress(); }}><Text style={styles.retryText}>دوبارہ کوشش</Text></TouchableOpacity>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  if (!exercises.length) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.centerContent}><Text style={styles.emptyText}>کوئی مشق دستیاب نہیں</Text></View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  const totalExercises = exercises.length;
  const completedCount = Object.values(progressMap).filter(p => p.completed).length;

  return (
    <SafeAreaView style={styles.container}>
      <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}><Text style={styles.backText}>← واپس</Text></TouchableOpacity>
          <View style={styles.headerCenter}><Text style={styles.headerTitle}>{category || 'الفاظ'}</Text><Text style={styles.headerSubtitle}>{learnerName || userName || 'مہمان'}</Text></View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.progressBtn} onPress={() => navigation.navigate('Progress', { learnerId, lessonId })}><Text style={styles.progressBtnText}>📊</Text></TouchableOpacity>
            <TouchableOpacity style={styles.mistakesBtn} onPress={() => navigation.navigate('Mistakes', { learnerId, lessonId })}><Text style={styles.mistakesBtnText}>⚠️</Text></TouchableOpacity>
          </View>
        </View>
        
        <View style={styles.progressBarWrap}><View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: totalExercises > 0 ? (completedCount / totalExercises) * 100 + '%' : '0%' }]} /></View><Text style={styles.progressBarText}>{completedCount}/{totalExercises} مکمل</Text></View>
        <View style={styles.legend}>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#22c55e' }]} /><Text style={styles.legendText}>مکمل</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} /><Text style={styles.legendText}>جاری</Text></View>
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#94a3b8' }]} /><Text style={styles.legendText}>مقفل</Text></View>
        </View>
        <FlatList data={exercises} renderItem={renderLetterTile} keyExtractor={(item) => String(item.id)} numColumns={COLS} contentContainerStyle={styles.gridContainer} showsVerticalScrollIndicator={false} extraData={progressMap} />
      </ImageBackground>
    </SafeAreaView>
  );
}

// ✅ Styles SAME
const styles = StyleSheet.create({
  container: { flex: 1 }, bgImage: { flex: 1, width: '100%', height: '100%' },
  centerContent: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  loadingText: { marginTop: 12, fontSize: 14, color: '#C8F547', fontWeight: '600' },
  errorText: { color: '#ef4444', fontSize: 14, textAlign: 'center', marginBottom: 12 },
  emptyText: { color: '#94a3b8', fontSize: 16, textAlign: 'center' },
  retryBtn: { backgroundColor: '#C8F547', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, marginTop: 10 },
  retryText: { color: '#1e293b', fontWeight: '700' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.95)', paddingTop: 45, paddingHorizontal: 16, paddingBottom: 12, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, elevation: 5 },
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
  statsBar: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: 'rgba(255,255,255,0.9)', marginHorizontal: 15, marginTop: 10, paddingVertical: 10, borderRadius: 14, elevation: 3 },
  statItem: { alignItems: 'center' },
  statLabel: { fontSize: 10, color: '#64748b', fontWeight: '500' },
  statValue: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  progressBarWrap: { marginHorizontal: 15, marginTop: 10 },
  progressBarBg: { height: 6, backgroundColor: '#e2e8f0', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: 6, backgroundColor: '#C8F547', borderRadius: 3 },
  progressBarText: { textAlign: 'center', marginTop: 4, fontSize: 10, color: '#64748b', fontWeight: '600' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginVertical: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 10, color: '#64748b' },
  gridContainer: { paddingHorizontal: 15, paddingBottom: 30 },
  tile: { width: CARD_SIZE, height: CARD_SIZE + 30, margin: 4, borderRadius: 12, alignItems: 'center', justifyContent: 'center', position: 'relative', elevation: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, overflow: 'hidden' },
  tileUnlocked: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#e2e8f0' },
  tileLocked: { backgroundColor: '#4b4b4b', opacity: 0.7 },
  tileImage: { width: CARD_SIZE - 16, height: CARD_SIZE - 24 },
  fallbackBox: { justifyContent: 'center', alignItems: 'center', backgroundColor: '#f1f5f9', borderRadius: 8, borderWidth: 1, borderColor: '#e2e8f0' },
  fallbackText: { fontSize: 12, fontWeight: 'bold', color: '#2c3e50' },
  tileName: { fontSize: 10, fontWeight: '600', color: '#1e293b', marginTop: 2, textAlign: 'center', paddingHorizontal: 2 },
  tileNameLocked: { color: '#94a3b8' },
  letterBadge: { position: 'absolute', top: 3, left: 3, backgroundColor: '#4CAF50', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 6, zIndex: 10 },
  letterBadgeText: { color: '#fff', fontSize: 8, fontWeight: '700' },
  completedBadge: { position: 'absolute', top: 3, right: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: '#22c55e', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  completedText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  attemptsBadge: { position: 'absolute', bottom: 3, right: 3, backgroundColor: '#f59e0b', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 8, zIndex: 10 },
  attemptsText: { color: '#fff', fontSize: 8, fontWeight: '700' },
  lockOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  lockIcon: { fontSize: 24 },
});