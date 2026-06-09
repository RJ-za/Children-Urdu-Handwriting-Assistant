// src/screens/WordsTracingScreen.js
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

// ✅ WORD VOICE MAP - Har word ke liye voice file
const WORD_VOICE_MAP = {
  'انار': 'anaar.mp3',
  'بکری': 'bakri.mp3',
  'پانی': 'paani.mp3',
  'تتلی': 'titli.mp3',
  'ٹماٹر': 'tamaatar.mp3',
  'ثواب': 'sawaab.mp3',
  'جہاز': 'jahaaz.mp3',
  'چاند': 'chaand.mp3',
  'حلوہ': 'halwa.mp3',
  'خرگوش': 'khargosh.mp3',
  'درخت': 'darakht.mp3',
  'ڈاک': 'daak.mp3',
  'ذہین': 'zaheen.mp3',
  'راستہ': 'raasta.mp3',
  'ڑکاں': 'rukaan.mp3',
  'زمین': 'zameen.mp3',
  'ژالہ': 'zhaala.mp3',
  'سیب': 'saib.mp3',
  'شیر': 'sher.mp3',
  'صبر': 'sabar.mp3',
  'ضمیر': 'zameer.mp3',
  'طالب': 'taalib.mp3',
  'ظرف': 'zarf.mp3',
  'عقاب': 'uqaab.mp3',
  'غبارہ': 'ghubaara.mp3',
  'فاختہ': 'faakhta.mp3',
  'قلم': 'qalam.mp3',
  'کتاب': 'kitaab.mp3',
  'گلاب': 'gulaab.mp3',
  'لڑکا': 'larka.mp3',
  'مچھلی': 'machhli.mp3',
  'ناریل': 'naariyal.mp3',
  'وقت': 'waqt.mp3',
  'ہاتھی': 'haathi.mp3',
  'ءاجاز': 'aajaz.mp3',
  'یاقوت': 'yaqoot.mp3',
  'ےکجا': 'yakja.mp3',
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
  
  // ✅ NAYA: Word voice bhi preload karein
  Object.values(WORD_VOICE_MAP).forEach((filename) => {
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
// ✅ STATIC WORD IMAGE MAP (unchanged)
// ─────────────────────────────────────────────────────────────────────
const WORD_IMAGES = {
  '1_ءاجاز': require('../assets/word/ء/1_ءاجاز.png'),
  '1_انار': require('../assets/word/ا/1_انار.png'),
  '1_بکری': require('../assets/word/ب/1_بکری.png'),
  '1_تتلی': require('../assets/word/ت/1_تتلی.png'),
  '1_ثواب': require('../assets/word/ث/1_ثواب.png'),
  '1_جہاز': require('../assets/word/ج/1_جہاز.png'),
  '1_حلوہ': require('../assets/word/ح/1_حلوہ.png'),
  '1_خرگوش': require('../assets/word/خ/1_خرگوش.png'),
  '1_درخت': require('../assets/word/د/1_درخت.png'),
  '1_ذہین': require('../assets/word/ذ/1_ذہین.png'),
  '1_راستہ': require('../assets/word/ر/1_راستہ.png'),
  '1_زمین': require('../assets/word/ز/1_زمین.png'),
  '1_سیب': require('../assets/word/س/1_سیب.png'),
  '1_شیر': require('../assets/word/ش/1_شیر.png'),
  '1_صبر': require('../assets/word/ص/1_صبر.png'),
  '1_ضمیر': require('../assets/word/ض/1_ضمیر.png'),
  '1_طالب': require('../assets/word/ط/1_طالب.png'),
  '1_ظرف': require('../assets/word/ظ/1_ظرف.png'),
  '1_عقاب': require('../assets/word/ع/1_عقاب.png'),
  '1_غبارہ': require('../assets/word/غ/1_غبارہ.png'),
  '1_فاختہ': require('../assets/word/ف/1_فاختہ.png'),
  '1_قلم': require('../assets/word/ق/1_قلم.png'),
  '1_لڑکا': require('../assets/word/ل/1_لڑکا.png'),
  '1_مچھلی': require('../assets/word/م/1_مچھلی.png'),
  '1_ناریل': require('../assets/word/ن/1_ناریل.png'),
  '1_وقت': require('../assets/word/و/1_وقت.png'),
  '1_ٹماٹر': require('../assets/word/ٹ/1_ٹماٹر.png'),
  '1_پانی': require('../assets/word/پ/1_پانی.png'),
  '1_چاند': require('../assets/word/چ/1_چاند.png'),
  '1_ڈاک': require('../assets/word/ڈ/1_ڈاک.png'),
  '1_ڑکاں': require('../assets/word/ڑ/1_ڑکاں.png'),
  '1_ژالہ': require('../assets/word/ژ/1_ژالہ.png'),
  '1_کتاب': require('../assets/word/ک/1_کتاب.png'),
  '1_گلاب': require('../assets/word/گ/1_گلاب.png'),
  '1_ہاتھی': require('../assets/word/ہ/1_ہاتھی.png'),
  '1_یاقوت': require('../assets/word/ی/1_یاقوت.png'),
  '1_ےکجا': require('../assets/word/ے/1_ےکجا.png'),
};

// ─────────────────────────────────────────────────────────────────────
// ✅ STATIC WORD MASK MAP
// ─────────────────────────────────────────────────────────────────────
const WORD_MASKS = {
  '1_ءاجاز': require('../assets/masksword/ء/1_ءاجاز.json'),
  '1_انار': require('../assets/masksword/ا/1_انار.json'),
  '1_بکری': require('../assets/masksword/ب/1_بکری.json'),
  '1_تتلی': require('../assets/masksword/ت/1_تتلی.json'),
  '1_ثواب': require('../assets/masksword/ث/1_ثواب.json'),
  '1_جہاز': require('../assets/masksword/ج/1_جہاز.json'),
  '1_حلوہ': require('../assets/masksword/ح/1_حلوہ.json'),
  '1_خرگوش': require('../assets/masksword/خ/1_خرگوش.json'),
  '1_درخت': require('../assets/masksword/د/1_درخت.json'),
  '1_ذہین': require('../assets/masksword/ذ/1_ذہین.json'),
  '1_راستہ': require('../assets/masksword/ر/1_راستہ.json'),
  '1_زمین': require('../assets/masksword/ز/1_زمین.json'),
  '1_سیب': require('../assets/masksword/س/1_سیب.json'),
  '1_شیر': require('../assets/masksword/ش/1_شیر.json'),
  '1_صبر': require('../assets/masksword/ص/1_صبر.json'),
  '1_ضمیر': require('../assets/masksword/ض/1_ضمیر.json'),
  '1_طالب': require('../assets/masksword/ط/1_طالب.json'),
  '1_ظرف': require('../assets/masksword/ظ/1_ظرف.json'),
  '1_عقاب': require('../assets/masksword/ع/1_عقاب.json'),
  '1_غبارہ': require('../assets/masksword/غ/1_غبارہ.json'),
  '1_فاختہ': require('../assets/masksword/ف/1_فاختہ.json'),
  '1_قلم': require('../assets/masksword/ق/1_قلم.json'),
  '1_لڑکا': require('../assets/masksword/ل/1_لڑکا.json'),
  '1_مچھلی': require('../assets/masksword/م/1_مچھلی.json'),
  '1_ناریل': require('../assets/masksword/ن/1_ناریل.json'),
  '1_وقت': require('../assets/masksword/و/1_وقت.json'),
  '1_ٹماٹر': require('../assets/masksword/ٹ/1_ٹماٹر.json'),
  '1_پانی': require('../assets/masksword/پ/1_پانی.json'),
  '1_چاند': require('../assets/masksword/چ/1_چاند.json'),
  '1_ڈاک': require('../assets/masksword/ڈ/1_ڈاک.json'),
  '1_ڑکاں': require('../assets/masksword/ڑ/1_ڑکاں.json'),
  '1_ژالہ': require('../assets/masksword/ژ/1_ژالہ.json'),
  '1_کتاب': require('../assets/masksword/ک/1_کتاب.json'),
  '1_گلاب': require('../assets/masksword/گ/1_گلاب.json'),
  '1_ہاتھی': require('../assets/masksword/ہ/1_ہاتھی.json'),
  '1_یاقوت': require('../assets/masksword/ی/1_یاقوت.json'),
  '1_ےکجا': require('../assets/masksword/ے/1_ےکجا.json'),
};

const FALLBACK_IMAGE = require('../assets/image/image.png');

function getWordImage(word, baseLetter, wordIndex) {
  const key = wordIndex + '_' + word;
  return WORD_IMAGES[key] || FALLBACK_IMAGE;
}

function getWordMask(word, baseLetter, wordIndex) {
  const key = wordIndex + '_' + word;
  return WORD_MASKS[key] || null;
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

export default function WordsTracingScreen({ navigation, route }) {
  const {
    letter = 'بکری', word = 'بکری', baseLetter = 'ب', wordIndex = 1,
    exerciseId, learnerId, lessonId, hintImg, traceImg, category,
  } = route?.params || {};

  const maskRef = useRef(null);
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const raf = useRef(null);
  const insideFilled = useRef(new Set());
  const covered = useRef(new Set());
  const outsideSegments = useRef([]);
  const currentGestureOutside = useRef(false);

  const imageSource = getWordImage(word, baseLetter, wordIndex);
  const skiaImage = useImage(imageSource);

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

  // ✅ Alert state
  const [showResult, setShowResult] = useState(false);
  const [resultData, setResultData] = useState({ type: '', score: 0, title: '', message: '', emoji: '' });

  // ✅ Word voice play karne ka function
  const playWordVoice = useCallback(() => {
    const wordToPlay = word || letter;
    const filename = WORD_VOICE_MAP[wordToPlay];
    if (!filename) {
      console.log('❌ No voice file for word:', wordToPlay);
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
  }, [word, letter]);

  useEffect(() => {
    preloadAudio();
    return () => {
      Object.values(soundCache).forEach(sound => { try { sound.release(); } catch (e) {} });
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
      const json = getWordMask(word, baseLetter, wordIndex);
      maskRef.current = json ? buildMaskFromJson(json) : buildFallbackMask();
    } catch { maskRef.current = buildFallbackMask(); }
    setMaskReady(true);
    setStatus('"' + word + '" کے اندر ٹریس کریں');

    (async () => {
      if (!learnerId || !exerciseId) return;
      try {
        const token = await AsyncStorage.getItem('token');
        const res = await fetch(API_BASE + '/progress/?learner_id=' + learnerId, {
          headers: { 'Authorization': 'Token ' + token },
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
  }, [skiaImage, word, baseLetter, wordIndex, learnerId, exerciseId]);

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
      if (currentGestureOutside.current) { const segs = outsideSegments.current; if (segs.length > 0) segs[segs.length - 1].push({ x, y }); }
      else { currentGestureOutside.current = true; outsideSegments.current.push([{ x, y }]); }
    }
    if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = null; rebuildPaths(); });
  }, [toMaskCoords, isInsidePx, stampBrush, rebuildPaths]);

  const onEnd = useCallback(() => {
    if (!drawing.current) return;
    drawing.current = false; currentGestureOutside.current = false;
    if (raf.current) { cancelAnimationFrame(raf.current); raf.current = null; }
    rebuildPaths();
    const md = maskRef.current;
    const acc = md ? Math.min(100, (covered.current.size / md.totalInside) * 100) : 0;
    setStatus('درستگی: ' + Math.round(acc) + '%');
  }, [rebuildPaths]);

  const clearCanvas = useCallback(() => {
    insideFilled.current.clear(); covered.current.clear(); outsideSegments.current = []; currentGestureOutside.current = false;
    setGreenPath(null); setRedPath(null); setAccuracy(0);
    setIsComplete(false); setCorrectCount(0);
    setStatus('"' + word + '" کے اندر ٹریس کریں');
  }, [word]);

  // ✅ Submit with audio + alert
  const submitAttempt = useCallback(async () => {
    if (isBusy || !maskRef.current) return;
    setIsBusy(true);

    const md = maskRef.current;
    const score = md.totalInside ? Math.round(Math.min(100, (covered.current.size / md.totalInside) * 100)) : 0;
    setLastScore(score);

    try {
      const token = await AsyncStorage.getItem('token');
      if (!token) { Alert.alert('خرابی', 'لاگ ان ضروری ہے'); setIsBusy(false); return; }

      const formData = new FormData();
      formData.append('learner_id', String(learnerId));
      formData.append('exercise_id', String(exerciseId));
      formData.append('lesson_id', String(lessonId));
      formData.append('accuracy', String(score));

      if (score < ACCURACY_THRESHOLD) {
        const b64 = await captureCanvasAsBase64(canvasRef);
        if (b64) formData.append('screenshot', {
          uri: 'data:image/png;base64,' + b64,
          name: 'mistake_' + word + '_' + Date.now() + '.png',
          type: 'image/png',
        });
      }

      const res = await fetch(API_BASE + '/record-attempt/', {
        method: 'POST', headers: { 'Authorization': 'Token ' + token }, body: formData,
      });

      const rawText = await res.text();
      let data;
      try { data = JSON.parse(rawText); }
      catch { Alert.alert('خرابی', 'Server error (' + res.status + ')'); setIsBusy(false); return; }

      const newAttempts = data.attempts ?? attempts + 1;
      const newBest = data.best_accuracy ?? score;
      const completed = data.completed ?? false;

      setAttempts(newAttempts);
      if (newBest > bestScore) setBestScore(newBest);

      insideFilled.current.clear(); covered.current.clear();
      outsideSegments.current = []; currentGestureOutside.current = false;
      setGreenPath(null); setRedPath(null); setAccuracy(0);

      if (score >= ACCURACY_THRESHOLD) {
        playRandomAudio(SUCCESS_AUDIOS);
        const newCount = correctCount + 1;
        setCorrectCount(newCount);
        if (completed) setIsComplete(true);

        if (newCount >= CORRECT_NEEDED) {
          setStatus('🎉 شاباش! ' + score + '%');
          setResultData({
            type: 'success', score, title: '🎉 مبارک ہو!',
            message: 'بہت خوب! آپ نے ' + newCount + ' بار صحیح لکھا!\nدرستگی: ' + score.toFixed(1) + '%',
            emoji: '🌟',
          });
          setShowResult(true);
          setCorrectCount(0);
        } else {
          setStatus('👍 اچھا! ' + score + '% (' + newCount + '/' + CORRECT_NEEDED + ') - دوبارہ ٹریس کریں');
        }
      } else {
        playRandomAudio(FAILURE_AUDIOS);
        setCorrectCount(0);

        setResultData({
          type: 'failure', score, title: '😔 مزید مشق کی ضرورت ہے',
          message: 'آپ کی درستگی ' + score.toFixed(1) + '% ہے\n' + (MAX_ATTEMPTS - newAttempts) + ' کوششیں باقی ہیں\nدوبارہ کوشش کریں!',
          emoji: '😢',
        });
        setShowResult(true);

        if (newAttempts >= MAX_ATTEMPTS) {
          setStatus('😢 کوششیں ختم: ' + score + '%');
        } else {
          setStatus('😢 دوبارہ کوشش! ' + score + '% (' + newAttempts + '/' + MAX_ATTEMPTS + ')');
        }
      }
    } catch (e) {
      console.error('Submit error:', e);
      Alert.alert('خرابی', 'سرور سے رابطہ نہ ہو سکا');
    } finally {
      setIsBusy(false);
    }
  }, [isBusy, attempts, bestScore, correctCount, learnerId, exerciseId, lessonId, word]);

  if (!skiaImage || !maskReady) {
    return (
      <SafeAreaView style={S.screen}>
        <View style={S.center}><ActivityIndicator size="large" color="#2E7D32" /><Text style={S.loadTxt}>{status}</Text></View>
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
        <TouchableOpacity onPress={() => navigation?.goBack()} style={S.backBtn}><Text style={S.backTxt}>← واپس</Text></TouchableOpacity>
        
        {/* ✅ NAYA VOICE BUTTON */}
        <TouchableOpacity 
          onPress={playWordVoice} 
          style={S.voiceBtn}
          activeOpacity={0.7}
        >
          <Text style={S.voiceBtnTxt}>🔊</Text>
        </TouchableOpacity>
        
        <View style={S.titleBox}><Text style={S.letterTxt}>{word}</Text><Text style={S.sub}>لفظ کی ٹریسنگ</Text></View>
        {bestScore > 0 ? <Text style={S.best}>{bestScore}%</Text> : <View style={{ width: 48 }} />}
      </View>
      
      <View style={S.statusBar}><Text style={S.statusTxt}>{status}</Text></View>
      <View style={S.accRow}><View style={S.accTrack}><View style={[S.accFill, { width: Math.min(100, accuracy) + '%' }]} /></View><Text style={S.accLbl}>{Math.round(accuracy)}%</Text></View>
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
      <Text style={S.hint}>{accuracy < 30 ? '☝️ ' : accuracy < 70 ? '👍 ' : '🎉 '}</Text>
     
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
              <Text style={[S.alertScore, { color: resultData.type === 'success' ? '#22c55e' : '#ef4444' }]}>{resultData.score?.toFixed(1)}%</Text>
              <Text style={S.alertTitle}>{resultData.title}</Text>
              <Text style={S.alertMessage}>{resultData.message}</Text>
              <View style={S.alertBtnRow}>
                <TouchableOpacity style={[S.alertBtn, { backgroundColor: '#f44336' }]} onPress={() => { setShowResult(false); clearCanvas(); }}>
                  <Text style={S.alertBtnTxt}>🔄 دوبارہ</Text>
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#2E7D32', paddingHorizontal: 20, paddingVertical: 40 },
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
  letterTxt: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  sub: { color: 'rgba(255,255,255,0.75)', fontSize: 10 },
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
  clearBtn: { backgroundColor: '#edd5d5' },
  submitBtn: { backgroundColor: '#a1efa5', flex: 1.5 },
  btnDis: { opacity: 0.9 },
  btnTxt: { color: '#fff', fontSize: 16, fontWeight: '600' },
  alertOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  alertBox: { backgroundColor: '#fff', borderRadius: 24, padding: 30, alignItems: 'center', width: '85%', maxWidth: 340, elevation: 12 },
  alertEmoji: { fontSize: 120, marginBottom: 15 },
  alertScore: { fontSize: 56, fontWeight: 'bold', marginBottom: 8 },
  alertTitle: { fontSize: 22, fontWeight: 'bold', color: '#1e293b', marginTop: 8, textAlign: 'center' },
  alertMessage: { fontSize: 15, color: '#64748b', marginTop: 10, marginBottom: 25, textAlign: 'center', lineHeight: 22 },
  alertBtnRow: { flexDirection: 'row', gap: 10, width: '100%' },
  alertBtn: { flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  alertBtnTxt: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
});