import Constants from 'expo-constants';
import { useFonts } from 'expo-font';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

// Define the structure for a question fetched from the database
interface Question {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  marks: number;
  neg_marks: number;
  image_url: string | null;
  question_set_id: string;
}

// Define the structure for storing student answers
interface Answers {
  [questionId: string]: string;
}

// Define the structure for the results data
interface Results {
  correct: number;
  wrong: number;
  unanswered: number;
  totalMarks: number;
  totalNegativeMarks: number;
  finalScore: number;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Get status bar height for dynamic header padding
const statusBarHeight = Constants.statusBarHeight;

export default function ExamScreen() {
  const { sessionId, questionSetId, studentName } = useLocalSearchParams<{
    sessionId: string;
    questionSetId: string;
    studentName?: string;
  }>();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [userAnswers, setUserAnswers] = useState<Answers>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subjectName, setSubjectName] = useState<string | null>(null);
  const [topicName, setTopicName] = useState<string | null>(null);
  // 💡 CHANGE 1: Initial state is set to 0, will be updated by fetch
  const [timeLeft, setTimeLeft] = useState<number | null>(null); 
  const [timerReady, setTimerReady] = useState(false);

  // Load custom font
  const [fontsLoaded, fontError] = useFonts({
    'Fruktur': require('../assets/fonts/Fruktur.ttf'),
  });

  // 👇 ADDED/MODIFIED: Effect to fetch session duration, start_time and calculate remaining time
  useEffect(() => {
    if (!sessionId) {
      Alert.alert('Error', 'Missing session ID for duration check.');
      // Fallback to a default time if session ID is missing or handle gracefully
      setTimeLeft(300); // 5 minutes default
      setTimerReady(true);
      return;
    }

    const fetchSessionDetails = async () => {
      try {
        // Fetch both duration_minutes and start_time
        const { data, error } = await supabase
          .from('live_sessions')
          .select('duration_minutes, start_time')
          .eq('id', sessionId)
          .single();

        if (error) {
          throw error;
        }

        const duration = data?.duration_minutes;
        const startTimeISO = data?.start_time; // Assuming start_time is stored as ISO string/timestamp

        if (typeof duration !== 'number' || duration <= 0) {
          // Fallback if duration is missing or invalid
          setTimeLeft(30 * 60); // 30 minutes default
          console.warn('Session duration not found or invalid. Using default 30 minutes.');
          setTimerReady(true);
          return;
        }

        const durationSeconds = duration * 60;

        if (startTimeISO) {
          const startTime = new Date(startTimeISO).getTime();
          const currentTime = new Date().getTime(); // Client-side current time
          // To ensure robust time synchronization, ideally fetch server time (Supabase) here, 
          // but we'll use client time for simplicity based on the current setup.
          
          const timeElapsedMs = currentTime - startTime;
          const timeElapsedSeconds = Math.max(0, Math.floor(timeElapsedMs / 1000));
          
          // Calculate the actual remaining time
          const calculatedTimeLeft = Math.max(0, durationSeconds - timeElapsedSeconds);

          setTimeLeft(calculatedTimeLeft);
          
          if (calculatedTimeLeft <= 0) {
            // Immediately submit if the total exam time has already passed
            Alert.alert('Exam Ended', 'The exam time has already passed. Submitting now.');
            // Only submit if questions are available, otherwise wait for questions to load
            if (questions.length > 0) {
              submitAnswers();
            } else {
              // Set timeLeft to 0 and wait for question loading effect to trigger auto-submit
              setTimeLeft(0);
            }
          }
        } else {
          // Fallback if start_time is missing: use full duration
          setTimeLeft(durationSeconds); 
          console.warn('Session start time not found. Using full duration.');
        }

        setTimerReady(true);

      } catch (error: any) {
              console.error('Error fetching session duration/time:', error);
              Alert.alert('Error', `Failed to load exam duration: ${error.message}`);
              // Fallback in case of fetch error
              setTimeLeft(30 * 60); // 30 minutes default
              setTimerReady(true);
            }
    };

    // Note: A more robust solution for 'start_time' logic should fetch the current 
    // server time from Supabase to avoid client-side clock drift issues.
    // For now, we rely on the client's new Date().
    fetchSessionDetails();
  }, [sessionId]); // Runs once when the component mounts and sessionId is available


