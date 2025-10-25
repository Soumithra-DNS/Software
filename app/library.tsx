import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../lib/supabase';

type QuestionSet = {
  id: number;
  subject: string;
  topic: string;
  created_at: string;
};

export default function ViewQuestionSets() {
  const [questionSets, setQuestionSets] = useState<QuestionSet[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const router = useRouter();

  useEffect(() => {
    fetchQuestionSets();
  }, []);

  const fetchQuestionSets = async () => {
    setLoading(true);
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('question_sets')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setQuestionSets(data);
    } catch (err: any) {
      console.log('Fetch error:', err.message);
      Alert.alert('Error', 'Failed to load your question sets.');
    } finally {
      setLoading(false);
    }
  };

  const handlePress = async (set: QuestionSet) => {
	try {
		const { data: questions, error } = await supabase
		.from('questions')
		.select('*')
		.eq('question_set_id', set.id);

		if (error) throw error;

		if (!questions.length) {
		Alert.alert('No Questions', 'This set has no questions yet.');
		} else {
			router.push({
				pathname: '/viewQuestion',
				params: {
					subject: set.subject,
					topic: set.topic,
					question_set_id: set.id.toString(),
				},
			});
		}
	} catch (err: any) {
		console.error('Fetch error:', err.message);
		Alert.alert('Error', 'Failed to fetch questions.');
	}
	};

  const renderItem = ({ item }: { item: QuestionSet }) => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <TouchableOpacity onPress={() => handlePress(item)} style={styles.subjectTouchable}>
        <Text style={styles.title}>{item.subject}</Text>
        <Text style={styles.subtitle}>{item.topic}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push({
        pathname: '/editQuestion',
        params: {
          question_set_id: item.id,
          subject: item.subject,
          topic: item.topic,
        },
      })}>
        <Feather name="edit" size={20} color="#000000" />
      </TouchableOpacity>
    </View>

    <Text style={styles.date}>{new Date(item.created_at).toLocaleString()}</Text>
  </View>
);


  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Your Question Sets</Text>

      {loading ? (
        <ActivityIndicator size="large" color="white" />
      ) : questionSets.length === 0 ? (
        <Text style={{ color: 'white', textAlign: 'center', marginTop: 20 }}>No question sets found.</Text>
      ) : (
        <FlatList
          data={questionSets}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FF4136',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  heading: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 20,
    textAlign: 'center',
  },
  list: {
    paddingBottom: 40,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  subjectTouchable: {
    alignSelf: 'flex-start',
    borderRadius: 6,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000000',
  },
  subtitle: {
    fontSize: 16,
    color: '#000',
  },
  date: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
