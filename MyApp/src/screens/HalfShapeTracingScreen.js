import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Dimensions,
  ImageBackground,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import {
  Canvas,
  Image as SkiaImage,
  Path as SkiaPath,
  useImage,
  Skia,
} from '@shopify/react-native-skia';

const { width, height } = Dimensions.get('window');
const CANVAS_SIZE = Math.min(width * 0.9, height * 0.5);

export default function HalfShapeTracingScreen({ navigation, route }) {
  const { halfShape, userName } = route.params || {};
  
  // Load the half shape image
  const getImagePath = () => {
    try {
      // Map half shape letters to their image files
      // Using the same naming convention as your letter images
      const imageMap = {
        'ب': require('../assets/half_shapes/ب.png'),
        'پ': require('../assets/half_shapes/پ.png'),
        'ت': require('../assets/half_shapes/ت.png'),
        'ٹ': require('../assets/half_shapes/ٹ.png'),
        'ث': require('../assets/half_shapes/ث.png'),
        'ج': require('../assets/half_shapes/ج.png'),
        'چ': require('../assets/half_shapes/چ.png'),
        'ح': require('../assets/half_shapes/ح.png'),
        'خ': require('../assets/half_shapes/خ.png'),
        'س': require('../assets/half_shapes/س.png'),
        'ش': require('../assets/half_shapes/ش.png'),
        'ص': require('../assets/half_shapes/ص.png'),
        'ض': require('../assets/half_shapes/ض.png'),
        'ط': require('../assets/half_shapes/ط.png'),
        'ظ': require('../assets/half_shapes/ظ.png'),
        'ع': require('../assets/half_shapes/ع.png'),
        'غ': require('../assets/half_shapes/غ.png'),
        'ف': require('../assets/half_shapes/ف.png'),
        'ق': require('../assets/half_shapes/ق.png'),
        'ک': require('../assets/half_shapes/ک.png'),
        'گ': require('../assets/half_shapes/گ.png'),
        'ل': require('../assets/half_shapes/ل.png'),
        'م': require('../assets/half_shapes/م.png'),
        'ن': require('../assets/half_shapes/ن.png'),
        'ی': require('../assets/half_shapes/ی.png'),
      };
      return imageMap[halfShape?.letter] || require('../assets/half_shapes/ب.png');
    } catch (error) {
      console.log('Error loading half shape image:', error);
      return null;
    }
  };

  const imageAsset = useImage(getImagePath());
  
  // State
  const [status, setStatus] = useState('تیار ہو رہا ہے...');
  const [isReady, setIsReady] = useState(false);
  const [score, setScore] = useState(0);
  const [strokeCount, setStrokeCount] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [paths, setPaths] = useState([]);
  const [currentPoints, setCurrentPoints] = useState([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [shapeMask, setShapeMask] = useState(null);
  const [showRedBackground, setShowRedBackground] = useState(false);
  const [showHappyEmoji, setShowHappyEmoji] = useState(false);
  const [showSadEmoji, setShowSadEmoji] = useState(false);
  const [totalPixelsDrawn, setTotalPixelsDrawn] = useState(0);
  const [correctPixels, setCorrectPixels] = useState(0);

  // Load image and create mask
  useEffect(() => {
    if (imageAsset) {
      setStatus('تصویر لوڈ ہو گئی • ماسک بنا رہا ہے...');
      setTimeout(() => {
        createShapeMask();
      }, 500);
    }
  }, [imageAsset]);

  const createShapeMask = () => {
    // Create a mask based on half shape type
    const maskSize = 100; // 100x100 grid
    const mask = [];
    
    for (let y = 0; y < maskSize; y++) {
      const row = [];
      for (let x = 0; x < maskSize; x++) {
        let isInside = false;
        
        // Normalize coordinates to 0-1
        const nx = x / maskSize;
        const ny = y / maskSize;
        
        // Different shapes for different half letters
        // Half shapes are typically on the right side or middle of the canvas
        switch(halfShape?.letter) {
          case 'ب': // Bay half shape - curved on right
            isInside = (nx > 0.5 && nx < 0.9 && ny > 0.2 && ny < 0.8) || 
                      (nx > 0.3 && nx < 0.5 && ny > 0.3 && ny < 0.7);
            break;
          case 'پ': // Pay half shape
          case 'ت':
          case 'ٹ':
          case 'ث':
            isInside = (nx > 0.4 && nx < 0.8 && ny > 0.2 && ny < 0.8);
            break;
          case 'ج': // Jeem half shape - curved
          case 'چ':
          case 'ح':
          case 'خ':
            isInside = (Math.pow(nx - 0.7, 2) * 1.5 + Math.pow(ny - 0.5, 2)) < 0.15;
            break;
          case 'س': // Seen half shape - three teeth
          case 'ش':
            isInside = (nx > 0.3 && nx < 0.9 && ny > 0.3 && ny < 0.7) &&
                      (Math.abs(ny - 0.5) > 0.1);
            break;
          case 'ل': // Laam half shape - vertical line
          case 'م':
          case 'ن':
            isInside = nx > 0.4 && nx < 0.6 && ny > 0.2 && ny < 0.8;
            break;
          default:
            // Default half shape area (right side)
            isInside = nx > 0.4 && nx < 0.8 && ny > 0.2 && ny < 0.8;
        }
        
        row.push(isInside ? 1 : 0);
      }
      mask.push(row);
    }
    
    setShapeMask(mask);
    setStatus(`آدھی شکل "${halfShape?.letter}" ٹریس کریں`);
    setIsReady(true);
  };

  // Check if a point is inside the half shape mask
  const isPointInShape = (x, y) => {
    if (!shapeMask) return false;
    
    // Convert screen coordinates to mask coordinates
    const maskX = Math.floor((x / CANVAS_SIZE) * 100);
    const maskY = Math.floor((y / CANVAS_SIZE) * 100);
    
    if (maskX < 0 || maskX >= 100 || maskY < 0 || maskY >= 100) {
      return false;
    }
    
    return shapeMask[maskY][maskX] === 1;
  };

  // Calculate accuracy for a stroke
  const calculateStrokeAccuracy = (points) => {
    if (points.length < 2) return 0;
    
    let correct = 0;
    points.forEach(point => {
      if (isPointInShape(point.x, point.y)) {
        correct++;
      }
    });
    
    return (correct / points.length) * 100;
  };

  // Update overall accuracy
  const updateOverallAccuracy = (newCorrect, newTotal) => {
    const newTotalPixels = totalPixelsDrawn + newTotal;
    const newCorrectPixels = correctPixels + newCorrect;
    
    setTotalPixelsDrawn(newTotalPixels);
    setCorrectPixels(newCorrectPixels);
    
    const newAccuracy = Math.floor((newCorrectPixels / newTotalPixels) * 100);
    setAccuracy(newAccuracy);
    
    // Show emoji based on overall accuracy
    if (newAccuracy > 80) {
      setShowHappyEmoji(true);
      setShowSadEmoji(false);
      setTimeout(() => setShowHappyEmoji(false), 1500);
    } else {
      setShowSadEmoji(true);
      setShowHappyEmoji(false);
      setTimeout(() => setShowSadEmoji(false), 1500);
    }
    
    return newAccuracy;
  };

  const handleTouchStart = (event) => {
    const { locationX, locationY } = event.nativeEvent;
    setIsDrawing(true);
    setCurrentPoints([{ x: locationX, y: locationY }]);
    
    // Check if starting point is inside shape
    if (!isPointInShape(locationX, locationY)) {
      setShowRedBackground(true);
      setTimeout(() => setShowRedBackground(false), 300);
    }
  };

  const handleTouchMove = (event) => {
    if (!isDrawing) return;
    const { locationX, locationY } = event.nativeEvent;
    setCurrentPoints(prev => [...prev, { x: locationX, y: locationY }]);
    
    // Real-time feedback: flash red if outside
    if (!isPointInShape(locationX, locationY)) {
      setShowRedBackground(true);
    } else {
      setShowRedBackground(false);
    }
  };

  const handleTouchEnd = () => {
    if (currentPoints.length > 1) {
      // Calculate accuracy for this stroke
      const correctInStroke = currentPoints.filter(p => isPointInShape(p.x, p.y)).length;
      const strokeAccuracy = calculateStrokeAccuracy(currentPoints);
      
      // Update overall stats
      const newAccuracy = updateOverallAccuracy(correctInStroke, currentPoints.length);
      
      // Determine stroke color based on accuracy
      const strokeColor = strokeAccuracy > 70 ? '#22c55e' : '#ef4444';
      
      // Save the path with color
      setPaths(prev => [...prev, { 
        points: currentPoints, 
        color: strokeColor,
        accuracy: strokeAccuracy 
      }]);
      
      // Update stats
      setStrokeCount(prev => prev + 1);
      const strokeScore = Math.floor(strokeAccuracy);
      setScore(prev => prev + strokeScore);
      
      // Update status message
      if (strokeAccuracy > 85) {
        setStatus('🌟 بہترین!');
      } else if (strokeAccuracy > 70) {
        setStatus('👍 اچھا!');
      } else if (strokeAccuracy > 50) {
        setStatus('👌 معقول');
      } else {
        setStatus('💪 مزید مشق کریں');
      }
    }
    
    setIsDrawing(false);
    setCurrentPoints([]);
    setShowRedBackground(false);
  };

  // Convert points to SVG path string
  const pointsToPath = (points) => {
    if (points.length < 2) return '';
    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      path += ` L ${points[i].x} ${points[i].y}`;
    }
    return path;
  };

  const handleBack = () => navigation.goBack();
  const handleHome = () => navigation.navigate('Selection');
  
  const handleFreeWriting = () => {
    navigation.navigate('FreeWriting', { 
      userName: userName || 'مہمان',
      letter: halfShape?.letter,
      letterName: halfShape?.name 
    });
  };

  const clearCanvas = () => {
    setPaths([]);
    setCurrentPoints([]);
    setIsDrawing(false);
    setScore(0);
    setStrokeCount(0);
    setAccuracy(0);
    setTotalPixelsDrawn(0);
    setCorrectPixels(0);
    setShowRedBackground(false);
    setStatus('کینوس صاف ہو گیا');
  };

  const showHint = () => {
    const hintMessages = {
      'ب': 'بے کی آدھی شکل: دائیں جانب خم دار لکیر',
      'پ': 'پے کی آدھی شکل: بے کی طرح تین نقطوں کے ساتھ',
      'ت': 'تے کی آدھی شکل: اوپر سے شروع، نیچے جائیں',
      'ٹ': 'ٹے کی آدھی شکل: بڑے سرے کے ساتھ',
      'ث': 'ثے کی آدھی شکل: تین دندانے',
      'ج': 'جیم کی آدھی شکل: خم دار',
      'چ': 'چے کی آدھی شکل: جیم کی طرح',
      'ح': 'حے کی آدھی شکل: چھوٹا خم',
      'خ': 'خے کی آدھی شکل: بڑا خم',
      'س': 'سین کی آدھی شکل: تین دندانے',
      'ش': 'شین کی آدھی شکل: سین کی طرح تین نقطوں کے ساتھ',
    };
    
    const hint = hintMessages[halfShape?.letter] || 'آدھی شکل کو دھیرے دھیرے ٹریس کریں';
    
    Alert.alert(
      'ہدایت',
      `${hint}\n\nمثالی طریقہ:
1. آدھی شکل کی تصویر دیکھیں
2. انگلی سے شکل پر ٹریس کریں
3. سبز لکیر: اچھی ٹریسنگ
4. سرخ لکیر: غلط ٹریسنگ`,
      [{ text: 'ٹھیک ہے' }]
    );
  };

  const submitTracing = () => {
    if (paths.length === 0) {
      Alert.alert('نوٹ', 'پہلے آدھی شکل کو ٹریس کریں');
      return;
    }
    
    let performanceMessage = '';
    let stars = '';
    
    if (accuracy > 85) {
      performanceMessage = '🌟 بہترین کارکردگی! آپ نے آدھی شکل سیکھ لی ہے۔';
      stars = '⭐⭐⭐⭐⭐';
    } else if (accuracy > 70) {
      performanceMessage = '👍 اچھی کارکردگی! مزید مشق سے بہتر ہو جائے گا۔';
      stars = '⭐⭐⭐⭐';
    } else if (accuracy > 50) {
      performanceMessage = '👌 معقول کارکردگی۔ مزید مشق کی ضرورت ہے۔';
      stars = '⭐⭐⭐';
    } else {
      performanceMessage = '💪 مشق جاری رکھیں۔ آپ بہتر ہو رہے ہیں۔';
      stars = '⭐⭐';
    }
    
    Alert.alert(
      'مشق مکمل',
      `${stars}\n\nآدھی شکل: ${halfShape?.letter} (${halfShape?.name})\nمجموعی درستگی: ${accuracy}%\nکل اسٹروکس: ${strokeCount}\nکل سکور: ${score}\n\n${performanceMessage}`,
      [
        { text: 'دوبارہ کریں', onPress: clearCanvas },
        { text: 'واپس', onPress: () => navigation.goBack() }
      ]
    );
  };

  if (!isReady) {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.backgroundImage}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#C8F547" />
            <Text style={styles.loadingText}>{status}</Text>
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, showRedBackground && styles.redBackground]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ImageBackground source={require('../assets/image/image.png')} style={styles.backgroundImage}>
        
        {/* Emoji Overlay */}
        {showHappyEmoji && (
          <View style={styles.emojiOverlay}>
            <Text style={styles.emoji}>😊</Text>
          </View>
        )}
        {showSadEmoji && (
          <View style={styles.emojiOverlay}>
            <Text style={styles.emoji}>😞</Text>
          </View>
        )}
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack}>
            <Text style={styles.backText}>← واپس</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>آدھی شکل: {halfShape?.letter}</Text>
            <Text style={styles.headerSubtitle}>{halfShape?.name} • {userName || 'مہمان'}</Text>
          </View>
          <TouchableOpacity onPress={handleHome}>
            <Text style={styles.homeText}>🏠</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          
          {/* Controls */}
          <View style={styles.controlBar}>
            <TouchableOpacity style={[styles.controlButton, styles.reloadButton]} onPress={() => setIsReady(false)}>
              <Text style={styles.controlButtonText}>🔄 دوبارہ لوڈ</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.controlButton, styles.clearButton]} onPress={clearCanvas}>
              <Text style={styles.controlButtonText}>🧹 صاف کریں</Text>
            </TouchableOpacity>
          </View>

          {/* Stats 
          <View style={styles.statsBar}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>اسکور</Text>
              <Text style={styles.statValue}>{score}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>اسٹروکس</Text>
              <Text style={styles.statValue}>{strokeCount}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>درستگی</Text>
              <Text style={styles.statValue}>{accuracy}%</Text>
            </View>
          </View> */}

          {/* Status */}
          <View style={styles.statusContainer}>
            <Text style={styles.statusMessage}>{status}</Text>
          </View>

          {/* Canvas */}
          <View style={styles.canvasContainer}>
            <View
              style={styles.drawingSurface}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <Canvas style={styles.canvas}>
                {/* Background guide half shape */}
                {imageAsset && (
                  <SkiaImage 
                    image={imageAsset} 
                    fit="contain" 
                    x={0} 
                    y={0} 
                    width={CANVAS_SIZE} 
                    height={CANVAS_SIZE} 
                    opacity={0.2} 
                  />
                )}
                
                {/* Draw completed paths */}
                {paths.map((pathData, index) => {
                  const pathString = pointsToPath(pathData.points);
                  if (!pathString) return null;
                  const path = Skia.Path.MakeFromSVGString(pathString);
                  return path ? (
                    <SkiaPath 
                      key={`path-${index}`} 
                      path={path} 
                      color={pathData.color} 
                      style="stroke" 
                      strokeWidth={8} 
                      strokeCap="round" 
                      strokeJoin="round" 
                    />
                  ) : null;
                })}
                
                {/* Draw current path */}
                {currentPoints.length > 1 && (
                  (() => {
                    const pathString = pointsToPath(currentPoints);
                    const path = Skia.Path.MakeFromSVGString(pathString);
                    return path ? (
                      <SkiaPath 
                        path={path} 
                        color="#22c55e" 
                        style="stroke" 
                        strokeWidth={8} 
                        strokeCap="round" 
                        strokeJoin="round" 
                      />
                    ) : null;
                  })()
                )}
              </Canvas>
            </View>
          </View>

          {/* Legend 
          <View style={styles.legend}>
            <View style={styles.legendItem}>
              <View style={[styles.colorDot, {backgroundColor: '#22c55e'}]} />
              <Text style={styles.legendText}>اچھی ٹریسنگ (70%+)</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.colorDot, {backgroundColor: '#ef4444'}]} />
              <Text style={styles.legendText}>غلط ٹریسنگ (70% سے کم)</Text>
            </View>
          </View>*/}

          {/* Shape Info 
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>آدھی شکل کی معلومات:</Text>
            <Text style={styles.infoText}>• مکمل حرف: {halfShape?.letter} ({halfShape?.name})</Text>
            <Text style={styles.infoText}>• آدھی شکل: {halfShape?.shape}</Text>
            <Text style={styles.infoText}>• مثال: {halfShape?.example}</Text>
          </View>
*/}
          {/* Actions */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={[styles.actionButton, styles.hintButton]} onPress={showHint}>
              <Text style={styles.actionButtonText}>💡 ہدایت</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionButton, styles.submitButton]} onPress={submitTracing}>
              <Text style={styles.actionButtonText}>✓ مکمل</Text>
            </TouchableOpacity>
          </View>

          {/* Instructions */}
          <View style={styles.instructions}>
            <Text style={styles.instructionsTitle}>آدھی شکل ٹریس کرنے کے لیے ہدایات:</Text>
            <Text style={styles.instruction}>1. انگلی سے آدھی شکل پر ٹریس کریں</Text>
            <Text style={styles.instruction}>2. سبز لکیر: اچھی ٹریسنگ (70%+)</Text>
            <Text style={styles.instruction}>3. سرخ لکیر: غلط ٹریسنگ (70% سے کم)</Text>
            <Text style={styles.instruction}>4. سرخ پس منظر: آپ شکل سے باہر ہیں</Text>
            <Text style={styles.instruction}>5. 😊 80%+ درستگی • 😞 80% سے کم</Text>
          </View>

          {/* Bottom Nav */}
          <View style={styles.bottomNav}>
            <TouchableOpacity style={styles.navButton} onPress={handleHome}>
              <Text style={styles.navIcon}>🏠</Text>
              <Text style={styles.navText}>ہوم</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navButton} onPress={handleFreeWriting}>
              <Text style={styles.navIcon}>✏️</Text>
              <Text style={styles.navText}>آزاد</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navButton} onPress={() => navigation.navigate('HalfShapes')}>
              <Text style={styles.navIcon}>◀️</Text>
              <Text style={styles.navText}>آدھی شکلیں</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navButton} onPress={clearCanvas}>
              <Text style={styles.navIcon}>🔄</Text>
              <Text style={styles.navText}>نیا</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  redBackground: { backgroundColor: '#ffebee' },
  backgroundImage: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    backgroundColor: 'white', 
    padding: 15,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backText: { fontSize: 16, color: '#2c3e50', fontWeight: '600' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  headerSubtitle: { fontSize: 12, color: '#7f8c8d', marginTop: 2 },
  homeText: { fontSize: 20 },
  scrollContent: { padding: 20 },
  controlBar: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  controlButton: { flex: 1, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  reloadButton: { backgroundColor: '#4CAF50' },
  clearButton: { backgroundColor: '#f44336' },
  controlButtonText: { color: 'white', fontWeight: '600' },
  statsBar: { 
    flexDirection: 'row', 
    justifyContent: 'space-around', 
    backgroundColor: 'white', 
    borderRadius: 15, 
    padding: 15, 
    marginBottom: 15 
  },
  statItem: { alignItems: 'center' },
  statLabel: { fontSize: 12, color: '#7f8c8d' },
  statValue: { fontSize: 24, fontWeight: 'bold', color: '#2c3e50' },
  statusContainer: { 
    backgroundColor: '#e8f5e9', 
    borderRadius: 10, 
    padding: 12, 
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  statusMessage: { 
    textAlign: 'center', 
    fontSize: 14, 
    fontWeight: '600', 
    color: '#15803d' 
  },
  canvasContainer: { 
    height: CANVAS_SIZE, 
    backgroundColor: 'white', 
    borderRadius: 15, 
    borderWidth: 3, 
    borderColor: '#ddd', 
    overflow: 'hidden', 
    marginBottom: 15 
  },
  drawingSurface: {
    flex: 1,
  },
  canvas: { 
    width: CANVAS_SIZE, 
    height: CANVAS_SIZE 
  },
  legend: { 
    backgroundColor: 'white', 
    borderRadius: 10, 
    padding: 12, 
    marginBottom: 15 
  },
  legendItem: { 
    flexDirection: 'row', 
    alignItems: 'center',
    marginBottom: 6,
  },
  colorDot: { width: 16, height: 16, borderRadius: 8, marginRight: 12 },
  legendText: { fontSize: 13 },
  infoBox: {
    backgroundColor: 'rgba(200, 245, 71, 0.2)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: 'rgba(200, 245, 71, 0.5)',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'right',
  },
  infoText: {
    fontSize: 13,
    color: '#34495e',
    textAlign: 'right',
    marginBottom: 4,
  },
  actionButtons: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  actionButton: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  hintButton: { backgroundColor: '#2196F3' },
  submitButton: { backgroundColor: '#4CAF50' },
  actionButtonText: { color: 'white', fontWeight: '600' },
  instructions: { 
    backgroundColor: 'white', 
    borderRadius: 15, 
    padding: 15, 
    marginBottom: 15 
  },
  instructionsTitle: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    marginBottom: 10, 
    textAlign: 'right' 
  },
  instruction: { 
    fontSize: 13, 
    marginBottom: 6, 
    textAlign: 'right' 
  },
  bottomNav: { 
    flexDirection: 'row', 
    justifyContent: 'space-around', 
    backgroundColor: 'white', 
    borderRadius: 25, 
    padding: 12 
  },
  navButton: { alignItems: 'center' },
  navIcon: { fontSize: 22, marginBottom: 4 },
  navText: { fontSize: 10, color: '#2c3e50', fontWeight: '500' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 20, fontSize: 16, textAlign: 'center' },
  emojiOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.8)',
    zIndex: 1000,
  },
  emoji: {
    fontSize: 100,
  },
});