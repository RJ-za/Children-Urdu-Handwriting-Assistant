import React from 'react';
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
} from 'react-native';

const { width, height } = Dimensions.get('window');

export default function HalfShapesScreen({ navigation, route }) {
  const { userName } = route.params || {};

  const handleBack = () => {
    navigation.goBack();
  };

  const handleHome = () => {
    navigation.navigate('Selection');
  };

 const handleShapeSelect = (shape) => {
  // Navigate to half shape tracing screen
  navigation.navigate('HalfShapeTracing', { 
    halfShape: shape,
    userName: userName || 'مہمان'
  });
};

  // Urdu letters that have half shapes (connecting forms)
  const halfShapes = [
    { id: 1, letter: 'ب', name: 'بے', shape: 'ـبـ', color: '#FF6B6B', example: 'بسم' },
    { id: 2, letter: 'پ', name: 'پے', shape: 'ـپـ', color: '#4ECDC4', example: 'پتا' },
    { id: 3, letter: 'ت', name: 'تے', shape: 'ـتـ', color: '#FFD166', example: 'تاج' },
    { id: 4, letter: 'ٹ', name: 'ٹے', shape: 'ـٹـ', color: '#06D6A0', example: 'ٹوپی' },
    { id: 5, letter: 'ث', name: 'ثے', shape: 'ـثـ', color: '#118AB2', example: 'ثواب' },
    { id: 6, letter: 'ج', name: 'جیم', shape: 'ـجـ', color: '#EF476F', example: 'جگہ' },
    { id: 7, letter: 'چ', name: 'چے', shape: 'ـچـ', color: '#7B68EE', example: 'چاند' },
    { id: 8, letter: 'ح', name: 'حے', shape: 'ـحـ', color: '#FF8C00', example: 'حکم' },
    { id: 9, letter: 'خ', name: 'خے', shape: 'ـخـ', color: '#20B2AA', example: 'خوش' },
    { id: 10, letter: 'س', name: 'سین', shape: 'ـسـ', color: '#9370DB', example: 'سورج' },
    { id: 11, letter: 'ش', name: 'شین', shape: 'ـشـ', color: '#3CB371', example: 'شیر' },
    { id: 12, letter: 'ص', name: 'صاد', shape: 'ـصـ', color: '#FF6347', example: 'صبح' },
    { id: 13, letter: 'ض', name: 'ضاد', shape: 'ـضـ', color: '#40E0D0', example: 'ضبط' },
    { id: 14, letter: 'ط', name: 'طوئے', shape: 'ـطـ', color: '#FFD700', example: 'طاقت' },
    { id: 15, letter: 'ظ', name: 'ظوئے', shape: 'ـظـ', color: '#6495ED', example: 'ظالم' },
    { id: 16, letter: 'ع', name: 'عین', shape: 'ـعـ', color: '#DA70D6', example: 'عقل' },
    { id: 17, letter: 'غ', name: 'غین', shape: 'ـغـ', color: '#FF69B4', example: 'غصہ' },
    { id: 18, letter: 'ف', name: 'فے', shape: 'ـفـ', color: '#9ACD32', example: 'فصل' },
    { id: 19, letter: 'ق', name: 'قاف', shape: 'ـقـ', color: '#FF4500', example: 'قلم' },
    { id: 20, letter: 'ک', name: 'کاف', shape: 'ـکـ', color: '#00CED1', example: 'کتاب' },
    { id: 21, letter: 'گ', name: 'گاف', shape: 'ـگـ', color: '#FF1493', example: 'گلاب' },
    { id: 22, letter: 'ل', name: 'لام', shape: 'ـلـ', color: '#00BFFF', example: 'لفظ' },
    { id: 23, letter: 'م', name: 'میم', shape: 'ـمـ', color: '#32CD32', example: 'مکان' },
    { id: 24, letter: 'ن', name: 'نون', shape: 'ـنـ', color: '#8A2BE2', example: 'نور' },
    { id: 25, letter: 'ی', name: 'یے', shape: 'ـیـ', color: '#DC143C', example: 'یاد' },
  ];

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
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Text style={styles.backText}>← واپس</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>آدھی اشکال</Text>
            <Text style={styles.headerSubtitle}>
              {userName ? `${userName} صاحب/صاحبہ` : 'مہمان صارف'}
            </Text>
          </View>
          <TouchableOpacity style={styles.homeButton} onPress={handleHome}>
            <Text style={styles.homeText}>🏠</Text>
          </TouchableOpacity>
        </View>

        {/* Main Content with ScrollView */}
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={true}
        >
          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>
              آدھی اشکال (حروف کے جوڑ)
            </Text>
            <Text style={styles.instructionsText}>
              یہ وہ حروف ہیں جو دوسرے حروف سے جڑ کر آدھی شکل بناتے ہیں
            </Text>
          </View>

          {/* Explanation Box */}
          <View style={styles.explanationBox}>
            <Text style={styles.explanationTitle}>آدھی شکل کیا ہے؟</Text>
            <Text style={styles.explanationText}>
              آدھی شکل اس وقت بنتی ہے جب ایک حرف دوسرے حرف سے جڑتا ہے۔
              مثال کے طور پر: "ب" کی آدھی شکل "ـبـ" ہوتی ہے جو "بسم" میں استعمال ہوتی ہے۔
            </Text>
          </View>

          {/* Shapes Grid - Using View with flexWrap instead of FlatList */}
          <View style={styles.gridContainer}>
            {halfShapes.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.shapeCard, { backgroundColor: item.color }]}
                onPress={() => handleShapeSelect(item)}
                activeOpacity={0.7}
              >
                <Text style={styles.fullLetter}>{item.letter}</Text>
                <Text style={styles.shapeText}>{item.shape}</Text>
                <Text style={styles.letterName}>{item.name}</Text>
                <Text style={styles.exampleText}>{item.example}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Important Notes */}
          <View style={styles.notesContainer}>
            <Text style={styles.notesTitle}>اہم نوٹ:</Text>
            <View style={styles.noteItem}>
              <Text style={styles.noteBullet}>•</Text>
              <Text style={styles.noteText}>
                صرف وہ حروف جو دوسرے حروف سے جڑتے ہیں، ان کی آدھی شکلیں ہوتی ہیں
              </Text>
            </View>
            <View style={styles.noteItem}>
              <Text style={styles.noteBullet}>•</Text>
              <Text style={styles.noteText}>
                الف (ا)، دال (د)، ڈال (ڈ)، ذال (ذ)، رے (ر)، ڑے (ڑ)، زے (ز)، ژے (ژ)، واو (و) کی آدھی شکلیں نہیں ہوتیں
              </Text>
            </View>
            <View style={styles.noteItem}>
              <Text style={styles.noteBullet}>•</Text>
              <Text style={styles.noteText}>
                ہر حرف کی آدھی شکل پر کلک کریں اور مشق شروع کریں
              </Text>
            </View>
          </View>

          {/* Practice Tips */}
          <View style={styles.tipsContainer}>
            <Text style={styles.tipsTitle}>مشق کے لیے تجاویز:</Text>
            <Text style={styles.tip}>1. پہلے حرف کی مکمل شکل سیکھیں</Text>
            <Text style={styles.tip}>2. پھر اس کی آدھی شکل سیکھیں</Text>
            <Text style={styles.tip}>3. دو حرفوں کے جوڑ کی مشق کریں</Text>
            <Text style={styles.tip}>4. تین حرفوں کے جوڑ کی مشق کریں</Text>
          </View>

          {/* Bottom Navigation */}
          <View style={styles.bottomNav}>
            <TouchableOpacity style={styles.navButton} onPress={handleBack}>
              <Text style={styles.navIcon}>←</Text>
              <Text style={styles.navText}>واپس</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navButton} onPress={handleHome}>
              <Text style={styles.navIcon}>🏠</Text>
              <Text style={styles.navText}>ہوم</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.navButton} onPress={() => {}}>
              <Text style={styles.navIcon}>📋</Text>
              <Text style={styles.navText}>فہرست</Text>
            </TouchableOpacity>
          </View>

          {/* Extra Space at Bottom */}
          <View style={styles.bottomSpace} />
        </ScrollView>
      </ImageBackground>
    </SafeAreaView>
  );
}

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
    fontSize: 24,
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 5,
  },
  instructionsText: {
    fontSize: 14,
    color: '#34495e',
    textAlign: 'center',
  },
  explanationBox: {
    backgroundColor: 'rgba(200, 245, 71, 0.2)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: 'rgba(200, 245, 71, 0.5)',
  },
  explanationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'right',
  },
  explanationText: {
    fontSize: 14,
    color: '#34495e',
    textAlign: 'right',
    lineHeight: 20,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  shapeCard: {
    width: (width - 40) / 3, // 3 columns with padding
    height: (width - 40) / 3,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  fullLetter: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    marginBottom: 2,
  },
  shapeText: {
    fontSize: 22,
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
    marginBottom: 2,
  },
  letterName: {
    fontSize: 12,
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  exampleText: {
    fontSize: 10,
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
    marginTop: 2,
  },
  notesContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
    textAlign: 'right',
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  noteBullet: {
    fontSize: 16,
    color: '#C8F547',
    marginRight: 10,
    marginTop: 2,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: '#34495e',
    textAlign: 'right',
    lineHeight: 18,
  },
  tipsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
    textAlign: 'right',
  },
  tip: {
    fontSize: 13,
    color: '#34495e',
    marginBottom: 6,
    textAlign: 'right',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 20,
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
});