import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  StatusBar, Dimensions, ImageBackground, Alert,
  ScrollView, ActivityIndicator, Platform, Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  Canvas, Path as SkiaPath, Skia,
} from '@shopify/react-native-skia';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from 'react-native-sound';

Sound.setCategory('Playback');

const { width } = Dimensions.get('window');
const CANVAS_SIZE = Math.min(width * 0.9, 400);
const API_BASE = 'http://192.168.100.97:8000';
const PREDICTION_THRESHOLD = 70; // ✅ Fixed: 70% threshold

// ✅ AUDIO FILES
const SUCCESS_AUDIOS = [
  'bohat_khoob_aap_ne_kamaal_kar_diya.mp3',
  'shabash_aap_ne_bohat_acha_likha_hai.mp3',
  'mashallah_aap_bohat_acha_kar_rahe_hain.mp3',
  'yeh_bilkul_durust_hai_shabash.mp3',
  'zabardast_aap_ne_sahi_likha.mp3',
  'aap_bohat_taizi_se_seekh_rahe_hain.mp3',
];

const FAILURE_AUDIOS = [
  'aap_behtar_kar_sakte_hain_phir_se_likhein.mp3',
  'is_harf_ko_dobara_likhein.mp3',
  'thodi_aur_mehnat_karein_aap_kar_lein_ge.mp3',
  'koi_baat_nahi_dobara_koshish_karein.mp3',
  'galti_hui_hai_aik_baar_aur_koshish_karein.mp3',
  'himmat_na_haarein_aap_kar_sakte_hain.mp3',
];

const soundCache = {};

const preloadAudio = () => {
  [...SUCCESS_AUDIOS, ...FAILURE_AUDIOS].forEach((filename) => {
    if (soundCache[filename]) return;
    const sound = new Sound(filename, Sound.MAIN_BUNDLE, (error) => {
      if (error) return;
      soundCache[filename] = sound;
    });
  });
};

let lastPlayedIndex = -1;
const playRandomAudio = (audioArray) => {
  if (!audioArray || audioArray.length === 0) return;
  let randomIndex;
  do {
    randomIndex = Math.floor(Math.random() * audioArray.length);
  } while (randomIndex === lastPlayedIndex && audioArray.length > 1);
  lastPlayedIndex = randomIndex;
  const filename = audioArray[randomIndex];
  const sound = soundCache[filename];
  if (!sound) return;
  sound.stop(() => {
    sound.setCurrentTime(0);
    sound.play((success) => {
      if (!success) { sound.reset(); sound.play(); }
    });
  });
};