  // Countdown timer effect
  useEffect(() => {
    // Do not start timer until it's been initialized
    if (!timerReady || timeLeft === null) return;
    if (timeLeft <= 0) return;

    const timerId = setTimeout(() => {
      setTimeLeft((prev) => (prev !== null ? prev - 1 : prev));
    }, 1000);

    return () => clearTimeout(timerId);
  }, [timeLeft]);

  // Auto-submit when time runs out
  useEffect(() => {
    // Only auto-submit when timer has been initialized and has reached zero
    if (timerReady && timeLeft === 0 && !isSubmitting) {
      if (questions.length > 0) {
        Alert.alert('Time Up!', 'Your time has ended. Submitting your exam now.');
        submitAnswers();
      }
    }
  }, [timeLeft, isSubmitting, questions.length]); // Added questions.length as dependency

  // Fetch questions from Supabase (logic remains correct)
  useEffect(() => {
    if (!questionSetId) {
      Alert.alert('Error', 'Missing question set ID.');
      setLoading(false);
      return;
    }

    const fetchQuestions = async () => {
      // Note: We intentionally only set loading=true here, and wait for duration
      // to load as well before setting loading=false in the final check.
      try {
        const { data, error } = await supabase
          .from('questions')
          .select('id, question, options, correct_index, marks, neg_marks, image_url, question_set_id')
          .eq('question_set_id', questionSetId)
          .order('created_at', { ascending: true });

        if (error) {
          throw error;
        }

        if (data && data.length > 0) {
          // Validate and transform data
          const validatedQuestions = data.map((question: any) => ({
            ...question,
            options: Array.isArray(question.options) ? question.options : [],
            correct_index: typeof question.correct_index === 'number'
              ? Math.max(0, Math.min(question.correct_index, question.options.length - 1))
              : 0,
            marks: typeof question.marks === 'number' ? question.marks : 1,
            neg_marks: typeof question.neg_marks === 'number' ? question.neg_marks : 0,
          })) as Question[];

          setQuestions(validatedQuestions);
        } else {
          setQuestions([]);
        }
      } catch (error: any) {
          console.error('Error fetching questions:', error);
          Alert.alert('Error', `Failed to load questions: ${error.message}`);
        }
    };

    fetchQuestions();
  }, [questionSetId]);

  // Fetch question set metadata (subject and topic) to show in header
  useEffect(() => {
    if (!questionSetId) return;

    const fetchSetMeta = async () => {
      try {
        const { data, error } = await supabase
          .from('question_sets')
          .select('subject, topic')
          .eq('id', questionSetId)
          .single();

        if (error) throw error;

          setSubjectName(data.subject);
          setTopicName(data.topic);
          // console.log(Subject: ${data?.subject}, Topic: ${data?.topic});
      } catch (err) {
          console.warn('Could not load question set metadata:', (err as any)?.message ?? String(err));
      }
    };

    fetchSetMeta();
  }, [questionSetId]);


  // 💡 CHANGE 4: Add another useEffect to combine loading states (questions and time)
  useEffect(() => {
    // Only stop loading after both questions loaded and timer is ready
    if (timerReady && (questions.length >= 0)) {
      setLoading(false);
    }
  }, [questions, timerReady]);


  const handleAnswerSelect = (questionId: string, selectedOption: string) => {
    setUserAnswers((prevAnswers) => {
      const currentAnswer = prevAnswers[questionId];

      if (currentAnswer === selectedOption) {
        const newAnswers = { ...prevAnswers };
        delete newAnswers[questionId];
        return newAnswers;
      } else {
        return {
          ...prevAnswers,
          [questionId]: selectedOption,
        };
      }
    });
  };

  const getCorrectAnswer = (question: Question): string => {
    if (question.correct_index >= 0 &&
      question.correct_index < question.options.length &&
      question.options[question.correct_index]) {
      return question.options[question.correct_index];
    }
    return '';
  };

