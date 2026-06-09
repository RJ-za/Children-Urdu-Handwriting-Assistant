// screens/ModeSelectionScreen.js
import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  ImageBackground, ActivityIndicator, Dimensions, Platform, StatusBar, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');
//const API_BASE_URL = 'http://192.168.31.247:8000/api'
const API_BASE_URL = 'http://192.168.100.97:8000/api';
// const API_BASE_URL = 'http://172.17.80.221:8000/api';
export default function ModeSelectionScreen({ navigation, route }) {
  const { category, learnerId, learnerName, userId, userName } = route.params || {};
  
  const [loading, setLoading] = useState(true);
  const [tracingLessonId, setTracingLessonId] = useState(null);

  // ✅✅✅ JOINING LETTERS DON'T NEED BACKEND LESSON ✅✅✅
  const isJoinLetters = category === 'جڑے حروف';

  useEffect(() => {
    // Skip lesson fetch for joining letters - they use client-side validation
    if (isJoinLetters) {
      setTracingLessonId('client_side'); // Fake ID to enable button
      setLoading(false);
      return;
    }
    fetchTracingLesson();
  }, [category]);

  const fetchTracingLesson = async () => {
    setLoading(true);
    try {
      const token = await AsyncStorage.getItem('token');
      const response = await fetch(`${API_BASE_URL}/lessons/`, {
        headers: { 'Authorization': `Token ${token}`, 'Accept': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed');
      
      const lessons = await response.json();
      const tracing = lessons.find(
        l => l.level === category && l.mode === 'tracing'
      );
      console.log('Category:', category, '| Tracing lesson found:', tracing?.id || 'NOT FOUND');
      setTracingLessonId(tracing?.id || null);
    } catch (error) {
      console.error('Failed to fetch lessons:', error);
      if (!isJoinLetters) {
        Alert.alert('خرابی', 'اسباق لوڈ نہیں ہو سکے');
      }
    } finally {
      setLoading(false);
    }
  };

  // ✅ Handle Tracing
  const handleTracing = () => {
    // ✅✅✅ JOINING LETTERS - No backend check needed ✅✅✅
    if (isJoinLetters) {
      navigation.navigate('JoinLetterGrid', {
        lessonId: 'join_letters',
        learnerId,
        learnerName,
        userId,
        userName,
        category,
      });
      return;
    }

    // For other categories, check if lesson exists
    if (!tracingLessonId) {
      Alert.alert('دستیاب نہیں', 'اس زمرے کے لیے ٹریسنگ موڈ دستیاب نہیں ہے');
      return;
    }

    const params = { 
      lessonId: tracingLessonId, 
      learnerId, 
      learnerName, 
      userId, 
      userName, 
      category 
    };

    // Route based on category
    if (category === 'آدھی اشکال') {
      navigation.navigate('HalfLetterGrid', params);
    } 
    else if (category === 'الفاظ') {
      navigation.navigate('WordsGrid', params);
    } 
    else {
      navigation.navigate('LetterGrid', params);
    }
  };

  const handleFreehand = () => {
    navigation.navigate('FreeWriting', { 
      category, 
      learnerId, 
      learnerName: learnerName || userName, 
      userName: userName || learnerName, 
      userId 
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <ActivityIndicator size="large" color="#C8F547" />
        <Text style={styles.loadingText}>لوڈ ہو رہا ہے...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>← واپس</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{category}</Text>
          <View style={{ width: 80 }} />
        </View>

        <View style={styles.modeContainer}>
          <Text style={styles.modeTitle}>لکھائی کا طریقہ منتخب کریں</Text>

          {/* Tracing Mode Button */}
          <TouchableOpacity
            style={[
              styles.modeBtn, 
              styles.tracingBtn, 
              (!isJoinLetters && !tracingLessonId) && styles.modeBtnDisabled
            ]}
            onPress={handleTracing} 
            disabled={!isJoinLetters && !tracingLessonId} 
            activeOpacity={0.7}
          >
            <View style={styles.modeIconContainer}>
              <Text style={styles.modeIcon}>✍️</Text>
            </View>
            <View style={styles.modeTextContainer}>
              <Text style={styles.modeBtnTitle}>حروف پر قلم پھیرنا</Text>
              <Text style={styles.modeBtnSub}>ٹریسنگ کے ذریعے سیکھیں</Text>
              
              <View style={styles.destinationBadge}>
                <Text style={styles.destinationText}>
                  {category === 'آدھی اشکال' ? 'HalfLetterGrid' : 
                   category === 'جڑے حروف' ? 'JoinLetterGrid' : 
                   category === 'الفاظ' ? 'WordsGrid' : 'LetterGrid'}
                </Text>
              </View>
            </View>
            {!isJoinLetters && !tracingLessonId && (
              <View style={styles.unavailableBadge}>
                <Text style={styles.unavailableText}>دستیاب نہیں</Text>
              </View>
            )}
            {isJoinLetters && (
              <View style={styles.alwaysAvailableBadge}>
                <Text style={styles.alwaysAvailableText}>دستیاب</Text>
              </View>
            )}
          </TouchableOpacity>

          {/* Freehand Mode Button */}
          <TouchableOpacity 
            style={[styles.modeBtn, styles.freehandBtn]} 
            onPress={handleFreehand} 
            activeOpacity={0.7}
          >
            <View style={styles.modeIconContainer}>
              <Text style={styles.modeIcon}>🎨</Text>
            </View>
            <View style={styles.modeTextContainer}>
              <Text style={styles.modeBtnTitle}>آزادانہ تحریر</Text>
              <Text style={styles.modeBtnSub}>خود لکھ کر سیکھیں</Text>
            </View>
            <View style={styles.alwaysAvailableBadge}>
              <Text style={styles.alwaysAvailableText}>ہمیشہ دستیاب</Text>
            </View>
          </TouchableOpacity>

          {/* Category Info */}
          <View style={styles.categoryInfo}>
            <Text style={styles.categoryInfoText}>زمرہ: {category}</Text>
          </View>
        </View>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  loadingText: { marginTop: 12, fontSize: 16, color: '#2c3e50' },
  bgImage: { flex: 1, width: '100%', height: '100%' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingTop: Platform.OS === 'ios' ? 55 : 45, paddingBottom: 15,
    backgroundColor: 'rgba(255,255,255,0.9)', borderBottomLeftRadius: 20, borderBottomRightRadius: 20, elevation: 5,
  },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center', flex: 1 },
  backBtn: { paddingHorizontal: 15, paddingVertical: 8, backgroundColor: '#4CAF50', borderRadius: 10, elevation: 3 },
  backBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  modeContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 25, gap: 20 },
  modeTitle: { 
    fontSize: 22, fontWeight: 'bold', color: '#fff', textAlign: 'center', marginBottom: 10, 
    textShadowColor: 'rgba(0,0,0,0.3)', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 4 
  },
  modeBtn: { 
    width: '100%', maxWidth: 350, padding: 25, borderRadius: 20, 
    flexDirection: 'row', alignItems: 'center', gap: 18, elevation: 8 
  },
  tracingBtn: { backgroundColor: 'rgba(255,255,255,0.97)', borderWidth: 3, borderColor: '#4CAF50' },
  freehandBtn: { backgroundColor: 'rgba(255,255,255,0.97)', borderWidth: 3, borderColor: '#2196F3' },
  modeBtnDisabled: { opacity: 0.5, borderColor: '#ccc' },
  modeIconContainer: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#C8F547', justifyContent: 'center', alignItems: 'center' },
  modeIcon: { fontSize: 30 },
  modeTextContainer: { flex: 1 },
  modeBtnTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50' },
  modeBtnSub: { fontSize: 13, color: '#666', marginTop: 4 },
  destinationBadge: { 
    backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 2, 
    borderRadius: 6, marginTop: 6, alignSelf: 'flex-start' 
  },
  destinationText: { fontSize: 10, color: '#2E7D32', fontWeight: '600' },
  unavailableBadge: { 
    position: 'absolute', top: 5, right: 5, backgroundColor: '#ff5252', 
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8 
  },
  unavailableText: { fontSize: 10, color: '#fff', fontWeight: '600' },
  alwaysAvailableBadge: { 
    position: 'absolute', top: 5, right: 5, backgroundColor: '#4CAF50', 
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8 
  },
  alwaysAvailableText: { fontSize: 10, color: '#fff', fontWeight: '600' },
  categoryInfo: { 
    backgroundColor: 'rgba(255,255,255,0.9)', padding: 15, borderRadius: 12, 
    width: '100%', maxWidth: 350, alignItems: 'center', elevation: 4 
  },
  categoryInfoText: { fontSize: 14, color: '#2c3e50', fontWeight: '500' },
});