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
  FlatList,
} from 'react-native';
import { urduWords } from '../data/WordsData';

const { width, height } = Dimensions.get('window');

export default function WordsScreen({ navigation, route }) {
  const { userName } = route.params || {};

  const handleBack = () => {
    navigation.goBack();
  };

  const handleHome = () => {
    navigation.navigate('Selection');
  };

  const handleWordSelect = (word) => {
    // Navigate to word tracing screen
    navigation.navigate('WordTracing', { 
      wordData: word,
      userName: userName || 'مہمان'
    });
  };

  // Function to get color based on difficulty level
  const getDifficultyColor = (level) => {
    switch(level) {
      case 'آسان': return '#4CAF50';
      case 'درمیانی': return '#FF9800';
      case 'مشکل': return '#F44336';
      default: return '#9C27B0';
    }
  };

  const renderWordItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.wordCard, { backgroundColor: item.color }]}
      onPress={() => handleWordSelect(item)}
      activeOpacity={0.7}
    >
      <Text style={styles.wordText}>{item.word}</Text>
      <Text style={styles.meaningText}>{item.meaning}</Text>
      <View style={styles.wordDetails}>
        <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(item.level) }]}>
          <Text style={styles.difficultyText}>{item.level}</Text>
        </View>
        <Text style={styles.categoryText}>{item.category}</Text>
      </View>
      <Text style={styles.lettersText}>{item.letters}</Text>
    </TouchableOpacity>
  );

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
            <Text style={styles.headerTitle}>الفاظ</Text>
            <Text style={styles.headerSubtitle}>
              {userName ? `${userName} صاحب/صاحبہ` : 'مہمان صارف'}
            </Text>
          </View>
          <TouchableOpacity style={styles.homeButton} onPress={handleHome}>
            <Text style={styles.homeText}>🏠</Text>
          </TouchableOpacity>
        </View>

        {/* Main Content */}
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>
              اُردو الفاظ کی مشق
            </Text>
            <Text style={styles.instructionsText}>
              کسی بھی لفظ پر کلک کریں اور مشق شروع کریں
            </Text>
          </View>

          {/* Filter/Sort Info */}
          <View style={styles.filterContainer}>
            <View style={styles.filterItem}>
              <View style={[styles.filterDot, { backgroundColor: '#4CAF50' }]} />
              <Text style={styles.filterText}>آسان</Text>
            </View>
            <View style={styles.filterItem}>
              <View style={[styles.filterDot, { backgroundColor: '#FF9800' }]} />
              <Text style={styles.filterText}>درمیانی</Text>
            </View>
            <View style={styles.filterItem}>
              <View style={[styles.filterDot, { backgroundColor: '#F44336' }]} />
              <Text style={styles.filterText}>مشکل</Text>
            </View>
          </View>

          {/* Words Grid */}
          <FlatList
            data={urduWords}
            renderItem={renderWordItem}
            keyExtractor={(item) => item.id.toString()}
            numColumns={2}
            scrollEnabled={false}
            contentContainerStyle={styles.wordsGrid}
            columnWrapperStyle={styles.columnWrapper}
          />

          {/* Learning Tips */}
          <View style={styles.tipsContainer}>
            <Text style={styles.tipsTitle}>الفاظ سیکھنے کے طریقے:</Text>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tip}>لفظ کو صحیح طریقے سے پڑھیں</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tip}>لفظ کا مطلب سمجھیں</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tip}>لفظ کو 5 بار لکھیں</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tip}>لفظ کو جملے میں استعمال کریں</Text>
            </View>
          </View>

          {/* Practice Tips */}
          <View style={styles.tipsContainer}>
            <Text style={styles.tipsTitle}>مشق کے لیے تجاویز:</Text>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tip}>آسان الفاظ سے شروع کریں</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tip}>ہر لفظ کو 5 بار لکھیں</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tip}>لفظ کے معنی یاد کریں</Text>
            </View>
            <View style={styles.tipItem}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tip}>درستگی پر توجہ دیں، رفتار پر نہیں</Text>
            </View>
          </View>

          {/* Stats Summary */}
          <View style={styles.statsContainer}>
            <Text style={styles.statsTitle}>الفاظ کا خلاصہ:</Text>
            <View style={styles.statsRow}>
              <Text style={styles.statsLabel}>کل الفاظ:</Text>
              <Text style={styles.statsValue}>{urduWords.length}</Text>
            </View>
            <View style={styles.statsRow}>
              <Text style={styles.statsLabel}>آسان:</Text>
              <Text style={styles.statsValue}>{urduWords.filter(w => w.level === 'آسان').length}</Text>
            </View>
            <View style={styles.statsRow}>
              <Text style={styles.statsLabel}>درمیانی:</Text>
              <Text style={styles.statsValue}>{urduWords.filter(w => w.level === 'درمیانی').length}</Text>
            </View>
            <View style={styles.statsRow}>
              <Text style={styles.statsLabel}>مشکل:</Text>
              <Text style={styles.statsValue}>{urduWords.filter(w => w.level === 'مشکل').length}</Text>
            </View>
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
            <TouchableOpacity style={styles.navButton} onPress={() => navigation.navigate('Alphabet')}>
              <Text style={styles.navIcon}>🔤</Text>
              <Text style={styles.navText}>حروف</Text>
            </TouchableOpacity>
          </View>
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
    paddingBottom: 30,
  },
  instructionsContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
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
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 15,
  },
  filterItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 6,
  },
  filterText: {
    fontSize: 12,
    color: '#2c3e50',
  },
  wordsGrid: {
    paddingBottom: 20,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  wordCard: {
    width: (width - 45) / 2,
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 4,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  wordText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    marginBottom: 4,
  },
  meaningText: {
    fontSize: 14,
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
    marginBottom: 8,
    fontWeight: '600',
  },
  wordDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 6,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  difficultyText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
  },
  categoryText: {
    fontSize: 10,
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
  },
  lettersText: {
    fontSize: 10,
    color: '#fff',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 1,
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
  tipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  tipBullet: {
    fontSize: 16,
    color: '#C8F547',
    marginRight: 8,
  },
  tip: {
    flex: 1,
    fontSize: 13,
    color: '#34495e',
    textAlign: 'right',
  },
  statsContainer: {
    backgroundColor: 'rgba(200, 245, 71, 0.2)',
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(200, 245, 71, 0.5)',
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
    textAlign: 'right',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  statsLabel: {
    fontSize: 13,
    color: '#34495e',
  },
  statsValue: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 25,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 10,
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
});