  const calculateResults = (): Results => {
    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    let totalMarks = 0;
    let totalNegativeMarks = 0;
    let finalScore = 0;

    questions.forEach(question => {
      const userAnswer = userAnswers[question.id];
      const correctAnswer = getCorrectAnswer(question);

      if (!userAnswer) {
        unanswered++;
      } else if (userAnswer === correctAnswer) {
        correct++;
        totalMarks += question.marks;
      } else {
        wrong++;
        totalNegativeMarks += question.neg_marks;
      }
    });

    finalScore = totalMarks - totalNegativeMarks;

    return {
      correct,
      wrong,
      unanswered,
      totalMarks,
      totalNegativeMarks,
      finalScore
    };
  };

  const submitAnswers = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);

    try {
      // 1. Calculate Results with marks
      const resultData = calculateResults();

      // 2. Save results to Supabase 
        if (sessionId) {
        const { error } = await supabase
          .from('exam_sessions')
          .update({
            completed: true,
            score: resultData.finalScore,
            total_questions: questions.length,
            correct_answers: resultData.correct,
            wrong_answers: resultData.wrong,
            submitted_at: new Date().toISOString(),
            // Persist the student's name if provided
            student_name: studentName ?? null,
          })
          .eq('id', sessionId);

        if (error) {
          console.error('Error saving exam session:', error);
        }
      }

      // 3. Navigate to the ResultScreen with data
      router.replace({
        pathname: '/resultScreen',
        params: {
          questions: JSON.stringify(questions),
          userAnswers: JSON.stringify(userAnswers),
          results: JSON.stringify(resultData),
          totalQuestions: questions.length.toString(),
          sessionId: sessionId || '',
          studentName: studentName ?? '',
        },
      });

    } catch (error: any) {
      console.error('Submission error:', error);
      Alert.alert('Error', `Failed to submit exam: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = () => {
    const answeredCount = Object.keys(userAnswers).length;

    if (answeredCount === 0) {
      Alert.alert(
        'No Answers',
        'You haven\'t answered any questions. Are you sure you want to submit?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Submit', onPress: submitAnswers },
        ]
      );
    } else if (answeredCount < questions.length) {
      Alert.alert(
        'Incomplete Exam',
        `You've answered ${answeredCount} out of ${questions.length} questions. Are you sure you want to submit?`,
        [
          { text: 'Continue Exam', style: 'cancel' },
          { text: 'Submit Anyway', onPress: submitAnswers },
        ]
      );
    } else {
      Alert.alert(
        'Confirm Submission',
        'Are you ready to submit your exam? You cannot change your answers after submission.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Submit', onPress: submitAnswers },
        ]
      );
    }
  };

  // Format time as MM:SS
  const formatTime = (seconds: number | null) => {
    if (seconds === null) return '--:--';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Get time color based on remaining time
  const getTimeColor = () => {
    // 💡 COLOR CHANGE: Background color will be handled by the style sheet (styles.timerContainer)
    // Here we only determine the text color based on urgency.
    if (timeLeft === null) return '#94a3b8'; // gray while initializing
    if (timeLeft > 120) return '#22c55e'; // Green
    if (timeLeft > 60) return '#eab308'; // Yellow
    return '#ef4444'; // Red
  };

  // Show loading indicator
  // 💡 CHANGE 5: Only show loading if questions or timeLeft is not yet set
  if (loading || (!fontsLoaded && !fontError)) { 
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#FF6B6B" />
        <Text style={styles.loadingText}>Loading Exam...</Text>
      </View>
    );
  }

  // Show font error
  if (fontError) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>Error loading fonts</Text>
      </View>
    );
  }

  // Show error if no questions are found after loading
  if (!loading && questions.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>No questions found for this exam.</Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.retryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Calculate progress
  const answeredCount = Object.keys(userAnswers).length;
  const progressPercentage = questions.length > 0
    ? (answeredCount / questions.length) * 100
    : 0;

  // Main Exam Screen UI
  return (
    <View style={styles.container}>
      {/* 🌟 সংশোধিত: Compact Header (ছোট এবং সুন্দর) */}
      <View style={styles.headerContainer}>
        <View style={styles.headerContent}>
          <View style={styles.headerTextContainer}>
                  <Text style={styles.header}>
                    {subjectName ? `${subjectName}${topicName ? ' — ' + topicName : ''}` : ''}
                  </Text>
            {/* Answered / Total Questions Status */}
            <Text style={styles.progressText}>
              {answeredCount} / {questions.length} Answered
            </Text>
          </View>
          {/* Timer Display */}
          {/* 💡 COLOR CHANGE: Timer container now uses WHITE background from styles.timerContainer */}
          <View style={styles.timerContainer}> 
            {/* 💡 COLOR CHANGE: Timer text is now BLACK from styles.timerText */}
            <Text style={styles.timerText}>{formatTime(timeLeft)}</Text>
          </View>
        </View>


        <View style={styles.progressBarContainer}>
          <View
            style={[
              styles.progressBar,
              { width: `${progressPercentage}%` }
            ]}
          />
        </View>
      </View>


      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={true}
        indicatorStyle="black"
      >
        {questions.map((question, index) => {
          const isAnswered = userAnswers[question.id];

          return (
            <View
              key={question.id}
              style={[
                styles.questionCard,
                isAnswered && styles.answeredCard
              ]}
            >
              <View style={styles.questionHeader}>
                <View style={styles.questionMeta}>
                  <Text style={styles.questionNumber}>Question {index + 1}</Text>
                  {/* Mark Display */}
                  <Text style={styles.marksText}>
                    Marks: <Text style={styles.positiveMarks}>+{question.marks}</Text> / <Text style={styles.negativeMarks}>-{question.neg_marks}</Text>
                  </Text>
                </View>
                {isAnswered && (
                  <View style={styles.answeredIndicator}>
                    <Text style={styles.answeredText}>Answered</Text>
                  </View>
                )}
              </View>

              <Text style={styles.questionText}>{question.question}</Text>

              {/* Dynamic Image Display */}
              {question.image_url && (
                <View style={styles.imageContainer}>
                  <Image
                    source={{ uri: question.image_url }}
                    style={styles.questionImage}
                    resizeMode="contain"
                  />
                </View>
              )}

              <View style={styles.optionsContainer}>
                {question.options.map((option, optionIndex) => {
                  const isSelected = userAnswers[question.id] === option;
                  return (
                    <TouchableOpacity
                      key={optionIndex}
                      style={[
                        styles.optionButton,
                        isSelected && styles.optionSelected
                      ]}
                      onPress={() => handleAnswerSelect(question.id, option)}
                      disabled={isSubmitting}
                    >
                      <View style={styles.optionContent}>
                        <View style={[
                          styles.optionCircle,
                          isSelected && styles.optionCircleSelected
                        ]}>
                          <Text style={[
                            styles.optionLetter,
                            isSelected && styles.optionLetterSelected
                          ]}>
                            {String.fromCharCode(65 + optionIndex)}
                          </Text>
                        </View>
                        <Text style={[
                          styles.optionText,
                          isSelected && styles.optionTextSelected
                        ]}>
                          {option}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}

        {/* Enhanced Submit Button */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            (isSubmitting || timeLeft === 0) && styles.submitButtonDisabled
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting || timeLeft === 0}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <View style={styles.submitButtonContent}>
              <Text style={styles.submitButtonText}>
                {timeLeft === 0 ? 'Time Up!' : 'Submit Exam'}
              </Text>

            </View>
          )}
        </TouchableOpacity>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </View>
  );
}

// ... (styles remain the same)
// ... (omitting styles for brevity, assuming they are appended here)
// ...

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#56e0e0',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#56e0e0',
    padding: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 18,
    color: '#FF6B6B',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 18,
    color: '#ef4444',
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  // 🌟 সংশোধিত: COMPACT HEADER STYLES
  headerContainer: {
    backgroundColor: '#56e0e0',
    paddingHorizontal: 20,
    // Dynamic padding to clear status bar
    paddingTop: Platform.OS === 'android' ? statusBarHeight + 10 : statusBarHeight, 
    paddingBottom: 10, // Reduced padding
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: 5,
    // height: 130, // Removed fixed height for more flexibility, controlled by padding
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center', // Changed to 'center' for better vertical alignment
    marginBottom: 10,
  },
  headerTextContainer: {
    flex: 1,
    marginRight: 10,
  },
  header: {
    fontSize: 28, // 🌟 ছোট করা হয়েছে
    fontFamily: 'Fruktur',
    color: '#1e40af',
    marginBottom: 4,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
    fontWeight: '900',
  },
  progressText: {
    fontSize: 14, // 🌟 ছোট করা হয়েছে
    color: '#334155',
    fontWeight: '700',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 4, // Added small margin
  },
  // 💡 COLOR CHANGE: Changed background color from dynamic (getTimeColor) to fixed WHITE
  timerContainer: {
    // 💡 COLOR CHANGE: Background color set to WHITE
    backgroundColor: '#ffffff', 
    paddingHorizontal: 14, // Slightly reduced
    paddingVertical: 7, // Slightly reduced
    borderRadius: 25, // More rounded, pill shape
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4, // Increased shadow for emphasis
    shadowRadius: 6,
    elevation: 8,
    borderWidth: 2,
    borderColor: '#1e40af', // Changed border color for better visibility
  },
  // 💡 COLOR CHANGE: Changed text color from WHITE to BLACK
  timerText: {
    fontSize: 17, // Slightly reduced
    fontWeight: '900', // Made bolder
    color: '#000000', // Changed text color to BLACK
    textShadowColor: 'rgba(0, 0, 0, 0.1)', // Reduced text shadow for black text
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 0,
  },
  progressBarContainer: {
    height: 7, // Slightly increased height
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 5,
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#3b82f6',
    borderRadius: 4,
    // Enhanced progress bar effect
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 5,
    elevation: 4,
  },
  // 🌟 স্ক্রলএবল এরিয়া
  scrollView: {
    flex: 1, // Ensures it takes the rest of the space
    backgroundColor: 'transparent',
    marginTop: 0,
  },
  scrollContent: {
    paddingHorizontal: 15,
    paddingTop: 10,
    paddingBottom: 40,
  },
  // Existing styles for Question Card and other components (kept same or with minor tweaks)
  questionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 22,
    marginVertical: 10,
    borderWidth: 3,
    borderColor: '#e0f2fe',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    minHeight: 180,
  },
  answeredCard: {
    borderColor: '#3b82f6',
    backgroundColor: '#f8faff',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  questionMeta: {
    flex: 1,
  },
  questionNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e40af',
    marginBottom: 6,
  },
  marksText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
  },
  positiveMarks: {
    color: '#22c55e',
    fontWeight: '800',
  },
  negativeMarks: {
    color: '#ef4444',
    fontWeight: '800',
  },
  answeredIndicator: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginLeft: 10,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  answeredText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: '700',
  },
  questionText: {
    fontSize: 18,
    marginBottom: 20,
    color: '#1f2937',
    fontWeight: '600',
    lineHeight: 26,
  },
  imageContainer: {
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#f8fafc',
  },
  questionImage: {
    width: '100%',
    height: 220,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  optionSelected: {
    backgroundColor: '#3b82f6',
    borderColor: '#2563eb',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  optionCircle: {
    width: 30,
    height: 30,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#cbd5e1',
  },
  optionCircleSelected: {
    backgroundColor: '#1e40af',
    borderColor: '#1e40af',
  },
  optionLetter: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#64748b',
  },
  optionLetterSelected: {
    color: '#ffffff',
  },
  optionText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    lineHeight: 12,
    fontWeight: '400',
  },
  optionTextSelected: {
    color: '#ffffffff',
    fontWeight: '600',
  },
  submitButton: {
    backgroundColor: '#ef4444',
    padding: 12,
    borderRadius: 20,
    marginTop: 10,
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 70,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  submitButtonDisabled: {
    opacity: 0.7,
    backgroundColor: '#94a3b8',
  },
  submitButtonContent: {
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 25,
    fontWeight: 'bold',
    marginBottom: 1,
  },
  bottomSpacing: {
    height: 20,
  },
});