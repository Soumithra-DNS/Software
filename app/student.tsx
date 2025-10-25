import { useFonts } from 'expo-font';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

export default function EnterPinScreen() {
  const [pin, setPin] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    'Fruktur': require('../assets/fonts/Fruktur.ttf'),
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#56e0e0" />
      </View>
    );
  }

  const handleStart = async () => {
    const trimmed = pin.trim();
    if (!trimmed) {
      Alert.alert('Please enter a pin');
      return;
    }

    setIsLoading(true);

    try {
      console.log('handleStart: searching pin=', trimmed);

      // Fetch session data including start_time
      const { data, error } = await supabase
        .from('live_sessions')
        .select('*')
        .eq('code', trimmed);

      console.log('Supabase response:', { data, error });

      if (error) {
        Alert.alert('Error', error.message);
        return;
      }

      if (!data || data.length === 0) {
        Alert.alert('Invalid PIN', 'No session found with this PIN');
        return;
      }

      const session = data[0];
      
      // TIME VALIDATION CHECK
      const currentTime = new Date();
      const sessionStartTime = new Date(session.start_time);
      
      // Check if exam hasn't started yet
      if (currentTime < sessionStartTime) {
        const timeUntilStart = Math.ceil((sessionStartTime.getTime() - currentTime.getTime()) / (1000 * 60)); // in minutes
        Alert.alert(
          'Exam Has Not Started', 
          `The exam will start in ${timeUntilStart} minutes. Please wait until the scheduled time.`
        );
        return;
      }

      // Check if exam duration has passed (optional)
      if (session.duration_minutes) {
        const sessionEndTime = new Date(sessionStartTime.getTime() + session.duration_minutes * 60000);
        if (currentTime > sessionEndTime) {
          Alert.alert('Exam Ended', 'The exam time has already ended.');
          return;
        }
      }

      // If all validations pass, navigate to exam screen
      router.push({ 
        pathname: '/examScreen', 
        params: { 
          pin, 
          sessionId: session.id,
          questionSetId: session.question_set_id,
          studentName: name,
        } 
      });
    } catch (err) {
      console.error('Unexpected error in handleStart', err);
      Alert.alert('Unexpected error', String(err));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Spark</Text>

      <View style={styles.body}>
        <TextInput
          style={styles.input}
          placeholder="Enter Your Name"
          placeholderTextColor="#888"
          value={name}
          onChangeText={setName}
          editable={!isLoading}
        />
        <TextInput
          style={styles.input}
          placeholder="Enter Your Pin"
          placeholderTextColor="#888"
          value={pin}
          onChangeText={setPin}
          keyboardType="numeric"
          editable={!isLoading}
        />

        <TouchableOpacity 
          style={styles.startButton} 
          onPress={handleStart} 
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="black" />
          ) : (
            <Text style={styles.startText}>Start</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#56e0e0',
    alignItems: 'center',
    paddingTop: 80,
  },
  heading: {
    fontSize: 72,
    fontFamily: 'Fruktur',
  },
  body: {
    marginTop: 150,
    width: '90%',
    alignItems: 'center',
  },
  input: {
    width: '100%',
    backgroundColor: 'white',
    borderRadius: 8,
    paddingVertical: 20,
    paddingHorizontal: 16,
    fontSize: 18,
    marginBottom: 20,
    color: 'black',
    direction: 'ltr',
    writingDirection: 'ltr' 
  },
  startButton: {
    backgroundColor: 'white',
    paddingVertical: 12,
    paddingHorizontal: 40,
    borderRadius: 6,
    minWidth: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'black',
    fontFamily: 'Fruktur',
  },
});