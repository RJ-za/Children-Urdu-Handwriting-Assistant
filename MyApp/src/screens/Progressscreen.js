import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Platform,
  Dimensions,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const { width } = Dimensions.get('window');
const API_BASE_URL = 'http://192.168.100.97:8000/api';
//const API_BASE_URL = 'http://192.168.31.247:8000/api';
// const API_BASE_URL = 'http://172.17.80.221:8000/api';
export default function ProgressScreen({ navigation, route }) {
  const { learnerId, userId, userName } = route.params || {};

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lessons, setLessons] = useState([]);
  const [exercisesMap, setExercisesMap] = useState({});
  const [progressMap, setProgressMap] = useState({});

  const fetchAllData = useCallback(async () => {
    if (!learnerId) {
      setError('شاگرد کی شناخت موجود نہیں');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    setError('');
    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) {
        navigation.replace('Login');
        return;
      }

      // 1. Fetch lessons (tracing mode only)
      const lessonsRes = await fetch(`${API_BASE_URL}/lessons/`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (!lessonsRes.ok) throw new Error('Failed');
      const allLessons = await lessonsRes.json();
      const tracingLessons = allLessons.filter((l) => l.mode === 'tracing');
      setLessons(tracingLessons);

      // 2. Fetch exercises for each lesson
      const exercisesData = {};
      for (const lesson of tracingLessons) {
        try {
          const exRes = await fetch(
            `${API_BASE_URL}/exercises/?lesson_id=${lesson.id}`,
            { headers: { Authorization: `Token ${token}` } }
          );
          if (exRes.ok) {
            exercisesData[lesson.id] = await exRes.json();
          } else {
            exercisesData[lesson.id] = [];
          }
        } catch (_) {
          exercisesData[lesson.id] = [];
        }
      }
      setExercisesMap(exercisesData);

      // 3. Fetch progress
      const progressRes = await fetch(
        `${API_BASE_URL}/progress/?learner_id=${learnerId}`,
        { headers: { Authorization: `Token ${token}` } }
      );
      if (!progressRes.ok) throw new Error('Failed');
      const progressList = await progressRes.json();
      const progressLookup = {};
      progressList.forEach((p) => {
        progressLookup[p.exercise] = p;
      });
      setProgressMap(progressLookup);
    } catch (err) {
      console.error('Progress fetch error:', err.message);
      setError('پیشرفت کا ڈیٹا لوڈ نہیں ہو سکا');
    } finally {
      setLoading(false);
    }
  }, [learnerId, navigation]);

  // ✅ Fix: useFocusEffect with stable callback
  useFocusEffect(
    useCallback(() => {
      fetchAllData();
    }, [fetchAllData])
  );

  // Stats
  const allExercises = Object.values(exercisesMap).flat();
  const totalExercises = allExercises.length;
  const totalCompleted = allExercises.filter(
    (ex) => progressMap[ex.id]?.completed === true
  ).length;
  const remainingCount = totalExercises - totalCompleted;
  const overallPercent = totalExercises > 0 ? Math.round((totalCompleted / totalExercises) * 100) : 0;

  const getProgressColor = (percent) => {
    if (percent >= 80) return '#4CAF50';
    if (percent >= 50) return '#FF9800';
    if (percent > 0) return '#2196F3';
    return '#e0e0e0';
  };

  // Loading
  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>پیشرفت لوڈ ہو رہی ہے...</Text>
      </SafeAreaView>
    );
  }

  // Error
  if (error) {
    return (
      <SafeAreaView style={styles.centered}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <Text style={styles.errorIcon}>⚠️</Text>
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={fetchAllData}>
          <Text style={styles.retryText}>دوبارہ کوشش کریں</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.backBtnAlt} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnAltText}>واپس جائیں</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f6fa" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← واپس</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>پیشرفت جائزہ</Text>
        <View style={styles.learnerBadge}>
          <Text style={styles.learnerBadgeText}>
            {userName || 'شاگرد'} • ID: {learnerId}
          </Text>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Overall Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>📊 مجموعی پیشرفت</Text>

          <View style={styles.summaryRow}>
            <View style={styles.summaryStatBox}>
              <Text style={[styles.summaryStatValue, { color: '#4CAF50' }]}>{totalCompleted}</Text>
              <Text style={styles.summaryStatLabel}>مکمل</Text>
            </View>

            <View style={[styles.summaryCircle, { borderColor: getProgressColor(overallPercent) }]}>
              <Text style={[styles.summaryPercent, { color: getProgressColor(overallPercent) }]}>
                {overallPercent}%
              </Text>
            </View>

            <View style={styles.summaryStatBox}>
              <Text style={[styles.summaryStatValue, { color: '#e53935' }]}>{remainingCount}</Text>
              <Text style={styles.summaryStatLabel}>باقی</Text>
            </View>
          </View>

          <View style={styles.bigBarBg}>
            <View style={[styles.bigBarFill, { width: `${overallPercent}%`, backgroundColor: getProgressColor(overallPercent) }]} />
          </View>
          <Text style={styles.summarySubtext}>{totalExercises} مشقوں میں سے {totalCompleted} مکمل</Text>
        </View>

        {/* Lesson Cards */}
        {lessons.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyLabel}>کوئی سبق دستیاب نہیں</Text>
          </View>
        ) : (
          lessons.map((lesson) => {
            const exercises = exercisesMap[lesson.id] || [];
            const total = exercises.length;
            const completed = exercises.filter((ex) => progressMap[ex.id]?.completed === true).length;
            const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
            const remaining = exercises.filter((ex) => !progressMap[ex.id]?.completed);
            const isComplete = remaining.length === 0 && total > 0;
            const progressColor = getProgressColor(percent);

            return (
              <View key={lesson.id} style={styles.lessonCard}>
                <View style={styles.lessonHeader}>
                  <View style={styles.lessonTitleRow}>
                    <Text style={styles.lessonIcon}>{isComplete ? '✅' : percent > 0 ? '🔄' : '📝'}</Text>
                    <Text style={styles.lessonTitle}>سبق: {lesson.level}</Text>
                  </View>
                  <View style={[styles.lessonStatsBadge, { backgroundColor: progressColor + '20' }]}>
                    <Text style={[styles.lessonStatsText, { color: progressColor }]}>
                      {completed}/{total}
                    </Text>
                  </View>
                </View>

                <View style={styles.barBg}>
                  <View style={[styles.barFill, { width: `${percent}%`, backgroundColor: progressColor }]} />
                </View>
                
                <Text style={[styles.percentLabel, { color: progressColor }]}>
                  {percent}% مکمل {isComplete ? '🎉' : ''}
                </Text>

                {isComplete ? (
                  <View style={styles.completeBadge}>
                    <Text style={styles.completeText}>✓ مکمل ہو گیا</Text>
                  </View>
                ) : remaining.length > 0 ? (
                  <View style={styles.remainingSection}>
                    <Text style={styles.remainingTitle}>باقی حروف:</Text>
                    <View style={styles.remainingGrid}>
                      {remaining.map((ex) => (
                        <View key={ex.id} style={styles.remainingChip}>
                          <Text style={styles.remainingChipText}>{ex.name}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ) : (
                  <Text style={styles.emptyLessonText}>کوئی مشق موجود نہیں</Text>
                )}
              </View>
            );
          })
        )}
        
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#f5f6fa' 
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  loadingText: { 
    marginTop: 12, 
    fontSize: 16, 
    color: '#555' 
  },
  errorIcon: { 
    fontSize: 48, 
    marginBottom: 12 
  },
  errorText: { 
    fontSize: 16, 
    color: '#c62828', 
    marginBottom: 16, 
    textAlign: 'center' 
  },
  retryBtn: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  retryText: { 
    color: '#fff', 
    fontWeight: '600', 
    fontSize: 15 
  },
  backBtnAlt: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  backBtnAltText: { 
    color: '#666', 
    fontSize: 14 
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 55 : 45,
    paddingBottom: 14,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    flexWrap: 'wrap',
    gap: 8,
  },
  backBtn: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  backBtnText: { 
    color: '#fff', 
    fontWeight: '600', 
    fontSize: 14 
  },
  headerTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#1a73e8' 
  },
  learnerBadge: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  learnerBadgeText: { 
    fontSize: 12, 
    fontWeight: '500', 
    color: '#0d47a1' 
  },

  scroll: { 
    flex: 1 
  },
  scrollContent: { 
    padding: 16, 
    paddingBottom: 40 
  },

  // Summary Card
  summaryCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 18,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
  },
  summaryStatBox: { 
    alignItems: 'center', 
    flex: 1 
  },
  summaryStatValue: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  summaryStatLabel: { 
    fontSize: 12, 
    color: '#888', 
    marginTop: 2 
  },
  summaryCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#f5f5f5',
    borderWidth: 5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryPercent: { 
    fontSize: 22, 
    fontWeight: 'bold' 
  },
  bigBarBg: {
    width: '100%',
    height: 14,
    backgroundColor: '#e0e0e0',
    borderRadius: 7,
    overflow: 'hidden',
    marginBottom: 8,
  },
  bigBarFill: {
    height: '100%',
    borderRadius: 7,
  },
  summarySubtext: { 
    fontSize: 13, 
    color: '#777', 
    marginTop: 4 
  },

  // Lesson Cards
  lessonCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  lessonHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    flexWrap: 'wrap',
    gap: 8,
  },
  lessonTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  lessonIcon: { 
    fontSize: 18 
  },
  lessonTitle: { 
    fontSize: 17, 
    fontWeight: 'bold', 
    color: '#2c3e50' 
  },
  lessonStatsBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  lessonStatsText: { 
    fontSize: 13, 
    fontWeight: '600' 
  },
  barBg: {
    height: 10,
    backgroundColor: '#e0e0e0',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 6,
  },
  barFill: { 
    height: '100%', 
    borderRadius: 5 
  },
  percentLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  completeBadge: {
    backgroundColor: '#e8f5e9',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  completeText: { 
    color: '#2e7d32', 
    fontWeight: '600', 
    fontSize: 15 
  },
  remainingSection: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 12,
    marginTop: 4,
  },
  remainingTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666',
    marginBottom: 10,
    textAlign: 'right',
  },
  remainingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'flex-end',
  },
  remainingChip: {
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  remainingChipText: { 
    fontSize: 16, 
    color: '#333' 
  },
  emptyLessonText: { 
    textAlign: 'center', 
    color: '#bbb', 
    fontSize: 13, 
    paddingVertical: 10 
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyIcon: { 
    fontSize: 48, 
    marginBottom: 12 
  },
  emptyLabel: { 
    fontSize: 18, 
    color: '#999', 
    fontWeight: '500' 
  },
});