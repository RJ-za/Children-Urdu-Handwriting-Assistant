// import React, { useState } from 'react';
// import {
//   View,
//   Image,
//   StyleSheet,
//   Dimensions,
//   SafeAreaView,
//   StatusBar,
//   TouchableOpacity,
//   Text,
//   TextInput,
//   Alert,
//   FlatList,
// } from 'react-native';

// const { width, height } = Dimensions.get('window');

// /* ================= HOME SCREEN ================= */
// const HomeScreen = ({ onNext }) => (
//   <SafeAreaView style={styles.container}>
//     <StatusBar barStyle="dark-content" />
//     <TouchableOpacity style={styles.fullScreen} onPress={onNext} activeOpacity={1}>
//       <Image
//         source={require('./src/assets/image/image.png')}
//         style={styles.backgroundImage}
//       />
//       <View style={styles.center}>
//         <Image
//           source={require('./src/assets/image/logo.png')}
//           style={styles.logo}
//         />
//       </View>
//     </TouchableOpacity>
//   </SafeAreaView>
// );

// /* ================= MENU SCREEN ================= */
// const MenuScreen = ({ onLogin, onBack }) => (
//   <SafeAreaView style={styles.container}>
//     <StatusBar barStyle="dark-content" />
//     <Image
//       source={require('./src/assets/image/image.png')}
//       style={styles.backgroundImage}
//     />

//     <View style={styles.backButtonContainer}>
//       <TouchableOpacity style={styles.backButton} onPress={onBack}>
//         <Text style={styles.backText}>← واپس</Text>
//       </TouchableOpacity>
//     </View>

//     <View style={styles.center}>
//       <Image
//         source={require('./src/assets/image/logo.png')}
//         style={styles.logo}
//       />

//       <TouchableOpacity style={styles.button} onPress={onLogin}>
//         <Text style={styles.buttonText}>لاگ ان کریں</Text>
//       </TouchableOpacity>

//       <TouchableOpacity style={styles.button}>
//         <Text style={styles.buttonText}>سائن اپ کریں</Text>
//       </TouchableOpacity>
//     </View>
//   </SafeAreaView>
// );

// /* ================= LOGIN SCREEN ================= */
// const LoginScreen = ({ onBack, onLoginSuccess }) => {
//   const [email, setEmail] = useState('');
//   const [password, setPassword] = useState('');

//   const handleLogin = () => {
//     if (email === 'test@gmail.com' && password === '123456') {
//       Alert.alert('کامیابی', 'لاگ ان کامیاب');
//       onLoginSuccess();
//     } else {
//       Alert.alert('خطا', 'غلط ای میل یا پاس ورڈ');
//     }
//   };

//   return (
//     <SafeAreaView style={styles.container}>
//       <StatusBar barStyle="dark-content" />
//       <Image
//         source={require('./src/assets/image/image.png')}
//         style={styles.backgroundImage}
//       />

//       <View style={styles.backButtonContainer}>
//         <TouchableOpacity style={styles.backButton} onPress={onBack}>
//           <Text style={styles.backText}>← واپس</Text>
//         </TouchableOpacity>
//       </View>

//       <View style={styles.center}>
//         <TextInput
//           placeholder="ای میل"
//           style={styles.input}
//           value={email}
//           onChangeText={setEmail}
//         />
//         <TextInput
//           placeholder="پاس ورڈ"
//           secureTextEntry
//           style={styles.input}
//           value={password}
//           onChangeText={setPassword}
//         />

//         <TouchableOpacity style={styles.button} onPress={handleLogin}>
//           <Text style={styles.buttonText}>لاگ ان</Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// /* ================= HANDWRITING PRACTICE SCREEN ================= */
// const HandwritingPracticeScreen = ({ onBack, onBasicsPress }) => (
//   <SafeAreaView style={styles.practiceContainer}>
//     <StatusBar barStyle="dark-content" />

//     <Image
//       source={require('./src/assets/image/image.png')}
//       style={styles.backgroundImage}
//     />