export default function FreeWritingScreen({ navigation, route }) {
  const { userName, category, learnerId, learnerName } = route.params || {
    userName: 'مہمان', category: 'ا-ے',
  };

  const [paths, setPaths] = useState([]);
  const [currentPath, setCurrentPath] = useState(null);
  const [strokeCount, setStrokeCount] = useState(0);
  const [selectedColor, setSelectedColor] = useState('#000000');
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // ✅ Big Emoji Alert State
  const [showEmoji, setShowEmoji] = useState(false);
  const [emojiType, setEmojiType] = useState(''); // 'success' or 'failure'

  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const currentSegRef = useRef([]);
  const emojiTimerRef = useRef(null); // ✅ Timer ref for cleanup

  const colors = ['#000000', '#FF6B6B', '#4ECDC4', '#FFD166', '#06D6A0', '#118AB2', '#EF476F', '#7B68EE'];

  // ✅ Preload audio on mount
  useEffect(() => {
    preloadAudio();
    return () => {
      Object.values(soundCache).forEach(sound => {
        try { sound.release(); } catch (e) {}
      });
    };
  }, []);

  // ── Gesture handlers ─────────────────────────────────────
  const onStart = useCallback((x, y) => {
    drawingRef.current = true;
    currentSegRef.current = [{ x, y }];
    setCurrentPath(null);
  }, []);

  const onUpdate = useCallback((x, y) => {
    if (!drawingRef.current) return;
    currentSegRef.current.push({ x, y });
    const pts = currentSegRef.current;
    if (pts.length < 2) return;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) d += ` L ${pts[i].x} ${pts[i].y}`;
    const skPath = Skia.Path.MakeFromSVGString(d);
    if (skPath) setCurrentPath(skPath);
  }, []);

  const onEnd = useCallback(() => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const pts = currentSegRef.current;
    if (pts.length >= 2) {
      let d = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 1; i < pts.length; i++) d += ` L ${pts[i].x} ${pts[i].y}`;
      const skPath = Skia.Path.MakeFromSVGString(d);
      if (skPath) {
        setPaths(prev => [...prev, { path: skPath, color: selectedColor }]);
        setStrokeCount(prev => prev + 1);
      }
    }
    setCurrentPath(null);
    currentSegRef.current = [];
  }, [selectedColor]);

  const clearCanvas = () => {
    setPaths([]); setCurrentPath(null);
    setStrokeCount(0); setPrediction(null);
    setError(''); currentSegRef.current = [];
  };

  // ✅ Show big emoji alert
  const showEmojiAlert = useCallback((type) => {
    // Clear previous timer
    if (emojiTimerRef.current) {
      clearTimeout(emojiTimerRef.current);
    }
    
    setEmojiType(type);
    setShowEmoji(true);
    
    // Auto-hide after 3 seconds
    emojiTimerRef.current = setTimeout(() => {
      setShowEmoji(false);
    }, 3000);
  }, []);

  // ✅ Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (emojiTimerRef.current) {
        clearTimeout(emojiTimerRef.current);
      }
    };
  }, []);

  const getModelAPI = useCallback(() => {
    if (category === 'آدھی اشکال') return `${API_BASE}/api/predict/half/`;
    if (category === 'جڑے حروف') return `${API_BASE}/api/predict/joined/`;
    if (category === 'الفاظ') return `${API_BASE}/api/predict/words/`;
    return `${API_BASE}/api/predict/`;
  }, [category]);

  // ✅✅✅ FIXED: captureAndSend with proper confidence parsing ✅✅✅
  const captureAndSend = async () => {
    if (paths.length === 0) {
      Alert.alert('نوٹ', 'پہلے کچھ لکھیں');
      return;
    }
    setLoading(true); setError(''); setPrediction(null);

    try {
      // Step A: Wait for canvas to render
      await new Promise(res => setTimeout(res, 200));

      // Step B: Capture snapshot
      const image = canvasRef.current?.makeImageSnapshot();
      if (!image) {
        setError('Canvas capture nahi hua');
        setLoading(false);
        return;
      }

      // Step C: Get base64
      const base64 = image.encodeToBase64();
      console.log('📸 Snapshot size:', base64?.length || 0);

      if (!base64 || base64.length < 50) {
        setError('Canvas khali hai - kuch likhein');
        setLoading(false);
        return;
      }

      // Step D: FormData
      const formData = new FormData();
      formData.append('image', {
        uri: `data:image/png;base64,${base64}`,
        name: `drawing_${Date.now()}.png`,
        type: 'image/png',
      });
      formData.append('category', category || 'ا-ے');
      if (learnerId) formData.append('learner_id', String(learnerId));

      const token = await AsyncStorage.getItem('token');

      console.log('📤 Sending to:', getModelAPI());

      // Step E: API Call
      const response = await fetch(getModelAPI(), {
        method: 'POST',
        headers: {
          ...(token ? { Authorization: `Token ${token}` } : {}),
        },
        body: formData,
      });

      const data = await response.json();
      console.log('📥 Full Response:', JSON.stringify(data));

      if (response.ok) {
        setPrediction(data);
        
        // ✅✅✅ FIXED CONFIDENCE PARSING ✅✅✅
        // Confidence ko proper number mein convert karo
        let confidenceValue = 0;
        
        if (data.confidence !== undefined && data.confidence !== null) {
          // Agar string hai to number mein convert karo
          confidenceValue = parseFloat(data.confidence);
        } else if (data.confidence_score !== undefined) {
          confidenceValue = parseFloat(data.confidence_score);
        } else if (data.accuracy !== undefined) {
          confidenceValue = parseFloat(data.accuracy);
        } else if (data.probability !== undefined) {
          confidenceValue = parseFloat(data.probability);
        }
        
        // Agar NaN hai to 0 set karo
        if (isNaN(confidenceValue)) {
          confidenceValue = 0;
        }
        
        // ✅ Debug log
        console.log('🎯 Confidence Value:', confidenceValue, '| Threshold:', PREDICTION_THRESHOLD);
        console.log('🎯 Condition:', confidenceValue >= PREDICTION_THRESHOLD ? 'SUCCESS ✅' : 'FAILURE ❌');
        
        // ✅✅✅ AUDIO FEEDBACK BASED ON CONFIDENCE ✅✅✅
        if (confidenceValue >= PREDICTION_THRESHOLD) {
          // Success - play random success audio
          console.log('🔊 Playing SUCCESS audio');
          playRandomAudio(SUCCESS_AUDIOS);
          showEmojiAlert('success');
        } else {
          // Failure - play random failure audio
          console.log('🔊 Playing FAILURE audio');
          playRandomAudio(FAILURE_AUDIOS);
          showEmojiAlert('failure');
        }
      } else {
        setError(data.error || data.detail || 'پیش گوئی ناکام');
      }
    } catch (err) {
      console.error('❌ Error:', err);
      setError('سرور سے رابطہ نہیں ہو سکا');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#C8F547" />
      <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
        
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← واپس</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>آزادانہ تحریر</Text>
            <Text style={styles.headerSub}>{category} • {userName || learnerName || 'مہمان'}</Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('Selection')} style={styles.homeBtn}>
            <Text style={styles.homeText}>🏠</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

          <View style={styles.canvasCard}>
            <View style={styles.canvasOuter}>
              <View style={styles.canvasInner}>
                <GestureDetector
                  gesture={Gesture.Pan().minDistance(0)
                    .onStart(e => runOnJS(onStart)(e.x, e.y))
                    .onUpdate(e => runOnJS(onUpdate)(e.x, e.y))
                    .onEnd(() => runOnJS(onEnd)())
                  }
                >
                  <View style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}>
                    <Canvas ref={canvasRef} style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}>
                      {/* White background */}
                      <SkiaPath
                        path={(() => { const p = Skia.Path.Make(); p.addRect({ x: 0, y: 0, width: CANVAS_SIZE, height: CANVAS_SIZE }); return p; })()}
                        color="white" style="fill"
                      />
                      {/* User paths */}
                      {paths.map((item, i) =>
                        item.path ? <SkiaPath key={`p-${i}`} path={item.path} color={item.color} style="stroke" strokeWidth={8} strokeCap="round" strokeJoin="round" /> : null
                      )}
                      {/* Current path */}
                      {currentPath && <SkiaPath path={currentPath} color={selectedColor} style="stroke" strokeWidth={8} strokeCap="round" strokeJoin="round" />}
                    </Canvas>
                  </View>
                </GestureDetector>
              </View>
            </View>

            {paths.length === 0 && !currentPath && (
              <View style={styles.canvasHintOverlay}><Text style={styles.hintText}>یہاں لکھیں...</Text></View>
            )}

            <View style={styles.canvasControls}>
              <TouchableOpacity style={styles.clearBtn} onPress={clearCanvas}>
                <Text style={styles.clearBtnText}>🔄 </Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.submitBtn, loading && styles.submitBtnDisabled]} onPress={captureAndSend} disabled={loading}>
                {loading ? <ActivityIndicator size="small" color="#fff" /> : <Text style={styles.submitBtnText}>✓ </Text>}
              </TouchableOpacity>
            </View>
          </View>

          {loading && (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#4CAF50" />
              <Text style={styles.loadingText}>پیش گوئی ہو رہی ہے...</Text>
            </View>
          )}

          {!!error && (
            <View style={styles.errorBox}><Text style={styles.errorText}>⚠️ {error}</Text></View>
          )}

          {prediction && (
            <View style={styles.resultBox}>
              <Text style={styles.resultTitle}>نتیجہ</Text>
              <View style={styles.resultCard}>
                <Text style={styles.resultLabel}>پیش گوئی شدہ حرف</Text>
                <Text style={styles.resultValue}>{prediction.predicted_letter || 'N/A'}</Text>
              </View>
              <View style={styles.resultCard}>
                <Text style={styles.resultLabel}>اعتماد</Text>
                <Text style={[styles.resultValue, { 
                  color: (parseFloat(prediction.confidence) || 0) >= PREDICTION_THRESHOLD ? '#22c55e' : '#ef4444' 
                }]}>
                  {prediction.confidence ? `${parseFloat(prediction.confidence).toFixed(1)}%` : 'N/A'}
                </Text>
              </View>
            </View>
          )}

          <View style={styles.colorPalette}>
            <Text style={styles.paletteTitle}>رنگ منتخب کریں:</Text>
            <View style={styles.colorRow}>
              {colors.map((color, i) => (
                <TouchableOpacity key={i} style={[styles.colorDot, { backgroundColor: color }, selectedColor === color && styles.colorDotSelected]} onPress={() => setSelectedColor(color)}>
                  {selectedColor === color && <Text style={styles.checkmark}>✓</Text>}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.statsBar}>
            <View style={styles.statItem}><Text style={styles.statLabel}>اسٹروکس</Text><Text style={styles.statValue}>{strokeCount}</Text></View>
          </View>

        </ScrollView>
      </ImageBackground>

      {/* ✅✅✅ BIG EMOJI ALERT MODAL - NO TEXT, ONLY EMOJI ✅✅✅ */}
      <Modal
        visible={showEmoji}
        transparent
        animationType="fade"
        onRequestClose={() => setShowEmoji(false)}
      >
        <TouchableWithoutFeedback onPress={() => setShowEmoji(false)}>
          <View style={styles.emojiOverlay}>
            <View style={styles.emojiBox}>
              <Text style={styles.bigEmoji}>
                {emojiType === 'success' ? '🌟' : '😢'}
              </Text>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  bgImage: { flex: 1, width: '100%', height: '100%' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: '#C8F547', paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 55 : 45, paddingBottom: 14,
    borderBottomLeftRadius: 25, borderBottomRightRadius: 25, elevation: 5,
  },
  backBtn: { padding: 8 },
  backText: { color: '#000', fontSize: 16, fontWeight: '600' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#000' },
  headerSub: { fontSize: 12, color: '#2c3e50', marginTop: 2 },
  homeBtn: { padding: 8 },
  homeText: { fontSize: 20 },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingVertical: 16, paddingBottom: 40 },
  canvasCard: {
    backgroundColor: '#fff', borderRadius: 20, padding: 12, marginBottom: 15,
    elevation: 6, alignItems: 'center',
  },
  canvasOuter: { alignItems: 'center', marginBottom: 12 },
  canvasInner: {
    borderRadius: 20, overflow: 'hidden', backgroundColor: 'white',
    elevation: 4, borderWidth: 2, borderColor: '#e0e0e0',
  },
  canvasHintOverlay: { position: 'absolute', top: '40%', left: 0, right: 0, alignItems: 'center' },
  hintText: { fontSize: 18, color: '#ccc' },
  canvasControls: { flexDirection: 'row', justifyContent: 'center', gap: 12, width: '100%' },
  clearBtn: { backgroundColor: '#f44336', paddingVertical: 12, paddingHorizontal: 25, borderRadius: 10 },
  clearBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  submitBtn: { backgroundColor: '#4CAF50', paddingVertical: 12, paddingHorizontal: 25, borderRadius: 10 },
  submitBtnDisabled: { backgroundColor: '#86dba8' },
  submitBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  loadingBox: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 15, padding: 25, marginBottom: 15, alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666', fontSize: 14 },
  errorBox: { backgroundColor: '#ffebee', borderRadius: 10, padding: 15, marginBottom: 15 },
  errorText: { color: '#c62828', textAlign: 'center', fontSize: 14 },
  resultBox: { backgroundColor: 'rgba(255,255,255,0.95)', borderRadius: 15, padding: 15, marginBottom: 15, elevation: 3 },
  resultTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', textAlign: 'center', marginBottom: 15 },
  resultCard: { backgroundColor: '#fff', padding: 15, borderRadius: 8, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  resultLabel: { fontSize: 14, color: '#666' },
  resultValue: { fontSize: 22, fontWeight: 'bold' },
  colorPalette: { backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 15, padding: 15, marginBottom: 15, elevation: 3 },
  paletteTitle: { fontSize: 14, fontWeight: 'bold', color: '#2c3e50', marginBottom: 10, textAlign: 'right' },
  colorRow: { flexDirection: 'row', justifyContent: 'space-around', flexWrap: 'wrap' },
  colorDot: { width: 36, height: 36, borderRadius: 18, marginHorizontal: 4, borderWidth: 2, borderColor: 'transparent', justifyContent: 'center', alignItems: 'center' },
  colorDotSelected: { borderColor: '#000', borderWidth: 3 },
  checkmark: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  statsBar: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 15, padding: 15, marginBottom: 15, elevation: 3 },
  statItem: { alignItems: 'center' },
  statLabel: { fontSize: 14, color: '#7f8c8d', marginBottom: 5 },
  statValue: { fontSize: 28, fontWeight: 'bold', color: '#2c3e50' },
  
  // ✅ BIG EMOJI MODAL STYLES - No text, only emoji
  emojiOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emojiBox: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 50,
    width: 200,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
  },
  bigEmoji: {
    fontSize: 120,
  },
});