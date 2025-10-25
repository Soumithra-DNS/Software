import DateTimePicker from "@react-native-community/datetimepicker";
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

export default function SignUpLoginScreen() {
	const router = useRouter();
  const [activeTab, setActiveTab] = useState<'signup' | 'login'>('login');
  const [isLogin, setIsLogin] = useState(true);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    dob: new Date(),
    password: '',
    confirmPassword: '',
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [securePassword, setSecurePassword] = useState(true);

  const handleChange = (key: string, value: string | Date) => {
    setForm({ ...form, [key]: value });
  };

  const handleSignUp = async () => {
    if (!form.email || !form.password || form.password !== form.confirmPassword) {
      Alert.alert('Error', 'Please fill all fields correctly.');
      return;
    }

    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          first_name: form.firstName,
          last_name: form.lastName,
          dob: form.dob.toISOString(),
        },
      },
    });

    if (error) Alert.alert('Signup Failed', error.message);
    else Alert.alert('Account Created Successfully', 'Check your email for verification.');
  };

  const handleLogin = async () => {
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    });

    if (error) Alert.alert('Login Failed', error.message);
    else{
		Alert.alert('Login Successfull', 'You are now logged in.');
		router.replace('/teacherDashboard');
	}
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
         <Text style={styles.heading}>
            {isLogin ? 'Welcome Back' : 'Get Started Now'}
         </Text>
         <Text style={styles.subtext}>
            {isLogin ? 'Time to take exam' : 'Create an account to explore the fun of exam'}
          </Text>

        <View style={styles.tabRow}>
			<TouchableOpacity
            style={[styles.tab, activeTab === 'login' && styles.tabActive]}
            onPress={() => {
                setActiveTab('login');
                setIsLogin(true);
            }}
          >
            <Text style = {{fontWeight: 'bold'}}>Login</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'signup' && styles.tabActive]}
            onPress={() => {
                setActiveTab('signup');
                setIsLogin(false);
            }}
          >
            <Text style = {{fontWeight: 'bold'}}>Sign Up</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'signup' && (
          <>
            <View style={styles.row}>
              <TextInput
                style={styles.inputHalf}
                placeholder="First Name"
                value={form.firstName}
                onChangeText={(val) => handleChange('firstName', val)}
              />
              <TextInput
                style={styles.inputHalf}
                placeholder="Last Name"
                value={form.lastName}
                onChangeText={(val) => handleChange('lastName', val)}
              />
            </View>
            <TextInput
              style={styles.input}
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={form.email}
              onChangeText={(val) => handleChange('email', val)}
            />
            <TouchableOpacity onPress={() => setShowDatePicker(true)}>
              <TextInput
                style={styles.input}
                placeholder="Date of Birth"
                editable={false}
                value={form.dob.toDateString()}
              />
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                mode="date"
                value={form.dob}
                onChange={(event, date) => {
                  setShowDatePicker(false);
                  if (date) handleChange('dob', date);
                }}
              />
            )}
            <TextInput
              style={styles.input}
              placeholder="Password"
              secureTextEntry={securePassword}
              value={form.password}
              onChangeText={(val) => handleChange('password', val)}
            />
            <TextInput
              style={styles.input}
              placeholder="Re-type Password"
              secureTextEntry={securePassword}
              value={form.confirmPassword}
              onChangeText={(val) => handleChange('confirmPassword', val)}
            />
            <TouchableOpacity style={styles.button} onPress={handleSignUp}>
              <Text style={styles.buttonText}>Sign Up</Text>
            </TouchableOpacity>
          </>
        )}

        {activeTab === 'login' && (
          <>
            <TextInput
              style={styles.input}
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={form.email}
              onChangeText={(val) => handleChange('email', val)}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              secureTextEntry
              value={form.password}
              onChangeText={(val) => handleChange('password', val)}
            />
            <TouchableOpacity style={styles.button} onPress={handleLogin}>
              <Text style={styles.buttonText}>Login</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 30,
    backgroundColor: '#FF4136',
  },
  scroll: {
    padding: 24,
    paddingTop: 60,
  },
  heading: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'center',
    marginBottom: 8,
    fontFamily: 'Fruktur'
  },
  subtext: {
    textAlign: 'center',
    color: '#000',
    marginBottom: 24,
//     fontWeight: 'bold'
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: '#f88',
    borderRadius: 30,
    marginBottom: 20,
    overflow: 'hidden',
  },
  tab: {
    flex: 1,
    padding: 12,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: '#fff',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  input: {
    backgroundColor: '#FFB6B6',
    padding: 12,
    borderRadius: 10,
    marginVertical: 6,
  },
  inputHalf: {
    backgroundColor: '#FFB6B6',
    padding: 12,
    borderRadius: 10,
    marginVertical: 6,
    width: '48%',
  },
  button: {
    backgroundColor: '#000',
    padding: 14,
    borderRadius: 10,
    marginTop: 20,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
