import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  TextInput,
  ActivityIndicator,
  Image,
  Modal,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

  const API_BASE_URL = 'http://192.168.100.97:8000/api';
//  const API_BASE_URL = 'http://172.17.80.221:8000/api';
// 192.168.31.247
//const API_BASE_URL = 'http://192.168.31.247:8000/api';
// Helper to get full image URL
const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  if (imagePath.startsWith('http')) return imagePath;
  return `${API_BASE_URL.replace('/api', '')}${imagePath}`;
};

export default function MistakesScreen({ navigation, route }) {
  const { learnerId, userId, userName } = route.params || {};

  const [mistakes, setMistakes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [exerciseMap, setExerciseMap] = useState({});
  const [expandedImage, setExpandedImage] = useState(null);

  const categories = ['all', 'ا-ے', 'آدھی اشکال', 'جڑے حروف', 'الفاظ'];

  const fetchMistakesAndDetails = useCallback(async () => {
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

      // 1. Fetch mistakes (backend sirf resolved=false bhejega)
      const mistakesRes = await fetch(`${API_BASE_URL}/mistakes/?learner_id=${learnerId}`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (!mistakesRes.ok) throw new Error('Failed');
      const mistakesData = await mistakesRes.json();

      if (!mistakesData.length) {
        setMistakes([]);
        setExerciseMap({});
        setLoading(false);
        return;
      }

      // 2. Get unique exercise IDs
      const exerciseIds = [...new Set(mistakesData.map((m) => m.exercise))];

      // 3. Fetch exercise & lesson details
      const exerciseDetails = {};
      for (const exId of exerciseIds) {
        try {
          const exRes = await fetch(`${API_BASE_URL}/exercises/${exId}/`, {
            headers: { Authorization: `Token ${token}` },
          });
          if (exRes.ok) {
            const ex = await exRes.json();
            let lessonLevel = 'نامعلوم';
            try {
              const lessonRes = await fetch(`${API_BASE_URL}/lessons/${ex.lesson}/`, {
                headers: { Authorization: `Token ${token}` },
              });
              if (lessonRes.ok) {
                const lesson = await lessonRes.json();
                lessonLevel = lesson.level || 'نامعلوم';
              }
            } catch (_) {}
            exerciseDetails[exId] = { 
              name: ex.name || '?', 
              lessonLevel,
              lessonId: ex.lesson,           // ✅ lessonId for navigation
              hintImg: ex.hint_img,           // ✅ hint image
              traceImg: ex.trace_img,         // ✅ trace image
              voice: ex.voice,                // ✅ voice
            };
          }
        } catch (_) {}
      }
      setExerciseMap(exerciseDetails);

      // 4. Enrich mistakes with exercise details
      const enriched = mistakesData
        .filter((m) => !m.resolved) // ✅ Sirf unresolved dikhao (safety)
        .map((m) => ({
          id: m.id,
          exerciseId: m.exercise,
          lessonId: m.lesson,
          letter: exerciseDetails[m.exercise]?.name || '?',
          category: exerciseDetails[m.exercise]?.lessonLevel || 'نامعلوم',
          hintImg: exerciseDetails[m.exercise]?.hintImg,
          traceImg: exerciseDetails[m.exercise]?.traceImg,
          voice: exerciseDetails[m.exercise]?.voice,
          screenshot: m.screenshot,
          count: m.count || 0,
          created_at: m.created_at,
        }));
      setMistakes(enriched);
    } catch (err) {
      console.error('Mistakes error:', err.message);
      setError('غلطیاں لوڈ نہیں ہو سکیں');
    } finally {
      setLoading(false);
    }
  }, [learnerId, navigation]);

  // ✅ Refresh on focus - screen par wapas aane par reload
  useFocusEffect(
    useCallback(() => {
      fetchMistakesAndDetails();
    }, [fetchMistakesAndDetails])
  );

  // Filtered mistakes
  const filteredMistakes = mistakes.filter((m) => {
    const matchCat = selectedCategory === 'all' || m.category === selectedCategory;
    const matchSearch = m.letter.includes(searchTerm) || m.category.includes(searchTerm);
    return matchCat && matchSearch;
  });

  // Stats
  const totalAttempts = mistakes.reduce((acc, m) => acc + (m.count || 0), 0);
  const avgAttempts = mistakes.length ? Math.round(totalAttempts / mistakes.length) : 0;
  const categorySet = new Set(mistakes.map((m) => m.category));

  // ✅ Fixed: Navigate to LetterTracing with full params
  const handlePractice = async (item) => {
    if (!item.exerciseId) return;
    
    navigation.navigate('LetterTracing', {
      letter: item.letter,
      exerciseId: item.exerciseId,
      learnerId: learnerId,
      lessonId: item.lessonId,
      hintImg: item.hintImg,
      traceImg: item.traceImg,
      voice: item.voice,
    });
  };

  // Loading
  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ActivityIndicator size="large" color="#4CAF50" />
        <Text style={styles.loadingText}>غلطیاں لوڈ ہو رہی ہیں...</Text>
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
        <TouchableOpacity style={styles.retryBtn} onPress={fetchMistakesAndDetails}>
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
        <Text style={styles.headerTitle}>غلطیاں</Text>
        <View style={styles.learnerBadge}>
          <Text style={styles.learnerIcon}>👤</Text>
          <View>
            <Text style={styles.learnerName}>{userName || 'شاگرد'}</Text>
            <Text style={styles.learnerId}>ID: {learnerId}</Text>
          </View>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{mistakes.length}</Text>
            <Text style={styles.statLabel}>کل غلطیاں</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{categorySet.size}</Text>
            <Text style={styles.statLabel}>اقسام</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{avgAttempts}</Text>
            <Text style={styles.statLabel}>اوسط کوششیں</Text>
          </View>
        </View>

        {/* Category Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersRow}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.catChip, selectedCategory === cat && styles.catChipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.catChipText, selectedCategory === cat && styles.catChipTextActive]}>
                {cat === 'all' ? 'تمام' : cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Search */}
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="تلاش کریں..."
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholderTextColor="#aaa"
            textAlign="right"
          />
          {searchTerm !== '' && (
            <TouchableOpacity onPress={() => setSearchTerm('')}>
              <Text style={styles.clearBtn}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Mistakes List */}
        {filteredMistakes.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyText}>کوئی غلطی نہیں ملی</Text>
          </View>
        ) : (
          filteredMistakes.map((item, index) => (
            <View key={item.id} style={[styles.mistakeCard, index % 2 === 0 && styles.mistakeCardAlt]}>
              <View style={styles.mistakeTop}>
                <TouchableOpacity 
                  style={styles.screenshotBox}
                  onPress={() => item.screenshot && setExpandedImage(getImageUrl(item.screenshot))}
                  disabled={!item.screenshot}
                >
                  {item.screenshot ? (
                    <Image source={{ uri: getImageUrl(item.screenshot) }} style={styles.screenshotImg} />
                  ) : (
                    <View style={styles.screenshotEmpty}><Text>📷</Text></View>
                  )}
                </TouchableOpacity>

                <View style={styles.letterBox}>
                  <Text style={styles.urduLetter}>{item.letter}</Text>
                </View>

                <View style={styles.categoryBox}>
                  <View style={styles.categoryTag}>
                    <Text style={styles.categoryTagText}>{item.category}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.mistakeBottom}>
                <Text style={styles.dateText}>
                  📅 {item.created_at ? new Date(item.created_at).toLocaleDateString('ur-PK') : 'N/A'}
                </Text>
                
                <View style={styles.countBadge}>
                  <Text style={styles.countText}>{item.count} بار</Text>
                </View>

                {/* ✅ Fixed: Pass full item object */}
                <TouchableOpacity style={styles.practiceBtn} onPress={() => handlePractice(item)}>
                  <Text style={styles.practiceBtnText}>مشق کریں</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {/* Category Bar Chart */}
        <View style={styles.chartCard}>
          <Text style={styles.chartTitle}>📊 قسم کے مطابق غلطیاں</Text>
          {categories.filter((c) => c !== 'all').map((cat) => {
            const count = mistakes.filter((m) => m.category === cat).length;
            const maxVal = Math.max(...categories.filter((c) => c !== 'all').map((c) => 
              mistakes.filter((m) => m.category === c).length
            ), 1);
            const pct = (count / maxVal) * 100;
            
            return (
              <View key={cat} style={styles.chartRow}>
                <Text style={styles.chartLabel}>{cat}</Text>
                <View style={styles.chartBarBg}>
                  <View style={[styles.chartBarFill, { width: `${pct}%` }]} />
                </View>
                <Text style={styles.chartCount}>{count}</Text>
              </View>
            );
          })}
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Image Modal */}
      <Modal visible={!!expandedImage} transparent animationType="fade" onRequestClose={() => setExpandedImage(null)}>
        <View style={styles.modalBg}>
          <TouchableOpacity style={styles.modalCloseArea} activeOpacity={1} onPress={() => setExpandedImage(null)} />
          <View style={styles.modalContent}>
            {expandedImage && (
              <Image source={{ uri: expandedImage }} style={styles.modalImage} resizeMode="contain" />
            )}
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setExpandedImage(null)}>
              <Text style={styles.modalCloseText}>✕ بند کریں</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', padding: 20 },
  loadingText: { marginTop: 12, fontSize: 16, color: '#555' },
  errorIcon: { fontSize: 48, marginBottom: 12 },
  errorText: { fontSize: 16, color: '#c62828', marginBottom: 16, textAlign: 'center' },
  retryBtn: { backgroundColor: '#4CAF50', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10, marginBottom: 10 },
  retryText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  backBtnAlt: { paddingHorizontal: 24, paddingVertical: 10, borderRadius: 10, borderWidth: 1, borderColor: '#ccc' },
  backBtnAltText: { color: '#666', fontSize: 14 },

  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: '#fff', paddingHorizontal: 16,
    paddingTop: Platform.OS === 'ios' ? 55 : 45, paddingBottom: 14,
    elevation: 4,
  },
  backBtn: { backgroundColor: '#4CAF50', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  backBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  learnerBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#e3f2fd', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10,
  },
  learnerIcon: { fontSize: 20 },
  learnerName: { fontSize: 13, fontWeight: 'bold', color: '#1976d2' },
  learnerId: { fontSize: 11, color: '#666' },

  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 40 },

  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  statCard: { flex: 1, backgroundColor: '#fff', borderRadius: 14, padding: 14, alignItems: 'center', elevation: 3 },
  statValue: { fontSize: 28, fontWeight: 'bold', color: '#4CAF50' },
  statLabel: { fontSize: 12, color: '#666', marginTop: 4 },

  filtersRow: { marginBottom: 12 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', marginRight: 8, borderWidth: 1, borderColor: '#ddd' },
  catChipActive: { backgroundColor: '#2196F3', borderColor: '#2196F3' },
  catChipText: { fontSize: 13, color: '#555' },
  catChipTextActive: { color: '#fff', fontWeight: '700' },

  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 12, marginBottom: 16, elevation: 2 },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: '#2c3e50' },
  clearBtn: { fontSize: 18, color: '#999', padding: 4 },

  emptyBox: { alignItems: 'center', paddingVertical: 50 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#999' },

  mistakeCard: { backgroundColor: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, elevation: 3 },
  mistakeCardAlt: { backgroundColor: '#fafafa' },
  
  mistakeTop: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  screenshotBox: { width: 50, height: 50, borderRadius: 8, overflow: 'hidden' },
  screenshotImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  screenshotEmpty: { width: '100%', height: '100%', backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' },
  
  letterBox: { flex: 1, alignItems: 'center' },
  urduLetter: { fontSize: 28, fontWeight: 'bold', color: '#2c3e50' },
  
  categoryBox: { alignItems: 'center' },
  categoryTag: { backgroundColor: '#e3f2fd', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  categoryTagText: { fontSize: 11, color: '#1976d2', fontWeight: '600' },

  mistakeBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dateText: { fontSize: 11, color: '#888' },
  countBadge: { backgroundColor: '#FFF3E0', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  countText: { fontSize: 11, color: '#E65100', fontWeight: '600' },
  practiceBtn: { backgroundColor: '#4CAF50', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 8 },
  practiceBtnText: { color: '#fff', fontSize: 12, fontWeight: '600' },

  chartCard: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginTop: 10, elevation: 3 },
  chartTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 14, textAlign: 'right' },
  chartRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  chartLabel: { fontSize: 12, color: '#555', width: 80, textAlign: 'right' },
  chartBarBg: { flex: 1, height: 10, backgroundColor: '#ecf0f1', borderRadius: 5, overflow: 'hidden' },
  chartBarFill: { height: '100%', backgroundColor: '#4CAF50', borderRadius: 5 },
  chartCount: { fontSize: 12, fontWeight: 'bold', color: '#4CAF50', width: 24 },

  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)' },
  modalCloseArea: { flex: 1 },
  modalContent: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalImage: { width: '100%', height: '70%', borderRadius: 12 },
  modalCloseBtn: { marginTop: 20, backgroundColor: '#4CAF50', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 10 },
  modalCloseText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});