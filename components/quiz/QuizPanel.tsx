'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { collection, query, where, getDocs, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore';
import { GoogleGenAI, Type } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, XCircle, Timer, Award, PlayCircle, Loader2, RefreshCcw, ChevronRight, BookOpen, GraduationCap } from 'lucide-react';

export function QuizPanel({ course, isActive }: { course: any; isActive?: boolean }) {
  const { user } = useAuth();
  const [materials, setMaterials] = useState<any[]>([]);
  const [quizState, setQuizState] = useState<'idle' | 'generating' | 'active' | 'results'>('idle');
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [quizDuration, setQuizDuration] = useState(60);
  const [timer, setTimer] = useState(quizDuration);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const ai = useRef(new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY as string }));

  useEffect(() => {
    if (!course?.id || !user) return;
    const path = 'materials';
    const q = query(
      collection(db, path), 
      where('courseId', '==', course.id),
      where('ownerId', '==', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snap) => {
      setMaterials(snap.docs.map(d => d.data().content));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
    return () => unsubscribe();
  }, [course?.id, user]);

  const generateQuiz = async () => {
    if (materials.length === 0) {
      alert('Aetheria needs some study material context first. Please upload a PDF in the Materials tab!');
      return;
    }
    setQuizState('generating');

    try {
      const contextText = materials.join('\n\n').substring(0, 30000);
      const prompt = `
        Generate 5 high-quality multiple-choice questions from the following course materials for the course "${course.name}".
        Each question must have exactly 4 options.
        Include a brief explanation of why the correct answer is right, referencing terms from the text.
        
        CONTEXT MATERIALS:
        ${contextText}
      `;

      const result = await ai.current.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.NUMBER },
                explanation: { type: Type.STRING }
              },
              required: ['question', 'options', 'correctIndex', 'explanation']
            }
          }
        }
      });

      const resultText = result.text || '[]';
      let generatedQuestions;
      try {
        // Clean markdown if present
        const jsonMatch = resultText.match(/\[.*\]/s);
        const cleanJson = jsonMatch ? jsonMatch[0] : resultText;
        generatedQuestions = JSON.parse(cleanJson);
      } catch (err) {
        console.error('JSON Parse error:', err, resultText);
        throw new Error('Failed to parse quiz questions. Please try again.');
      }
      
      if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
        throw new Error('No questions were generated. Please try again or check your materials.');
      }

      setQuestions(generatedQuestions);
      setQuizState('active');
      setCurrentQuestionIndex(0);
      setScore(0);
      setTimer(quizDuration);
    } catch (error) {
      console.error('Quiz generation failed:', error);
      alert('Aetheria encountered an issue generating the quiz. Please try again.');
      setQuizState('idle');
    }
  };

  const handleAnswerSelect = (index: number) => {
    if (showFeedback) return;
    setSelectedAnswer(index);
    const correct = index === questions[currentQuestionIndex].correctIndex;
    setIsCorrect(correct);
    if (correct) setScore(s => s + 1);
    setShowFeedback(true);
  };

  const saveQuizResult = useCallback(async () => {
    if (!user || !course?.id) return;
    const path = 'quizzes';
    try {
      await addDoc(collection(db, path), {
        courseId: course.id,
        userId: user.uid,
        score: questions.length > 0 ? Number((score / questions.length) * 100) : 0,
        questions: questions, // Required by security rules
        createdAt: serverTimestamp()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }, [user, course, questions, score]);

  const handleNextQuestion = useCallback(() => {
    setShowFeedback(false);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setTimer(quizDuration);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(i => i + 1);
    } else {
      setQuizState('results');
      saveQuizResult();
    }
  }, [currentQuestionIndex, questions.length, saveQuizResult, quizDuration]);

  useEffect(() => {
    if (quizState !== 'active' || showFeedback) return;
    
    if (timer === 0) {
      setTimeout(handleNextQuestion, 0);
      return;
    }

    const interval = setInterval(() => {
      setTimer(t => Math.max(0, t - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [quizState, timer, showFeedback, handleNextQuestion]);

  if (quizState === 'idle') {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-center">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass-card max-w-xl p-12"
        >
          <div className="bg-liquid-cyan/10 p-4 rounded-full inline-block mb-6">
            <GraduationCap className="h-12 w-12 text-liquid-cyan" />
          </div>
          <h2 className="text-3xl font-bold mb-4">Validate Your Knowledge</h2>
          <p className="text-white/60 mb-8 max-w-md mx-auto">
            Ready to test your understanding? I&apos;ll generate a custom quiz based on your uploaded notes and materials.
          </p>

          <div className="mb-8 p-6 glass bg-white/5 rounded-2xl border border-white/10 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold uppercase tracking-widest text-white/40">Time Limit per Question</span>
              <span className="text-liquid-cyan font-mono font-bold">{quizDuration}s</span>
            </div>
            <input 
              type="range" 
              min="10" 
              max="120" 
              step="5"
              value={quizDuration}
              onChange={(e) => setQuizDuration(parseInt(e.target.value))}
              className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-liquid-cyan"
            />
            <div className="flex justify-between text-[10px] text-white/20 font-bold uppercase tracking-tighter">
              <span>10s</span>
              <span>Fast Pace</span>
              <span>120s</span>
            </div>
          </div>

          <button 
            onClick={generateQuiz}
            className="glass-btn glass-btn-primary w-full py-4 text-lg"
          >
            <PlayCircle className="h-5 w-5" />
            Start AI Quiz
          </button>
          <div className="mt-8 flex items-center justify-center gap-6 text-white/30 text-xs font-bold uppercase tracking-widest">
            <div className="flex items-center gap-2"><Timer className="h-4 w-4" /> {quizDuration}s / Q</div>
            <div className="flex items-center gap-2"><Award className="h-4 w-4" /> Instant Rank</div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (quizState === 'generating') {
    return (
      <div className="flex flex-col items-center justify-center h-full py-40">
        <Loader2 className="h-16 w-16 animate-spin text-liquid-cyan mb-6" />
        <h3 className="text-2xl font-bold mb-2">Analyzing Metallurgy of your Materials...</h3>
        <p className="text-white/40 animate-pulse italic">Aetheria is synthesizing questions based on your notes.</p>
      </div>
    );
  }

  if (quizState === 'results') {
    const percentage = (score / questions.length) * 100;
    return (
      <div className="flex flex-col items-center justify-center h-full py-20">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="glass-card max-w-lg w-full p-12 text-center"
        >
          <div className="mb-8">
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-liquid-cyan blur-3xl opacity-20" />
              <div className="relative text-7xl font-black text-liquid-cyan leading-none">{percentage}%</div>
            </div>
          </div>
          <h2 className="text-3xl font-bold mb-2">Quiz Complete!</h2>
          <p className="text-white/60 mb-8">
            You scored {score} out of {questions.length} questions.
            {percentage >= 80 ? ' Excellent mastery of the material!' : ' Consistent review will help master the topics.'}
          </p>
          <div className="flex gap-4">
            <button onClick={() => setQuizState('idle')} className="glass-btn flex-1">
              <BookOpen className="h-4 w-4" />
              Back to Study
            </button>
            <button onClick={generateQuiz} className="glass-btn glass-btn-primary flex-1">
              <RefreshCcw className="h-4 w-4" />
              Retake Quiz
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const currentQ = questions[currentQuestionIndex];

  return (
    <div className="max-w-3xl mx-auto py-10 flex-col min-h-full flex">
      <div className="flex justify-between items-center mb-8">
        <div className="text-xs font-bold uppercase tracking-widest text-white/40">
          Question {currentQuestionIndex + 1} of {questions.length}
        </div>
        <div className={`glass px-4 py-2 rounded-full flex items-center gap-2 font-mono ${timer < 10 ? 'text-red-400 animate-pulse' : 'text-liquid-cyan'}`}>
          <Timer className="h-4 w-4" />
          {timer}s
        </div>
      </div>

      <div className="flex-1">
        <motion.div
          key={currentQuestionIndex}
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          className="glass-card mb-8"
        >
          <h3 className="text-2xl font-bold mb-8 leading-tight">{currentQ.question}</h3>
          <div className="space-y-4">
            {currentQ.options.map((option: string, i: number) => {
              let btnClass = 'glass-btn w-full p-6 justify-start text-left text-lg';
              if (showFeedback) {
                if (i === currentQ.correctIndex) btnClass += ' border-green-500/50 bg-green-500/10 text-green-400';
                else if (i === selectedAnswer) btnClass += ' border-red-500/50 bg-red-500/10 text-red-400';
                else btnClass += ' opacity-50';
              } else {
                btnClass += ' hover:bg-white/10';
              }

              return (
                <button
                  key={i}
                  disabled={showFeedback}
                  onClick={() => handleAnswerSelect(i)}
                  className={btnClass}
                >
                  <div className="flex items-center justify-between w-full">
                    <span>{option}</span>
                    {showFeedback && i === currentQ.correctIndex && <CheckCircle2 className="h-6 w-6 shrink-0" />}
                    {showFeedback && i === selectedAnswer && i !== currentQ.correctIndex && <XCircle className="h-6 w-6 shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        </motion.div>

        <AnimatePresence>
          {showFeedback && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="space-y-6"
            >
              <div className="glass bg-white/5 p-6 rounded-2xl border-white/10">
                <h4 className="text-xs font-bold uppercase tracking-widest text-white/40 mb-2">Explanation</h4>
                <p className="text-white/80 leading-relaxed">{currentQ.explanation}</p>
              </div>
              <button 
                onClick={handleNextQuestion}
                className="glass-btn glass-btn-primary w-full py-4 rounded-2xl group"
              >
                {currentQuestionIndex === questions.length - 1 ? 'Finish Quiz' : 'Next Question'}
                <ChevronRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
