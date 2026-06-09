// src/screens/HalfLetterTracingScreen.js
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  StatusBar, Dimensions, Alert, ActivityIndicator, Modal,
  TouchableWithoutFeedback,
} from 'react-native';
import {
  Canvas, Image as SkiaImage, Path as SkiaPath,
  useImage, Skia, ColorMatrix, Paint,
} from '@shopify/react-native-skia';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from 'react-native-sound';

Sound.setCategory('Playback');

const { width: SW, height: SH } = Dimensions.get('window');
const CANVAS_SIZE = Math.min(SW * 0.9, SH * 0.5);
const API_BASE = 'http://192.168.100.97:8000/api';
const MAX_ATTEMPTS = 3;
const ACCURACY_THRESHOLD = 80;
const CORRECT_NEEDED = 2;
const BRUSH_R = 14;
const INSIDE = 1;

// ─────────────────────────────────────────────────────────────────────
// ✅ AUDIO FILES
// ─────────────────────────────────────────────────────────────────────
const FAILURE_AUDIOS = [
  'aap_behtar_kar_sakte_hain_phir_se_likhein.mp3',
  'is_harf_ko_dobara_likhein.mp3',
  'thodi_aur_mehnat_karein_aap_kar_lein_ge.mp3',
  'koi_baat_nahi_dobara_koshish_karein.mp3',
  'galti_hui_hai_aik_baar_aur_koshish_karein.mp3',
  'himmat_na_haarein_aap_kar_sakte_hain.mp3',
];

const SUCCESS_AUDIOS = [
  'bohat_khoob_aap_ne_kamaal_kar_diya.mp3',
  'shabash_aap_ne_bohat_acha_likha_hai.mp3',
  'mashallah_aap_bohat_acha_kar_rahe_hain.mp3',
  'yeh_bilkul_durust_hai_shabash.mp3',
  'zabardast_aap_ne_sahi_likha.mp3',
  'aap_bohat_taizi_se_seekh_rahe_hain.mp3',
];

// ✅ LETTER VOICE MAP - SAME AS LetterTracingScreen
const LETTER_VOICE_MAP = {
  'ا': 'alif.mp3',
  'ب': 'be.mp3',
  'پ': 'pe.mp3',
  'ت': 'te.mp3',
  'ٹ': 'tte.mp3',
  'ث': 'se.mp3',
  'ج': 'jeem.mp3',
  'چ': 'che.mp3',
  'ح': 'ha_mohal.mp3',
  'خ': 'khe.mp3',
  'د': 'daal.mp3',
  'ڈ': 'ddaal.mp3',
  'ذ': 'zaal.mp3',
  'ر': 're.mp3',
  'ڑ': 'rre.mp3',
  'ز': 'ze.mp3',
  'ژ': 'zhe.mp3',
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
  'ک': 'kaaf.mp3',
  'گ': 'gaaf.mp3',
  'ل': 'laam.mp3',
  'م': 'meem.mp3',
  'ن': 'noon.mp3',
  'و': 'wao.mp3',
  'ہ': 'he_gol.mp3',
  'ء': 'hamza.mp3',
  'ی': 'ye_bari.mp3',
  'ے': 'ye_bari.mp3',
};

const soundCache = {};

