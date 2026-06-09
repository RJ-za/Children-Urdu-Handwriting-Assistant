/**
 * LetterGridScreen.js
 * React Native port of Next.js LetterGrid with full progress tracking,
 * lock/unlock system, and API integration.
 *
 * Props:
 *   lessonId      – current lesson ID
 *   onBack        – callback to go back
 *   learnerId     – learner's ID
 *   learnerName   – learner's display name
 *   onOpenExercise– callback(exercise) when a letter tile is tapped
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Dimensions,
  FlatList,
  ActivityIndicator,
  Image,
} from 'react-native';

const { width } = Dimensions.get('window');
const API_BASE = 'http://192.168.100.97:8000/api';
const MEDIA_BASE = 'http://192.168.100.97:8000'; 
const COLS = 6;
const TILE = (width * 0.88) / COLS - 6;

// ─── helpers ────────────────────────────────────────────────────────────────

const getToken = () => {
  // Replace with AsyncStorage in production
  try {
    return global.__authToken || '';
  } catch {
    return '';
  }
};

// ─── component ───────────────────────────────────────────────────────────────

export default function LetterGridScreen({
  lessonId,
  onBack,
  learnerId,
  learnerName,
  onOpenExercise,
}) {
  const [exercises, setExercises] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch exercises for the lesson
  useEffect(() => {
    if (!lessonId) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/exercises/?lesson_id=${lessonId}`, {
          headers: { Authorization: `Token ${getToken()}` },
        });
        if (!res.ok) throw new Error('مشقیں لوڈ نہیں ہو سکیں');
        setExercises(await res.json());
      } catch (e) {
        setError(e.message);
      }
    })();
  }, [lessonId]);

  // Fetch / refresh progress
  const fetchProgress = useCallback(async () => {
    if (!learnerId) return;
    try {
      const res = await fetch(`${API_BASE}/progress/?learner_id=${learnerId}`, {
        headers: { Authorization: `Token ${getToken()}` },
      });
      if (!res.ok) throw new Error('پیش رفت لوڈ نہیں ہو سکی');
      const data = await res.json();
      const map = {};
      data.forEach(p => {
        map[p.exercise] = { attempts_count: p.attempts_count, completed: p.completed };
      });
      setProgressMap(map);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [learnerId]);

  useEffect(() => { fetchProgress(); }, [fetchProgress]);

  // Unlock logic
  const isUnlocked = useCallback(
    (index) => {
      if (index === 0) return true;
      const prev = exercises[index - 1];
      const pp = progressMap[prev?.id];
      if (!pp) return false;
      return pp.attempts_count >= 3 || pp.completed === true;
    },
    [exercises, progressMap],
  );

  // After a letter session, refresh progress
  const handleLetterComplete = useCallback(async () => {
    await fetchProgress();
  }, [fetchProgress]);

  // Tile press handler
  const handleTilePress = useCallback(
    (exercise, index) => {
      if (!isUnlocked(index)) return;
      onOpenExercise && onOpenExercise(exercise, handleLetterComplete);
    },
    [isUnlocked, onOpenExercise, handleLetterComplete],
  );

  // Render each tile
  const renderItem = ({ item, index }) => {
    const unlocked = isUnlocked(index);
    const prog = progressMap[item.id];
    const completed = prog?.completed ?? false;
    const attempts = prog?.attempts_count ?? 0;

    // Build image URL – assumes images are stored under /URDU/{name}.jpg
    const imageUrl = `http://192.168.100.97:8000/URDU/${item.name}.jpg`;

    return (
      <TouchableOpacity
        onPress={() => handleTilePress(item, index)}
        activeOpacity={unlocked ? 0.7 : 1}
        style={[styles.tile, !unlocked && styles.tileLocked]}
      >
        <Image
          source={{ uri: imageUrl }}
          style={styles.tileImage}
          resizeMode="contain"
        />

        {!unlocked && (
          <View style={styles.lockOverlay}>
            <Text style={styles.lockIcon}>🔒</Text>
          </View>
        )}

        {completed && (
          <View style={styles.completedBadge}>
            <Text style={styles.completedIcon}>✓</Text>
          </View>
        )}

        {!completed && unlocked && attempts > 0 && (
          <View style={styles.attemptsBadge}>
            <Text style={styles.attemptsText}>{attempts}/3</Text>
          </View>
        )}

        <Text style={[styles.tileName, !unlocked && styles.tileNameLocked]}>
          {item.name}
        </Text>
      </TouchableOpacity>
    );
  };

  // Loading / error / empty states
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#C8F547" />
        <Text style={styles.loadingText}>لوڈ ہو رہا ہے…</Text>
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>⚠️ {error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={fetchProgress}>
          <Text style={styles.retryText}>دوبارہ کوشش کریں</Text>
        </TouchableOpacity>
      </View>
    );
  }
  if (!exercises.length) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>اس سبق کے لیے کوئی مشق نہیں</Text>
      </View>
    );
  }

  const completedCount = exercises.filter(ex => progressMap[ex.id]?.completed).length;

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#0f1923" />
      <View style={[styles.bg, { backgroundColor: '#0f1923' }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={onBack}>
            <Text style={styles.backText}>← واپس</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>حروف تہجی</Text>
            {learnerName ? <Text style={styles.headerSub}>{learnerName}</Text> : null}
          </View>
          <View style={styles.progressPill}>
            <Text style={styles.progressText}>
              {completedCount}/{exercises.length}
            </Text>
            <Text style={styles.progressLabel}> مکمل</Text>
          </View>
        </View>

        {/* Progress bar */}
        <View style={styles.progressBarWrap}>
          <View
            style={[
              styles.progressBarFill,
              { width: `${(completedCount / exercises.length) * 100}%` },
            ]}
          />
        </View>

        {/* Grid */}
        <FlatList
          data={exercises}
          renderItem={renderItem}
          keyExtractor={ex => String(ex.id)}
          numColumns={COLS}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        />

        {/* Legend */}
        <View style={styles.legend}>
          <LegendDot color="#22c55e" label="مکمل" />
          <LegendDot color="#f59e0b" label="جاری" />
          <LegendDot color="#94a3b8" label="مقفل" />
        </View>
      </View>
    </SafeAreaView>
  );
}

