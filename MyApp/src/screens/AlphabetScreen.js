/**
 * AlphabetScreen.js
 * Merged component: Urdu alphabet grid (colorful cards) + lesson-based letter grid (with progress tracking, unlock system, images)
 * Includes vibrant card design for alphabet browsing and a separate section for lesson exercises
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Dimensions,
  ImageBackground,
  Image,
  FlatList,
  ActivityIndicator,
} from 'react-native';

const { width } = Dimensions.get('window');
const COLS = 4; // 4 columns for alphabet grid
const CARD = (width - 50 - (COLS - 1) * 12) / COLS;

// API configuration
// const API_BASE = 'http://192.168.100.97:8000/api';
const API_BASE = 'http://192.168.31.247:8000/api';
const MEDIA_BASE = 'http://192.168.31.247:8000';

// Full Urdu alphabet with colour-coded groups
const urduAlphabet = [
  // Simple letters
  { id: 1,  letter: 'ا', name: 'الف',      group: 0, color: '#FF6B6B' },
  { id: 2,  letter: 'ب', name: 'بے',        group: 1, color: '#4ECDC4' },
  { id: 3,  letter: 'پ', name: 'پے',        group: 1, color: '#4ECDC4' },
  { id: 4,  letter: 'ت', name: 'تے',        group: 1, color: '#4ECDC4' },
  { id: 5,  letter: 'ٹ', name: 'ٹے',        group: 1, color: '#4ECDC4' },
  { id: 6,  letter: 'ث', name: 'ثے',        group: 1, color: '#4ECDC4' },
  { id: 7,  letter: 'ج', name: 'جیم',       group: 2, color: '#FFD166' },
  { id: 8,  letter: 'چ', name: 'چے',        group: 2, color: '#FFD166' },
  { id: 9,  letter: 'ح', name: 'حے',        group: 2, color: '#FFD166' },
  { id: 10, letter: 'خ', name: 'خے',        group: 2, color: '#FFD166' },
  { id: 11, letter: 'د', name: 'دال',       group: 3, color: '#06D6A0' },
  { id: 12, letter: 'ڈ', name: 'ڈال',       group: 3, color: '#06D6A0' },
  { id: 13, letter: 'ذ', name: 'ذال',       group: 3, color: '#06D6A0' },
  { id: 14, letter: 'ر', name: 'رے',        group: 4, color: '#118AB2' },
  { id: 15, letter: 'ڑ', name: 'ڑے',        group: 4, color: '#118AB2' },
  { id: 16, letter: 'ز', name: 'زے',        group: 4, color: '#118AB2' },
  { id: 17, letter: 'ژ', name: 'ژے',        group: 4, color: '#118AB2' },
  { id: 18, letter: 'س', name: 'سین',       group: 5, color: '#EF476F' },
  { id: 19, letter: 'ش', name: 'شین',       group: 5, color: '#EF476F' },
  { id: 20, letter: 'ص', name: 'صاد',       group: 5, color: '#EF476F' },
  { id: 21, letter: 'ض', name: 'ضاد',       group: 5, color: '#EF476F' },
  { id: 22, letter: 'ط', name: 'طوئے',      group: 6, color: '#7B68EE' },
  { id: 23, letter: 'ظ', name: 'ظوئے',      group: 6, color: '#7B68EE' },
  { id: 24, letter: 'ع', name: 'عین',       group: 6, color: '#7B68EE' },
  { id: 25, letter: 'غ', name: 'غین',       group: 6, color: '#7B68EE' },
  { id: 26, letter: 'ف', name: 'فے',        group: 7, color: '#FF8C00' },
  { id: 27, letter: 'ق', name: 'قاف',       group: 7, color: '#FF8C00' },
  { id: 28, letter: 'ک', name: 'کاف',       group: 7, color: '#FF8C00' },
  { id: 29, letter: 'گ', name: 'گاف',       group: 7, color: '#FF8C00' },
  { id: 30, letter: 'ل', name: 'لام',       group: 8, color: '#20B2AA' },
  { id: 31, letter: 'م', name: 'میم',       group: 8, color: '#20B2AA' },
  { id: 32, letter: 'ن', name: 'نون',       group: 8, color: '#20B2AA' },
  { id: 33, letter: 'ں', name: 'نون غنہ',   group: 8, color: '#20B2AA' },
  { id: 34, letter: 'و', name: 'واو',       group: 9, color: '#9370DB' },
  { id: 35, letter: 'ہ', name: 'گول ہے',    group: 9, color: '#9370DB' },
  { id: 36, letter: 'ھ', name: 'دو چشمی ہے', group: 9, color: '#9370DB' },
  { id: 37, letter: 'ء', name: 'ہمزہ',      group: 9, color: '#9370DB' },
  { id: 38, letter: 'ی', name: 'چھوٹی یے',  group: 10, color: '#3CB371' },
  { id: 39, letter: 'ے', name: 'بڑی یے',    group: 10, color: '#3CB371' },
];

// Color groups for filter chips
const GROUP_COLORS = [
  '#FF6B6B', '#4ECDC4', '#FFD166', '#06D6A0', '#118AB2',
  '#EF476F', '#7B68EE', '#FF8C00', '#20B2AA', '#9370DB', '#3CB371'
];

// Helper for auth token
const getToken = () => {
  try {
    return global.__authToken || '';
  } catch {
    return '';
  }
};

// ─── Main Component ──────────────────────────────────────────────────────────

export default function AlphabetScreen({ navigation, route }) {
  const { userName, lessonId, learnerId, learnerName } = route?.params || {};
  
  // State for alphabet view
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [showLessonGrid, setShowLessonGrid] = useState(!!lessonId);
  
  // State for lesson grid
  const [exercises, setExercises] = useState([]);
  const [progressMap, setProgressMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch exercises when lessonId is provided
  useEffect(() => {
    if (!lessonId) return;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`${API_BASE}/exercises/?lesson_id=${lessonId}`, {
          headers: { Authorization: `Token ${getToken()}` },
        });
        if (!res.ok) throw new Error('مشقیں لوڈ نہیں ہو سکیں');
        const data = await res.json();
        setExercises(data);
        await fetchProgress();
      } catch (e) {
        setError(e.message);
        setLoading(false);
      }
    })();
  }, [lessonId]);

  // Fetch progress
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

  // Unlock logic for lesson grid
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

  // Handle lesson tile press
  const handleLessonTilePress = useCallback(
    (exercise, index) => {
      if (!isUnlocked(index)) return;
      navigation.navigate('LetterTracing', {
        letter: exercise.name?.[0] || 'ا',
        letterName: exercise.name,
        userName: userName || learnerName || 'مہمان',
        lessonId,
        learnerId,
        exerciseId: exercise.id,
        onComplete: handleLetterComplete,
      });
    },
    [isUnlocked, navigation, userName, learnerName, lessonId, learnerId, handleLetterComplete],
  );

  // Handle alphabet card press
  const handleAlphabetPress = (item) => {
    navigation.navigate('LetterTracing', {
      letter: item.letter,
      letterName: item.name,
      userName: userName || learnerName || 'مہمان',
      lessonId,
      learnerId,
    });
  };

  // Render alphabet grid card
  const renderAlphabetCard = (item) => (
    <TouchableOpacity
      key={item.id}
      style={[styles.card, { backgroundColor: item.color }]}
      onPress={() => handleAlphabetPress(item)}
      activeOpacity={0.8}
    >
      <Text style={styles.cardLetter}>{item.letter}</Text>
      <Text style={styles.cardName}>{item.name}</Text>
    </TouchableOpacity>
  );

  // Render lesson grid tile
  const renderLessonTile = ({ item, index }) => {
    const unlocked = isUnlocked(index);
    const prog = progressMap[item.id];
    const completed = prog?.completed ?? false;
    const attempts = prog?.attempts_count ?? 0;
    const imageUrl = `${MEDIA_BASE}/URDU/${item.name}.jpg`;

    return (
      <TouchableOpacity
        onPress={() => handleLessonTilePress(item, index)}
        activeOpacity={unlocked ? 0.7 : 1}
        style={[styles.lessonTile, !unlocked && styles.lessonTileLocked]}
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

  // Toggle between views
  const toggleView = () => {
    setShowLessonGrid(!showLessonGrid);
  };

  // Get display list for alphabet view
  const displayList = selectedGroup !== null
    ? urduAlphabet.filter(a => a.group === selectedGroup)
    : urduAlphabet;

  // Render alphabet grid rows
  const renderAlphabetGrid = () => {
    const rows = [];
    for (let i = 0; i < displayList.length; i += COLS) {
      const rowItems = displayList.slice(i, i + COLS);
      rows.push(
        <View key={i} style={styles.row}>
          {rowItems.map(item => renderAlphabetCard(item))}
          {rowItems.length < COLS && (
            <View style={{ flex: COLS - rowItems.length, width: CARD }} />
          )}
        </View>
      );
    }
    return rows;
  };

  // Filter chips for alphabet groups
  const renderFilterChips = () => (
    <ScrollView 
      horizontal 
      showsHorizontalScrollIndicator={false}
      style={styles.filterScroll}
      contentContainerStyle={styles.filterContent}
    >
      <TouchableOpacity
        style={[styles.chip, selectedGroup === null && styles.chipActive]}
        onPress={() => setSelectedGroup(null)}
      >
        <Text style={[styles.chipText, selectedGroup === null && styles.chipTextActive]}>
          سب
        </Text>
      </TouchableOpacity>
      {GROUP_COLORS.map((color, idx) => (
        <TouchableOpacity
          key={idx}
          style={[styles.chip, selectedGroup === idx && styles.chipActive]}
          onPress={() => setSelectedGroup(selectedGroup === idx ? null : idx)}
        >
          <View style={[styles.chipColorDot, { backgroundColor: color }]} />
          <Text style={[styles.chipText, selectedGroup === idx && styles.chipTextActive]}>
            گروپ {idx + 1}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  // Lesson grid header with progress
  const lessonCompletedCount = exercises.filter(ex => progressMap[ex.id]?.completed).length;
  const lessonProgressPercent = exercises.length > 0 ? (lessonCompletedCount / exercises.length) * 100 : 0;

  // Loading state for lesson grid
  if (showLessonGrid && loading && exercises.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ImageBackground source={require('../assets/image/image.png')} style={styles.backgroundImage} resizeMode="cover">
          <View style={styles.centerLoading}>
            <ActivityIndicator size="large" color="#C8F547" />
            <Text style={styles.loadingText}>لوڈ ہو رہا ہے…</Text>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <ImageBackground
        source={require('../assets/image/image.png')}
        style={styles.backgroundImage}
        resizeMode="cover"
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Text style={styles.backText}>← واپس</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>
              {showLessonGrid ? 'سبق کے حروف' : 'اُردو حروف تہجی'}
            </Text>
            <Text style={styles.headerSubtitle}>
              {userName || learnerName || 'مہمان صارف'}
            </Text>
          </View>
          {lessonId && (
            <TouchableOpacity style={styles.toggleButton} onPress={toggleView}>
              <Text style={styles.toggleText}>
                {showLessonGrid ? '📖 حروف تہجی' : '📚 سبق حروف'}
              </Text>
            </TouchableOpacity>
          )}
          {!lessonId && (
            <TouchableOpacity style={styles.homeButton} onPress={() => navigation.navigate('Selection')}>
              <Text style={styles.homeText}>🏠</Text>
            </TouchableOpacity>
          )}
        </View>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
        >
          {showLessonGrid && lessonId ? (
            /* Lesson Grid View */
            <View style={styles.lessonContainer}>
              {error ? (
                <View style={styles.centerError}>
                  <Text style={styles.errorText}>⚠️ {error}</Text>
                  <TouchableOpacity style={styles.retryBtn} onPress={fetchProgress}>
                    <Text style={styles.retryText}>دوبارہ کوشش کریں</Text>
                  </TouchableOpacity>
                </View>
              ) : exercises.length === 0 ? (
                <View style={styles.centerError}>
                  <Text style={styles.emptyText}>اس سبق کے لیے کوئی مشق نہیں</Text>
                </View>
              ) : (
                <>
                  {/* Progress Bar */}
                  <View style={styles.lessonProgressBarWrap}>
                    <View style={styles.lessonProgressBarBg}>
                      <View style={[styles.lessonProgressBarFill, { width: `${lessonProgressPercent}%` }]} />
                    </View>
                    <Text style={styles.lessonProgressText}>
                      {lessonCompletedCount}/{exercises.length} مکمل
                    </Text>
                  </View>

                  {/* Lesson Grid */}
                  <FlatList
                    data={exercises}
                    renderItem={renderLessonTile}
                    keyExtractor={ex => String(ex.id)}
                    numColumns={5}
                    scrollEnabled={false}
                    contentContainerStyle={styles.lessonGrid}
                  />

                  {/* Legend */}
                  <View style={styles.legend}>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: '#22c55e' }]} />
                      <Text style={styles.legendLabel}>مکمل</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} />
                      <Text style={styles.legendLabel}>جاری</Text>
                    </View>
                    <View style={styles.legendItem}>
                      <View style={[styles.legendDot, { backgroundColor: '#94a3b8' }]} />
                      <Text style={styles.legendLabel}>مقفل</Text>
                    </View>
                  </View>
                </>
              )}
            </View>
          ) : (
            /* Alphabet Grid View */
            <>
              
             
              {/* Total Count */}
              <View style={styles.countContainer}>
                <Text style={styles.countText}>کل {displayList.length} حروف</Text>
              </View>

              {/* Alphabet Grid */}
              <View style={styles.gridContainer}>
                {renderAlphabetGrid()}
              </View>
            </>
          )}

          {/* Bottom Navigation (only for alphabet view) */}
          {(!showLessonGrid || !lessonId) && (
            <View style={styles.bottomNav}>
              <TouchableOpacity style={styles.navButton} onPress={() => navigation.goBack()}>
                <Text style={styles.navIcon}>←</Text>
                <Text style={styles.navText}>واپس</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.navButton} onPress={() => navigation.navigate('Selection')}>
                <Text style={styles.navIcon}>🏠</Text>
                <Text style={styles.navText}>ہوم</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.navButton} onPress={() => setSelectedGroup(null)}>
                <Text style={styles.navIcon}>📋</Text>
                <Text style={styles.navText}>سب</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.bottomSpace} />
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  backgroundImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop:45,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    color: '#2c3e50',
    fontSize: 16,
    fontWeight: '600',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 2,
  },
  homeButton: {
    padding: 8,
  },
  homeText: {
    fontSize: 20,
  },
  toggleButton: {
    backgroundColor: '#C8F547',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  toggleText: {
    color: '#2c3e50',
    fontWeight: '600',
    fontSize: 12,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 15,
    paddingVertical: 20,
  },
  instructionsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  instructionsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 5,
  },
  instructionsText: {
    fontSize: 13,
    color: '#34495e',
    textAlign: 'center',
  },
  filterScroll: {
    marginBottom: 10,
  },
  filterContent: {
    paddingVertical: 5,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    marginRight: 10,
    backgroundColor: '#fff',
  },
  chipActive: {
    backgroundColor: '#C8F547',
    borderColor: '#C8F547',
  },
  chipColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  chipText: {
    color: '#2c3e50',
    fontWeight: '600',
    fontSize: 13,
  },
  chipTextActive: {
    fontWeight: '800',
  },
  countContainer: {
    alignItems: 'flex-end',
    marginBottom: 10,
  },
  countText: {
    color: '#7f8c8d',
    fontSize: 12,
  },
  gridContainer: {
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  card: {
    width: CARD,
    height: CARD,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  cardLetter: {
    fontSize: 34,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  cardName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
    marginTop: 4,
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(200, 245, 71, 0.3)',
  },
  navButton: {
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  navIcon: {
    fontSize: 22,
    marginBottom: 4,
  },
  navText: {
    fontSize: 12,
    color: '#2c3e50',
    fontWeight: '500',
  },
  bottomSpace: {
    height: 30,
  },
  // Lesson grid styles
  lessonContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 20,
    padding: 12,
  },
  lessonProgressBarWrap: {
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  lessonProgressBarBg: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  lessonProgressBarFill: {
    height: 8,
    backgroundColor: '#C8F547',
    borderRadius: 4,
  },
  lessonProgressText: {
    textAlign: 'center',
    marginTop: 6,
    fontSize: 12,
    color: '#2c3e50',
    fontWeight: '600',
  },
  lessonGrid: {
    paddingVertical: 8,
  },
  lessonTile: {
    width: (width - 54) / 5,
    height: (width - 54) / 5 + 20,
    margin: 4,
    backgroundColor: '#fff',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  lessonTileLocked: {
    backgroundColor: '#f1f5f9',
    opacity: 0.7,
  },
  tileImage: {
    width: (width - 54) / 5 - 12,
    height: (width - 54) / 5 - 12,
  },
  tileName: {
    fontSize: 9,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 4,
    textAlign: 'center',
  },
  tileNameLocked: {
    color: '#94a3b8',
  },
  lockOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  lockIcon: {
    fontSize: 18,
  },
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
  completedIcon: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '900',
  },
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
  attemptsText: {
    color: '#fff',
    fontSize: 8,
    fontWeight: '700',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    marginTop: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    color: '#475569',
    fontSize: 11,
  },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerError: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 14,
    color: '#C8F547',
    fontSize: 15,
    fontWeight: '600',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    textAlign: 'center',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 14,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 16,
    backgroundColor: '#C8F547',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
  },
  retryText: {
    color: '#1e293b',
    fontWeight: '700',
  },
});