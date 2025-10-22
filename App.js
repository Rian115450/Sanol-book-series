import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Button, Alert, FlatList, Pressable, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { WebView } from 'react-native-webview';
import * as SplashScreen from 'expo-splash-screen';

// Prevent auto-hide splash until ready
SplashScreen.preventAutoHideAsync();

WebBrowser.maybeCompleteAuthSession();

export default function App() {
  const [accessToken, setAccessToken] = useState(null);
  const [coins, setCoins] = useState(0);
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [currentScreen, setCurrentScreen] = useState('home'); // 'home', 'books', 'shop', 'webview'
  const [bookData, setBookData] = useState([]); // For book viewer
  const [appIsReady, setAppIsReady] = useState(false);

  // Google Auth config - Replace with your Client IDs from Google Cloud Console
  const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: 'YOUR_GOOGLE_EXPO_CLIENT_ID.apps.googleusercontent.com',
    androidClientId: 'YOUR_GOOGLE_ANDROID_CLIENT_ID.apps.googleusercontent.com',
    iosClientId: 'YOUR_GOOGLE_IOS_CLIENT_ID.apps.googleusercontent.com',
    scopes: ['profile', 'email'],
  });

  useEffect(() => {
    async function prepare() {
      try {
        await new Promise(resolve => setTimeout(resolve, 2000)); // Simulate loading
        await loadCoins();
        setBookData([
          { id: 1, title: 'Creative Universe Book 1', price: 10, description: 'Sample book' },
          { id: 2, title: 'SANOL Guide', price: 20, description: 'Discount eligible' },
        ]);
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
        await SplashScreen.hideAsync();
      }
    }
    prepare();
  }, []);

  useEffect(() => {
    if (response?.type === 'success') {
      setAccessToken(response.params.access_token);
      setIsSignedIn(true);
      Alert.alert('Success', 'Welcome to SANOL!');
      loadCoins();
    } else if (response?.type === 'error') {
      Alert.alert('Error', 'Google Login Failed');
    }
  }, [response]);

  const loadCoins = async () => {
    try {
      const stored = await AsyncStorage.getItem('sanolCoins');
      if (stored !== null) setCoins(parseInt(stored));
    } catch (e) {
      console.error('Load coins error:', e);
    }
  };

  const saveCoins = async (value) => {
    try {
      await AsyncStorage.setItem('sanolCoins', value.toString());
      setCoins(value);
    } catch (e) {
      console.error('Save coins error:', e);
    }
  };

  const addCoins = () => {
    const newCoins = coins + 50;
    saveCoins(newCoins);
    Alert.alert('Coins Added', `Balance: ${newCoins}`);
  };

  const buyBook = (book) => {
    if (coins >= book.price) {
      const newCoins = coins - book.price;
      saveCoins(newCoins);
      Alert.alert('Purchase Success', `Bought: ${book.title}\nEmail receipt sent!`);
    } else {
      Alert.alert('Insufficient Coins', `Need ${book.price - coins} more coins.`);
    }
  };

  const emailShop = () => {
    Alert.alert('Email Shop', 'Contact: shop@sanol.app for custom orders.');
  };

  const signInWithGoogle = () => promptAsync();

  const signOut = () => {
    setAccessToken(null);
    setIsSignedIn(false);
    Alert.alert('Signed Out', 'See you soon!');
  };

  if (!appIsReady) return null;

  const renderHome = () => (
    <View style={styles.screen}>
      <Text style={styles.title}>SANOL App</Text>
      <Text style={styles.subtitle}>Creative Universe</Text>
      {!isSignedIn ? (
        <Pressable style={styles.button} onPress={signInWithGoogle} disabled={!request}>
          <Text style={styles.buttonText}>Sign in with Google</Text>
        </Pressable>
      ) : (
        <View style={styles.signedIn}>
          <Text style={styles.info}>Coins: {coins}</Text>
          <Pressable style={styles.button} onPress={addCoins}>
            <Text style={styles.buttonText}>Earn Coins</Text>
          </Pressable>
          <Pressable style={styles.button} onPress={() => setCurrentScreen('books')}>
            <Text style={styles.buttonText}>Book Viewer</Text>
          </Pressable>
          <Pressable style={styles.button} onPress={emailShop}>
            <Text style={styles.buttonText}>Email Shop</Text>
          </Pressable>
          <Pressable style={styles.button} onPress={() => setCurrentScreen('webview')}>
            <Text style={styles.buttonText}>WebView Tab</Text>
          </Pressable>
          <Pressable style={[styles.button, styles.signOut]} onPress={signOut}>
            <Text style={styles.buttonText}>Sign Out</Text>
          </Pressable>
        </View>
      )}
    </View>
  );

  const renderBooks = () => (
    <View style={styles.screen}>
      <Text style={styles.title}>Book Viewer</Text>
      <FlatList
        data={bookData}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.bookItem}>
            <Text style={styles.bookTitle}>{item.title}</Text>
            <Text>{item.description} - {item.price} Coins</Text>
            <Pressable style={styles.buyButton} onPress={() => buyBook(item)}>
              <Text style={styles.buttonText}>Buy</Text>
            </Pressable>
          </View>
        )}
      />
      <Pressable style={styles.homeButton} onPress={() => setCurrentScreen('home')}>
        <Image source={require('./assets/home-icon.png')} style={styles.homeIcon} />
      </Pressable>
    </View>
  );

  const renderWebView = () => (
    <View style={styles.screen}>
      <Text style={styles.title}>WebView Tab</Text>
      <WebView source={{ uri: 'https://sanol.app' }} style={styles.webview} />
      <Pressable style={styles.homeButton} onPress={() => setCurrentScreen('home')}>
        <Image source={require('./assets/home-icon.png')} style={styles.homeIcon} />
      </Pressable>
    </View>
  );

  return (
    <View style={styles.container}>
      {currentScreen === 'home' && renderHome()}
      {currentScreen === 'books' && renderBooks()}
      {currentScreen === 'webview' && renderWebView()}
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 10 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 30 },
  info: { fontSize: 20, marginBottom: 20 },
  signedIn: { alignItems: 'center' },
  button: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 8,
    marginVertical: 10,
    minWidth: 200,
  },
  signOut: { backgroundColor: '#FF3B30' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', textAlign: 'center' },
  bookItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee', width: '100%', marginBottom: 10 },
  bookTitle: { fontSize: 18, fontWeight: 'bold' },
  buyButton: { backgroundColor: '#34C759', padding: 8, borderRadius: 5, marginTop: 5, alignSelf: 'flex-start' },
  webview: { flex: 1, width: '100%', marginTop: 10 },
  homeButton: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    padding: 10,
    backgroundColor: '#007AFF',
    borderRadius: 50,
  },
  homeIcon: {
    width: 40,
    height: 40,
    resizeMode: 'contain',
  },
});