function LegendDot({ color, label }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendLabel}>{label}</Text>
    </View>
  );
}

// ─── styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0f1923' },
  bg: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f1923' },
  loadingText: { marginTop: 14, color: '#C8F547', fontSize: 15, fontWeight: '600' },
  errorText: { color: '#f87171', fontSize: 15, textAlign: 'center', marginHorizontal: 30 },
  emptyText: { color: '#94a3b8', fontSize: 15 },
  retryBtn: {
    marginTop: 16,
    backgroundColor: '#C8F547',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryText: { color: '#0f1923', fontWeight: '700' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(15,25,35,0.88)',
    paddingHorizontal: 16,
    paddingVertical: 14,
    paddingTop: 50,
  },
  backBtn: {
    backgroundColor: 'rgba(200,245,71,0.15)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#C8F547',
  },
  backText: { color: '#C8F547', fontWeight: '700', fontSize: 14 },
  headerCenter: { alignItems: 'center' },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: '800', letterSpacing: 1 },
  headerSub: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  progressPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(200,245,71,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C8F547',
  },
  progressText: { color: '#C8F547', fontWeight: '800', fontSize: 15 },
  progressLabel: { color: '#C8F547', fontSize: 11 },
  progressBarWrap: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: 0,
  },
  progressBarFill: {
    height: 4,
    backgroundColor: '#C8F547',
    borderRadius: 2,
  },
  grid: {
    paddingHorizontal: 10,
    paddingTop: 16,
    paddingBottom: 12,
  },
  tile: {
    width: TILE,
    height: TILE + 14,
    margin: 3,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 5,
    overflow: 'hidden',
  },
  tileLocked: {
    backgroundColor: 'rgba(255,255,255,0.35)',
    elevation: 1,
  },
  tileImage: { width: TILE - 10, height: TILE - 18 },
  tileName: {
    fontSize: 9,
    fontWeight: '700',
    color: '#0f1923',
    marginTop: 2,
    textAlign: 'center',
  },
  tileNameLocked: { color: '#94a3b8' },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,25,35,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  lockIcon: { fontSize: 20 },
  completedBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    backgroundColor: '#22c55e',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  completedIcon: { color: '#fff', fontSize: 11, fontWeight: '900' },
  attemptsBadge: {
    position: 'absolute',
    bottom: 18,
    right: 3,
    backgroundColor: '#f59e0b',
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 8,
    zIndex: 10,
  },
  attemptsText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    backgroundColor: 'rgba(15,25,35,0.82)',
    paddingVertical: 10,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  legendLabel: { color: '#cbd5e1', fontSize: 12 },
});