//     <View style={styles.backButtonContainer}>
//       <TouchableOpacity style={styles.backButton} onPress={onBack}>
//         <Text style={styles.backText}>← واپس</Text>
//       </TouchableOpacity>
//     </View>

//     <View style={styles.practiceContentContainer}>
//       <View style={styles.titleBanner}>
//         <Text style={styles.titleText}>ہینڈ رائٹنگ پریکٹس</Text>
//       </View>

//       <TouchableOpacity style={styles.practiceButton} onPress={onBasicsPress}>
//         <Text style={styles.practiceButtonText}>ا، ب، ے</Text>
//       </TouchableOpacity>

//       <TouchableOpacity style={styles.practiceButton}>
//         <Text style={styles.practiceButtonText}>آدھی اشکال</Text>
//       </TouchableOpacity>

//       <TouchableOpacity style={styles.practiceButton}>
//         <Text style={styles.practiceButtonText}>بڑے حروف</Text>
//       </TouchableOpacity>

//       <TouchableOpacity style={styles.practiceButton}>
//         <Text style={styles.practiceButtonText}>الفاظ</Text>
//       </TouchableOpacity>
//     </View>
//   </SafeAreaView>
// );

// /* ================= URDU ALPHABET SCREEN ================= */
// const UrduAlphabetScreen = ({ onBack, onHomePress }) => {
//   const letters = ['ا','ب','پ','ت','ٹ','ث','ج','چ','ح','خ','د','ڈ'];

//   return (
//     <SafeAreaView style={styles.alphabetContainer}>
//       <StatusBar barStyle="dark-content" />

//       <Image
//         source={require('./src/assets/image/image.png')}
//         style={styles.backgroundImage}
//       />

//       <View style={styles.backButtonContainer}>
//         <TouchableOpacity style={styles.backButton} onPress={onBack}>
//           <Text style={styles.backText}>← واپس</Text>
//         </TouchableOpacity>
//       </View>

//       <FlatList
//         data={letters}
//         keyExtractor={(item, index) => index.toString()}
//         numColumns={6}
//         renderItem={({ item }) => (
//           <View style={styles.letterCard}>
//             <Text style={styles.letterText}>{item}</Text>
//           </View>
//         )}
//       />

//       <View style={styles.bottomNav}>
//         <TouchableOpacity style={styles.navButton} onPress={onHomePress}>
//           <Text style={styles.navIcon}>🏠</Text>
//         </TouchableOpacity>
//       </View>
//     </SafeAreaView>
//   );
// };

// /* ================= APP ================= */
// export default function App() {
//   const [screen, setScreen] = useState('home');

//   if (screen === 'menu')
//     return <MenuScreen onLogin={() => setScreen('login')} onBack={() => setScreen('home')} />;

//   if (screen === 'login')
//     return <LoginScreen onBack={() => setScreen('menu')} onLoginSuccess={() => setScreen('handwriting')} />;

//   if (screen === 'handwriting')
//     return <HandwritingPracticeScreen onBack={() => setScreen('menu')} onBasicsPress={() => setScreen('alphabet')} />;

//   if (screen === 'alphabet')
//     return <UrduAlphabetScreen onBack={() => setScreen('handwriting')} onHomePress={() => setScreen('home')} />;

//   return <HomeScreen onNext={() => setScreen('menu')} />;
// }

// /* ================= STYLES ================= */
// const styles = StyleSheet.create({
//   container: { flex: 1 },
//   backgroundImage: { position: 'absolute', width, height },
//   center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   logo: { width: width * 0.6, height: width * 0.6 },
//   button: { backgroundColor: '#C8F547', padding: 15, borderRadius: 25, marginTop: 10 },
//   buttonText: { fontSize: 20, fontWeight: 'bold' },
//   input: { width: width * 0.7, backgroundColor: '#fff', padding: 15, borderRadius: 15, marginBottom: 10 },
//   backButtonContainer: { position: 'absolute', top: 50, left: 20 },
//   backButton: { backgroundColor: '#fff', padding: 10, borderRadius: 20 },
//   backText: { fontSize: 18 },
//   fullScreen: { flex: 1 },

