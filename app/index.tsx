import AntDesign from "@expo/vector-icons/AntDesign";
import { useFonts } from 'expo-font';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import 'react-native-url-polyfill/auto';
import { supabase } from '../lib/supabase';


const WelcomeScreen = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const positionAnim = useRef(new Animated.Value(0)).current;
  const radioFadeAnim = useRef(new Animated.Value(0)).current;
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
      const checkSession = async () => {
        const { data, error } = await supabase.auth.getSession();
        if (data.session) {
          setLoggedIn(true);
        }
        else setLoggedIn(false);
      };
      checkSession();
    },[]);

  const [selected, setSelected] = useState<'Teacher' | 'Student' | null>(null);

  const [fontsLoaded] = useFonts({
    'Fruktur': require('../assets/fonts/Fruktur.ttf')
  });

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1500,
      useNativeDriver: true,
    }).start(() => {
      Animated.timing(positionAnim, {
        toValue: -150,
        duration: 1000,
        useNativeDriver: true,
      }).start(() => {
        Animated.timing(radioFadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }).start();
      });
    });
  }, []);

  const getRole = () => {
    if (!selected) {
      alert('Please select a role.');
      return;
    }

    if (selected === 'Teacher') {
      if(loggedIn){
          router.push('/teacherDashboard');
      }
      else{
          router.push('/entry');
      }
    } else {
      router.push('/student');
    }
  };

  if (!fontsLoaded) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#FF4136" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Animated.Text
        style={[
          styles.title,
          {
            opacity: fadeAnim,
            transform: [{ translateY: positionAnim }],
          },
        ]}
      >
        Welcome To
      </Animated.Text>
      <Animated.Text
        style={[
          styles.title,
          styles.specialtitle,
          {
            opacity: fadeAnim,
            transform: [{ translateY: positionAnim }],
          },
        ]}
      >
        Spark
      </Animated.Text>
      <Animated.Text style={[styles.paragraph, { opacity: radioFadeAnim }]}>
        Play as a
      </Animated.Text>
      <Animated.View style={{ opacity: radioFadeAnim }}>
        {['Teacher', 'Student'].map((option) => (
          <TouchableOpacity
            key={option}
            style={styles.radioButton}
            onPress={() => setSelected(option as 'Teacher' | 'Student')}
          >
            <View style={[styles.circle, selected === option && styles.circleSelected]} />
            <Text style={styles.label}>{option}</Text>
            {/* <Text style={styles.label}>{loggedIn}</Text> */}
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.all} activeOpacity={0.8} onPress={getRole}>
          <View style={styles.button}>
            <Text style={styles.buttontext}>Proceed  </Text>
            <AntDesign name="right-circle" size={24} color="white" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

export default WelcomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    paddingTop: 60
  },
  title: {
    fontSize: 40,
    fontFamily: 'Fruktur'
  },
  specialtitle: {
    fontSize: 80,
    fontFamily: 'Fruktur',
    color: "#FF4136"
  },
  paragraph: {
    fontSize: 30,
    left: -50,
    marginBottom: 10
  },
  radioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
  },
  circle: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#FF4136',
    marginRight: 10,
  },
  circleSelected: {
    backgroundColor: '#FF4136',
  },
  label: {
    fontSize: 20,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
  },
  buttontext: {
    color: "white",
    fontSize: 20,
    marginRight: 6
  },
  all: {
    backgroundColor: "#FF4136",
    marginTop: 50,
    width: 200,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 10
  }
});