const preloadAudio = () => {
  // Success/Failure audios
  [...FAILURE_AUDIOS, ...SUCCESS_AUDIOS].forEach((filename) => {
    if (soundCache[filename]) return;
    const sound = new Sound(filename, Sound.MAIN_BUNDLE, (error) => {
      if (error) return;
      soundCache[filename] = sound;
    });
  });
  
  // ✅ NAYA: Letter voice bhi preload karein
  Object.values(LETTER_VOICE_MAP).forEach((filename) => {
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

// ─────────────────────────────────────────────────────────────────────
// ✅ HALF SHAPES - LOCAL INLINE IMAGE MAP
// ─────────────────────────────────────────────────────────────────────
function getHalfShapeImage(letter) {
  const map = {
    'ا': require('../assets/half_shapes/ا.png'), 'ب': require('../assets/half_shapes/ب.png'),
    'پ': require('../assets/half_shapes/پ.png'), 'ت': require('../assets/half_shapes/ت.png'),
    'ٹ': require('../assets/half_shapes/ٹ.png'), 'ث': require('../assets/half_shapes/ث.png'),
    'ج': require('../assets/half_shapes/ج.png'), 'چ': require('../assets/half_shapes/چ.png'),
    'ح': require('../assets/half_shapes/ح.png'), 'خ': require('../assets/half_shapes/خ.png'),
    'د': require('../assets/half_shapes/د.png'), 'ڈ': require('../assets/half_shapes/ڈ.png'),
    'ذ': require('../assets/half_shapes/ذ.png'), 'ر': require('../assets/half_shapes/ر.png'),
    'ڑ': require('../assets/half_shapes/ڑ.png'), 'ز': require('../assets/half_shapes/ز.png'),
    'ژ': require('../assets/half_shapes/ژ.png'), 'س': require('../assets/half_shapes/س.png'),
    'ش': require('../assets/half_shapes/ش.png'), 'ص': require('../assets/half_shapes/ص.png'),
    'ض': require('../assets/half_shapes/ض.png'), 'ط': require('../assets/half_shapes/ط.png'),
    'ظ': require('../assets/half_shapes/ظ.png'), 'ع': require('../assets/half_shapes/ع.png'),
    'غ': require('../assets/half_shapes/غ.png'), 'ف': require('../assets/half_shapes/ف.png'),
    'ق': require('../assets/half_shapes/ق.png'), 'ک': require('../assets/half_shapes/ک.png'),
    'گ': require('../assets/half_shapes/گ.png'), 'ل': require('../assets/half_shapes/ل.png'),
    'م': require('../assets/half_shapes/م.png'), 'ن': require('../assets/half_shapes/ن.png'),
    'ں': require('../assets/half_shapes/ں.png'), 'و': require('../assets/half_shapes/و.png'),
    'ہ': require('../assets/half_shapes/ہ.png'), 'ھ': require('../assets/half_shapes/ھ.png'),
    'ء': require('../assets/half_shapes/ء.png'), 'ی': require('../assets/half_shapes/ی.png'),
    'ے': require('../assets/half_shapes/ے.png'),
  };
  return map[letter] ?? map['ا'];
}

// ─────────────────────────────────────────────────────────────────────
// ✅ HALF SHAPES - INLINE JSON MASK MAP
// ─────────────────────────────────────────────────────────────────────
function getHalfShapeMask(letter) {
  const map = {
    'ا': require('../assets/maskshalfshapes/ا.json'),
    'ب': require('../assets/maskshalfshapes/ب.json'),
    'پ': require('../assets/maskshalfshapes/پ.json'),
    'ت': require('../assets/maskshalfshapes/ت.json'),
    'ٹ': require('../assets/maskshalfshapes/ٹ.json'),
    'ث': require('../assets/maskshalfshapes/ث.json'),
    'ج': require('../assets/maskshalfshapes/ج.json'),
    'چ': require('../assets/maskshalfshapes/چ.json'),
    'ح': require('../assets/maskshalfshapes/ح.json'),
    'خ': require('../assets/maskshalfshapes/خ.json'),
    'د': require('../assets/maskshalfshapes/د.json'),
    'ڈ': require('../assets/maskshalfshapes/ڈ.json'),
    'ذ': require('../assets/maskshalfshapes/ذ.json'),
    'ر': require('../assets/maskshalfshapes/ر.json'),
    'ڑ': require('../assets/maskshalfshapes/ڑ.json'),
    'ز': require('../assets/maskshalfshapes/ز.json'),
    'ژ': require('../assets/maskshalfshapes/ژ.json'),
    'س': require('../assets/maskshalfshapes/س.json'),
    'ش': require('../assets/maskshalfshapes/ش.json'),
    'ص': require('../assets/maskshalfshapes/ص.json'),
    'ض': require('../assets/maskshalfshapes/ض.json'),
    'ط': require('../assets/maskshalfshapes/ط.json'),
    'ظ': require('../assets/maskshalfshapes/ظ.json'),
    'ع': require('../assets/maskshalfshapes/ع.json'),
    'غ': require('../assets/maskshalfshapes/غ.json'),
    'ف': require('../assets/maskshalfshapes/ف.json'),
    'ق': require('../assets/maskshalfshapes/ق.json'),
    'ک': require('../assets/maskshalfshapes/ک.json'),
    'گ': require('../assets/maskshalfshapes/گ.json'),
    'ل': require('../assets/maskshalfshapes/ل.json'),
    'م': require('../assets/maskshalfshapes/م.json'),
    'ن': require('../assets/maskshalfshapes/ن.json'),
    'ں': require('../assets/maskshalfshapes/ں.json'),
    'و': require('../assets/maskshalfshapes/و.json'),
    'ہ': require('../assets/maskshalfshapes/ہ.json'),
    'ھ': require('../assets/maskshalfshapes/ھ.json'),
    'ء': require('../assets/maskshalfshapes/ء.json'),
    'ی': require('../assets/maskshalfshapes/ی.json'),
    'ے': require('../assets/maskshalfshapes/ے.json'),
  };
  return map[letter] ?? null;
}

function buildMaskFromJson(json) {
  const { w, h, inside } = json;
  const mask = new Uint8Array(w * h);
  for (const idx of inside) mask[idx] = INSIDE;
  return { mask, width: w, height: h, totalInside: inside.length };
}

function buildFallbackMask() {
  const W = 300, H = 300;
  const mask = new Uint8Array(W * H);
  const cx = W / 2, cy = H / 2;
  let totalInside = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const dx = (x - cx) / (W * 0.38), dy = (y - cy) / (H * 0.38);
      if (dx * dx + dy * dy <= 1) { mask[i] = INSIDE; totalInside++; }
    }
  }
  return { mask, width: W, height: H, totalInside };
}

function buildFillPath(visitedSet, maskWidth, maskHeight, canvasSize) {
  if (visitedSet.size === 0) return null;
  const scaleX = canvasSize / maskWidth;
  const scaleY = canvasSize / maskHeight;
  const rows = new Map();
  for (const idx of visitedSet) {
    const mx = idx % maskWidth;
    const my = Math.floor(idx / maskWidth);
    if (!rows.has(my)) rows.set(my, []);
    rows.get(my).push(mx);
  }
  const path = Skia.Path.Make();
  for (const [my, xList] of rows) {
    xList.sort((a, b) => a - b);
    const canvasY = my * scaleY;
    const rectH = scaleY + 0.5;
    let runStart = xList[0], prev = xList[0];
    for (let i = 1; i <= xList.length; i++) {
      const curr = xList[i];
      if (curr !== prev + 1 || i === xList.length) {
        path.addRect({ x: runStart * scaleX, y: canvasY, width: (prev - runStart + 1) * scaleX, height: rectH });
        runStart = curr;
      }
      prev = curr;
    }
  }
  return path;
}

async function captureCanvasAsBase64(canvasRef) {
  try {
    const image = canvasRef.current?.makeImageSnapshot();
    if (!image) return null;
    return image.encodeToBase64();
  } catch (e) { return null; }
}

const GREY_MATRIX = [
  0.33, 0.33, 0.33, 0, 0.45,
  0.33, 0.33, 0.33, 0, 0.45,
  0.33, 0.33, 0.33, 0, 0.45,
  0, 0, 0, 1, 0,
];

export default function HalfLetterTracingScreen({ navigation, route }) {
  const {
    letter = 'ا', exerciseId, learnerId, lessonId,
    hintImg, traceImg, voice,
  } = route?.params || {};

  const maskRef = useRef(null);
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const raf = useRef(null);
  const insideFilled = useRef(new Set());
  const covered = useRef(new Set());
  const outsideSegments = useRef([]);
  const currentGestureOutside = useRef(false);

  const skiaImage = useImage(getHalfShapeImage(letter));

  const [maskReady, setMaskReady] = useState(false);
  const [greenPath, setGreenPath] = useState(null);
  const [redPath, setRedPath] = useState(null);
  const [accuracy, setAccuracy] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [status, setStatus] = useState('لوڈ ہو رہا ہے...');
  const [lastScore, setLastScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  // ✅ Result Alert Modal State
  const [showResult, setShowResult] = useState(false);
  const [resultData, setResultData] = useState({
    type: '', score: 0, title: '', message: '', emoji: '',
  });

  // ✅ Letter voice play karne ka function
  const playLetterVoice = useCallback(() => {
    const filename = LETTER_VOICE_MAP[letter];
    if (!filename) {
      console.log('❌ No voice file for letter:', letter);
      return;
    }
    
    const sound = soundCache[filename];
    if (!sound) {
      console.log('❌ Sound not cached for:', filename);
      const newSound = new Sound(filename, Sound.MAIN_BUNDLE, (error) => {
        if (error) {
          console.log('❌ Failed to load:', filename, error);
          return;
        }
        soundCache[filename] = newSound;
        newSound.play();
      });
      return;
    }
    
    sound.stop(() => {
      sound.setCurrentTime(0);
      sound.play((success) => {
        if (!success) {
          sound.reset();
          sound.play();
        }
      });
    });
  }, [letter]);

  // ✅ Pre-load audio on mount
  useEffect(() => {
    preloadAudio();
    return () => {
      Object.values(soundCache).forEach(sound => {
        try { sound.release(); } catch (e) {}
      });
    };
  }, []);

  const toMaskCoords = useCallback((cx, cy) => {
    const md = maskRef.current;
    if (!md) return { mx: -1, my: -1 };
    return { mx: Math.floor(cx * md.width / CANVAS_SIZE), my: Math.floor(cy * md.height / CANVAS_SIZE) };
  }, []);

  const isInsidePx = useCallback((mx, my) => {
    const md = maskRef.current;
    if (!md || mx < 0 || mx >= md.width || my < 0 || my >= md.height) return false;
    return md.mask[my * md.width + mx] === INSIDE;
  }, []);

  const stampBrush = useCallback((cx, cy) => {
    const md = maskRef.current;
    if (!md) return;
    const { mx: omx, my: omy } = toMaskCoords(cx, cy);
    for (let dy = -BRUSH_R; dy <= BRUSH_R; dy++) {
      for (let dx = -BRUSH_R; dx <= BRUSH_R; dx++) {
        if (dx * dx + dy * dy > BRUSH_R * BRUSH_R) continue;
        const nx = omx + dx, ny = omy + dy;
        if (nx < 0 || nx >= md.width || ny < 0 || ny >= md.height) continue;
        const i = ny * md.width + nx;
        if (md.mask[i] === INSIDE) { insideFilled.current.add(i); covered.current.add(i); }
      }
    }
  }, [toMaskCoords]);

  const rebuildPaths = useCallback(() => {
    const md = maskRef.current;
    if (!md) return;
    setGreenPath(buildFillPath(insideFilled.current, md.width, md.height, CANVAS_SIZE));
    const allSegs = outsideSegments.current;
    if (allSegs.length > 0) {
      const rp = Skia.Path.Make();
      for (const seg of allSegs) {
        if (seg?.length >= 2) { rp.moveTo(seg[0].x, seg[0].y); for (let i = 1; i < seg.length; i++) rp.lineTo(seg[i].x, seg[i].y); }
      }
      setRedPath(rp);
    } else { setRedPath(null); }
    const acc = md.totalInside ? Math.min(100, (covered.current.size / md.totalInside) * 100) : 0;
    setAccuracy(acc);
  }, []);

  useEffect(() => {
    if (!skiaImage) return;
    try {
      const json = getHalfShapeMask(letter);
      maskRef.current = json ? buildMaskFromJson(json) : buildFallbackMask();
    } catch { maskRef.current = buildFallbackMask(); }
    setMaskReady(true);
    setStatus(`"${letter}" کے اندر ٹریس کریں`);

    (async () => {
      if (!learnerId || !exerciseId) return;
      try {
        const token = await AsyncStorage.getItem('token');
        const res = await fetch(`${API_BASE}/progress/?learner_id=${learnerId}`, {
          headers: { 'Authorization': `Token ${token}` },
        });
        if (!res.ok) return;
        const list = await res.json();
        const entry = list.find(p => p.exercise === exerciseId);
        if (entry) {
          setAttempts(entry.attempts_count ?? 0);
          setBestScore(entry.best_accuracy ?? 0);
          setIsComplete(entry.completed ?? false);
        }
      } catch (e) {}
    })();
  }, [skiaImage, letter, learnerId, exerciseId]);

  const onStart = useCallback((x, y) => {
    if (!maskReady) return;
    drawing.current = true;
    const { mx, my } = toMaskCoords(x, y);
    if (isInsidePx(mx, my)) { currentGestureOutside.current = false; stampBrush(x, y); }
    else { currentGestureOutside.current = true; outsideSegments.current.push([{ x, y }]); }
    if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = null; rebuildPaths(); });
  }, [maskReady, toMaskCoords, isInsidePx, stampBrush, rebuildPaths]);

  const onUpdate = useCallback((x, y) => {
    if (!drawing.current) return;
    const { mx, my } = toMaskCoords(x, y);
    if (isInsidePx(mx, my)) { stampBrush(x, y); currentGestureOutside.current = false; }
    else {
      if (currentGestureOutside.current) {
        const segs = outsideSegments.current;
        if (segs.length > 0) segs[segs.length - 1].push({ x, y });
      } else {
        currentGestureOutside.current = true;
        outsideSegments.current.push([{ x, y }]);
      }
    }
    if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = null; rebuildPaths(); });
  }, [toMaskCoords, isInsidePx, stampBrush, rebuildPaths]);

  const onEnd = useCallback(() => {
    if (!drawing.current) return;
    drawing.current = false;
    currentGestureOutside.current = false;
    if (raf.current) { cancelAnimationFrame(raf.current); raf.current = null; }
    rebuildPaths();
    const md = maskRef.current;
    const acc = md ? Math.min(100, (covered.current.size / md.totalInside) * 100) : 0;
    setStatus(`درستگی: ${Math.round(acc)}%`);
  }, [rebuildPaths]);

  const clearCanvas = useCallback(() => {
    insideFilled.current.clear();
    covered.current.clear();
    outsideSegments.current = [];
    currentGestureOutside.current = false;
    setGreenPath(null);
    setRedPath(null);
    setAccuracy(0);
    setIsComplete(false);
    setCorrectCount(0);
    setStatus(`"${letter}" کے اندر ٹریس کریں`);
  }, [letter]);

  // ✅ Submit with audio + alert
  const submitAttempt = useCallback(async () => {
    if (isBusy || !maskRef.current) return;
    setIsBusy(true);

    const md = maskRef.current;
    const score = md.totalInside 
        ? Math.round(Math.min(100, (covered.current.size / md.totalInside) * 100)) 
        : 0;
    setLastScore(score);

    console.log('Score:', score, '| Attempts:', attempts + 1, '| Correct:', correctCount);

    try {
        const token = await AsyncStorage.getItem('token');
        if (!token) { 
            Alert.alert('خرابی', 'لاگ ان ضروری ہے'); 
            setIsBusy(false);
            return; 
        }

        const formData = new FormData();
        formData.append('learner_id', String(learnerId));
        formData.append('exercise_id', String(exerciseId));
        formData.append('lesson_id', String(lessonId));
        formData.append('accuracy', String(score));

        if (score < ACCURACY_THRESHOLD) {
            const b64 = await captureCanvasAsBase64(canvasRef);
            if (b64) formData.append('screenshot', { 
                uri: 'data:image/png;base64,' + b64, 
                name: 'mistake_' + letter + '_' + Date.now() + '.png', 
                type: 'image/png' 
            });
        }

        const res = await fetch(API_BASE + '/record-attempt/', { 
            method: 'POST', 
            headers: { 'Authorization': 'Token ' + token }, 
            body: formData 
        });
        
        const rawText = await res.text();
        let data;
        try { data = JSON.parse(rawText); } 
        catch { 
            Alert.alert('خرابی', 'Server error (' + res.status + ')'); 
            setIsBusy(false);
            return; 
        }

        const newAttempts = data.attempts ?? attempts + 1;
        const newBest = data.best_accuracy ?? score;
        const completed = data.completed ?? false;

        setAttempts(newAttempts);
        if (newBest > bestScore) setBestScore(newBest);

        // Clear canvas
        insideFilled.current.clear(); 
        covered.current.clear(); 
        outsideSegments.current = []; 
        currentGestureOutside.current = false;
        setGreenPath(null); 
        setRedPath(null); 
        setAccuracy(0);

        // ✅ SUCCESS CASE
        if (score >= ACCURACY_THRESHOLD) {
            playRandomAudio(SUCCESS_AUDIOS);
            
            const newCount = correctCount + 1;
            setCorrectCount(newCount);
            
            if (completed) setIsComplete(true);
            
            if (newCount >= CORRECT_NEEDED) {
                setStatus('🎉 شاباش! ' + score + '%');
                setResultData({
                    type: 'success',
                    score: score,
                    title: '🎉 مبارک ہو!',
                    message: '',
                    emoji: '🌟',
                });
                setShowResult(true);
                setCorrectCount(0);
                console.log('SUCCESS ALERT SHOWN - Score:', score);
            } else {
                setStatus('👍 اچھا! ' + score + '% (' + newCount + '/' + CORRECT_NEEDED + ') - دوبارہ ٹریس کریں');
            }
        } 
        // ✅ FAILURE CASE
        else {
            playRandomAudio(FAILURE_AUDIOS);
            setCorrectCount(0);
            
            if (newAttempts >= MAX_ATTEMPTS) {
                setStatus('😢 کوششیں ختم: ' + score + '%');
            } else {
                setStatus('😢 دوبارہ کوشش! ' + score + '% (' + newAttempts + '/' + MAX_ATTEMPTS + ')');
            }
            
            setResultData({
                type: 'failure',
                score: score,
                title: '😔 مزید مشق کی ضرورت ہے',
                message: '',
                emoji: '😢',
            });
            setShowResult(true);
            console.log('FAILURE ALERT SHOWN - Score:', score);
        }
    } catch (e) {
        console.error('Submit error:', e);
        Alert.alert('خرابی', 'سرور سے رابطہ نہ ہو سکا');
    } finally {
        setIsBusy(false);
    }
}, [isBusy, attempts, bestScore, correctCount, learnerId, exerciseId, lessonId, letter]);

  if (!skiaImage || !maskReady) {
    return (
      <SafeAreaView style={S.screen}>
        <View style={S.center}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={S.loadTxt}>{status}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const canDraw = maskReady;
  const hasDrawn = greenPath !== null || redPath !== null;

  return (
    <SafeAreaView style={S.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      
      {/* ✅ Header with VOICE BUTTON */}
      <View style={S.header}>
        <TouchableOpacity onPress={() => navigation?.goBack()} style={S.backBtn}>
          <Text style={S.backTxt}>← واپس</Text>
        </TouchableOpacity>
        
        {/* ✅ NAYA VOICE BUTTON */}
        <TouchableOpacity 
          onPress={playLetterVoice} 
          style={S.voiceBtn}
          activeOpacity={0.7}
        >
          <Text style={S.voiceBtnTxt}>🔊</Text>
        </TouchableOpacity>
        
        <View style={S.titleBox}>
          <Text style={S.letterTxt}>{letter}</Text>
          <Text style={S.sub}>آدھی شکل</Text>
        </View>
        {bestScore > 0 ? <Text style={S.best}>{bestScore}%</Text> : <View style={{ width: 48 }} />}
      </View>
      
      <View style={S.statusBar}><Text style={S.statusTxt}>{status}</Text></View>
      <View style={S.accRow}><View style={S.accTrack}><View style={[S.accFill, { width: `${Math.min(100, accuracy)}%` }]} /></View><Text style={S.accLbl}>{Math.round(accuracy)}%</Text></View>
      <View style={S.dotsRow}>{[1,2,3].map(i => (<View key={i} style={[S.dot, i <= attempts && S.dotDone]}><Text style={S.dotTxt}>{i}</Text></View>))}</View>
      <View style={S.canvasOuter}>
        <View style={S.canvasCard}>
          <GestureDetector gesture={Gesture.Pan().enabled(canDraw).minDistance(0)
            .onStart(e => runOnJS(onStart)(e.x, e.y))
            .onUpdate(e => runOnJS(onUpdate)(e.x, e.y))
            .onEnd(() => runOnJS(onEnd)())}>
            <View style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}>
              <Canvas ref={canvasRef} style={{ width: CANVAS_SIZE, height: CANVAS_SIZE }}>
                <SkiaImage image={skiaImage} fit="fill" x={0} y={0} width={CANVAS_SIZE} height={CANVAS_SIZE} opacity={0.89}><Paint><ColorMatrix matrix={GREY_MATRIX} /></Paint></SkiaImage>
                {greenPath && <SkiaPath path={greenPath} color="#00e040" style="fill" opacity={1} />}
                {redPath && <SkiaPath path={redPath} color="#ff2020" style="stroke" strokeWidth={10} strokeCap="round" strokeJoin="round" opacity={1} />}
                <SkiaImage image={skiaImage} fit="fill" x={0} y={0} width={CANVAS_SIZE} height={CANVAS_SIZE} opacity={0.60} />
              </Canvas>
            </View>
          </GestureDetector>
        </View>
      </View>
      <Text style={S.hint}>{accuracy < 30 ? '☝️' : accuracy < 70 ? '👍' : '🎉 !'}</Text>
      <View style={S.btnRow}>
        <TouchableOpacity style={[S.btn, S.clearBtn]} onPress={clearCanvas} disabled={isBusy}><Text style={S.btnTxt}>♻️</Text></TouchableOpacity>
        <TouchableOpacity style={[S.btn, S.submitBtn, (!canDraw || !hasDrawn || isBusy) && S.btnDis]} onPress={submitAttempt} disabled={!canDraw || !hasDrawn || isBusy}><Text style={S.btnTxt}>{isBusy ? 'محفوظ...' : '✅'}</Text></TouchableOpacity>
      </View>

      {/* ✅ BIG EMOJI ALERT MODAL */}
      <Modal visible={showResult} transparent animationType="fade" onRequestClose={() => setShowResult(false)}>
        <TouchableWithoutFeedback onPress={() => setShowResult(false)}>
          <View style={S.alertOverlay}>
            <View style={S.alertBox}>
              <Text style={S.alertEmoji}>{resultData.emoji || '🌟'}</Text>
              <Text style={{
                fontSize: 56,
                fontWeight: 'bold',
                color: resultData.type === 'success' ? '#22c55e' : '#ef4444',
                marginBottom: 8,
              }}>{resultData.score?.toFixed(1)}%</Text>
              <Text style={S.alertTitle}>{resultData.title}</Text>
              <Text style={S.alertMessage}>{resultData.message}</Text>
              <View style={S.alertBtnRow}>
                <TouchableOpacity style={[S.alertBtn, { backgroundColor: '#f44336' }]} onPress={() => { setShowResult(false); clearCanvas(); }}>
                  <Text style={S.alertBtnTxt}>🔄 دوبارہ</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[S.alertBtn, { backgroundColor: '#ff9800' }]} onPress={() => { setShowResult(false); navigation.navigate('HintFreeCanvas', { letter, hintImg, exerciseId, learnerId, lessonId, voice }); }}>
                  <Text style={S.alertBtnTxt}>✏️ آزاد</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[S.alertBtn, { backgroundColor: '#2196f3' }]} onPress={() => { setShowResult(false); navigation?.goBack(); }}>
                  <Text style={S.alertBtnTxt}>→ اگلا</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f0f4f0' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadTxt: { marginTop: 12, fontSize: 16, color: '#555' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#2E7D32', paddingHorizontal: 20, paddingVertical: 30 },
  backBtn: { padding: 8 },
  backTxt: { color: '#fff', fontSize: 16, fontWeight: '600' },
  
  // ✅ VOICE BUTTON STYLES
  voiceBtn: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.5)',
  },
  voiceBtnTxt: {
    fontSize: 22,
  },
  
  titleBox: { alignItems: 'center' },
  letterTxt: { color: '#fff', fontSize: 34, fontWeight: 'bold' },
  sub: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  best: { color: '#FFD700', fontSize: 16, fontWeight: 'bold' },
  statusBar: { backgroundColor: '#e8f5e9', paddingVertical: 8, alignItems: 'center' },
  statusTxt: { fontSize: 14, color: '#2E7D32', fontWeight: '600' },
  accRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 10 },
  accTrack: { flex: 1, height: 12, backgroundColor: '#ddd', borderRadius: 6, overflow: 'hidden' },
  accFill: { height: 12, backgroundColor: '#22c55e', borderRadius: 6 },
  accLbl: { fontSize: 14, fontWeight: 'bold', color: '#2E7D32', width: 42 },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 4 },
  dot: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#ccc', alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: '#2E7D32' },
  dotTxt: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  canvasOuter: { alignItems: 'center', paddingHorizontal: 16, marginVertical: 6 },
  canvasCard: { borderRadius: 20, overflow: 'hidden', backgroundColor: 'white', elevation: 6 },
  hint: { textAlign: 'center', fontSize: 13, color: '#555', marginTop: 4, marginBottom: 2 },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 24, paddingVertical: 6 },
  legRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legDot: { width: 12, height: 12, borderRadius: 6 },
  legTxt: { fontSize: 12, color: '#555' },
  btnRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, gap: 12 },
  btn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  clearBtn: { backgroundColor: '#efdddd' },
  submitBtn: { backgroundColor: '#82d886', flex: 1.5 },
  btnDis: { opacity: 0.9 },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '600' },
  // ✅ Alert styles
  alertOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  alertBox: { backgroundColor: '#fff', borderRadius: 24, padding: 30, alignItems: 'center', width: '85%', maxWidth: 340, elevation: 12 },
  alertEmoji: { fontSize: 120, marginBottom: 15 },
  alertTitle: { fontSize: 22, fontWeight: 'bold', color: '#1e293b', marginTop: 8, textAlign: 'center' },
  alertMessage: { fontSize: 15, color: '#64748b', marginTop: 10, marginBottom: 25, textAlign: 'center', lineHeight: 22 },
  alertBtnRow: { flexDirection: 'row', gap: 10, width: '100%' },
  alertBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  alertBtnTxt: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
});