//   practiceContainer: { flex: 1 },
//   practiceContentContainer: { flex: 1, alignItems: 'center', marginTop: 80 },
//   titleBanner: { backgroundColor: '#C8F547', padding: 20, borderRadius: 30, marginBottom: 20 },
//   titleText: { fontSize: 28, fontWeight: 'bold' },
//   practiceButton: { backgroundColor: '#C8F547', padding: 16, borderRadius: 25, marginBottom: 15 },
//   practiceButtonText: { fontSize: 22, fontWeight: 'bold' },

//   alphabetContainer: { flex: 1 },
//   letterCard: { width: 50, height: 50, backgroundColor: '#4CAF50', margin: 5, justifyContent: 'center', alignItems: 'center', borderRadius: 10 },
//   letterText: { color: '#fff', fontSize: 22 },

//   bottomNav: { position: 'absolute', bottom: 20, alignSelf: 'center' },
//   navButton: { backgroundColor: '#000', padding: 15, borderRadius: 15 },
//   navIcon: { fontSize: 24, color: '#fff' },
// });
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';

// Import all screens
import HomeScreen from './src/screens/HomeScreen';
import ModeSelectionScreen from './src/screens/ModeSelectionScreen';
import LoginScreen from './src/screens/LoginScreen';
import LetterGrid from './src/screens/LetterGrid';
import SignupScreen from './src/screens/SignupScreen';
import MenuScreen from './src/screens/MenuScreen';

import SelectionScreen from './src/screens/SelectionScreen';
import HalfLetterGrid from './src/screens/HalfLetterGrid';
import HalfLetterTracingScreen from './src/screens/HalfLetterTracingScreen';
import LetterTracingScreen from './src/screens/LetterTracingScreen';

import JoinLetterGrid from './src/screens/JoinLetterGrid';
import JoinLetterTracingScreen from './src/screens/JoinLetterTracingScreen';
import WordsGrid from './src/screens/WordsGrid';
import WordsTracingScreen from './src/screens/WordsTracingScreen';

import FreeWritingScreen from './src/screens/FreeWritingScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ChildManagementScreen from './src/screens/ChildManagementScreen';

import MistakesScreen from './src/screens/Mistakesscreen';
import ProgressScreen from './src/screens/Progressscreen';
import HintFreeCanvasScreen from './src/screens/HintFreeCanvasScreen';


const Stack = createStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerShown: false,
          gestureEnabled: true,
        }}
      >
        {/* Auth Screens */}
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="ModeSelection" component={ModeSelectionScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="Profile" component={ProfileScreen} />
        <Stack.Screen name="Menu" component={MenuScreen} />
          <Stack.Screen name="JoinLetterGrid" component={JoinLetterGrid} />
           <Stack.Screen name="JoinLetterTracing" component={JoinLetterTracingScreen} />
        <Stack.Screen name="WordsGrid" component={WordsGrid} />
        <Stack.Screen name="WordsTracing" component={WordsTracingScreen} />
        
        <Stack.Screen name="LetterGrid" component={LetterGrid} />

        {/* Main Learning Flow */}
        <Stack.Screen name="Selection" component={SelectionScreen} />
        
        <Stack.Screen name="LetterTracing" component={LetterTracingScreen} />
        
        
        
        <Stack.Screen name="FreeWriting" component={FreeWritingScreen} />

        {/* Child Management */}
        <Stack.Screen name="ChildManagement" component={ChildManagementScreen} />
<Stack.Screen name="HalfLetterGrid" component={HalfLetterGrid} />
<Stack.Screen name="HalfLetterTracing" component={HalfLetterTracingScreen} />
        {/* Mistakes & Progress */}
        <Stack.Screen name="Mistakes" component={MistakesScreen} />
        <Stack.Screen name="Progress" component={ProgressScreen} />
          <Stack.Screen name="HintFreeCanvas" component={HintFreeCanvasScreen} />
        {/* Letter Grid (Lesson Exercises) */}
        
      </Stack.Navigator>
    </NavigationContainer>
  );
}
