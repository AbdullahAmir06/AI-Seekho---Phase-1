'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Book, BrainCircuit, Search, ChevronRight, LogOut, Loader2 } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { CourseView } from './CourseView';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<'materials' | 'chat' | 'quiz'>('chat');
  const [isCreating, setIsCreating] = useState(false);
  const [newCourseName, setNewCourseName] = useState('');

  useEffect(() => {
    if (!user) return;
    const path = 'courses';
    const q = query(collection(db, path), where('ownerId', '==', user.uid));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCourses(docs);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
    return () => unsubscribe();
  }, [user]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [courseToDelete, setCourseToDelete] = useState<any | null>(null);

  const handleSelectCourse = (course: any, tab?: 'chat' | 'materials' | 'quiz') => {
    setSelectedCourse(course);
    if (tab) setActiveTab(tab);
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim() || !user || isSubmitting) return;
    
    setIsSubmitting(true);
    const path = 'courses';
    try {
      const docRef = await addDoc(collection(db, path), {
        name: newCourseName,
        ownerId: user.uid,
        createdAt: serverTimestamp()
      });
      
      const newCourse = { id: docRef.id, name: newCourseName };
      setNewCourseName('');
      setIsCreating(false);
      handleSelectCourse(newCourse, 'chat');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCourse = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    console.log('Delete button clicked for course ID:', id);
    const course = courses.find(c => c.id === id);
    if (course) {
      console.log('Found course to delete:', course.name);
      setCourseToDelete(course);
    } else {
      console.error('Course not found in state:', id);
    }
  };

  const confirmDeleteCourse = async () => {
    if (!courseToDelete || !user) return;
    
    setIsSubmitting(true);
    const path = `courses/${courseToDelete.id}`;
    try {
      await deleteDoc(doc(db, 'courses', courseToDelete.id));
      if (selectedCourse?.id === courseToDelete.id) {
        setSelectedCourse(null);
      }
      setCourseToDelete(null);
    } catch (error) {
      console.error('Delete failed:', error);
      handleFirestoreError(error, OperationType.DELETE, path);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar 
        courses={courses}
        selectedCourseId={selectedCourse?.id}
        activeTab={activeTab}
        onSelectCourse={handleSelectCourse}
        onNewCourse={() => setIsCreating(true)}
        onDeleteCourse={handleDeleteCourse}
        userEmail={user?.email || undefined}
        onLogout={logout}
      />

      <main className="flex-1 overflow-y-auto">
        {selectedCourse ? (
          <CourseView 
            course={selectedCourse} 
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onBack={() => setSelectedCourse(null)} 
          />
        ) : (
          <div className="max-w-4xl mx-auto p-12 h-full flex flex-col justify-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center space-y-8"
            >
              <div className="p-4 bg-white/5 rounded-full inline-block mb-4">
                <BrainCircuit className="h-12 w-12 text-liquid-cyan animate-pulse" />
              </div>
              <h1 className="text-4xl font-bold tracking-tight">Welcome to Aetheria</h1>
              <p className="text-white/40 text-lg max-w-md mx-auto">
                Select a course from the sidebar or create a new one to start your focused study session.
              </p>
              <div className="flex justify-center gap-4 pt-8">
                <button 
                  onClick={() => setIsCreating(true)}
                  className="glass-btn glass-btn-primary flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Create New Course
                </button>
              </div>
            </motion.div>

            {!loading && courses.length > 0 && (
              <div className="mt-20">
                <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/20 mb-6 block text-center">Your Recent Courses</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {courses.slice(0, 4).map(course => (
                    <button
                      key={course.id}
                      onClick={() => setSelectedCourse(course)}
                      className="glass-card text-left hover:bg-white/5 transition-colors p-6 group"
                    >
                      <Book className="h-6 w-6 text-liquid-purple/60 mb-4" />
                      <h3 className="font-semibold text-lg group-hover:text-liquid-cyan transition-colors">{course.name}</h3>
                      <p className="text-xs text-white/30 mt-1">Last edited recently</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>


      {/* Delete Course Confirmation Modal */}
      <AnimatePresence>
        {courseToDelete && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setCourseToDelete(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-card relative z-[101] w-full max-w-sm overflow-hidden border-red-500/30"
            >
              <div className="p-6">
                <div className="flex items-center gap-3 text-red-400 mb-4">
                  <Trash2 className="h-5 w-5" />
                  <h3 className="text-xl font-bold">Delete Course?</h3>
                </div>
                <p className="text-white/60 mb-6">
                  Are you sure you want to delete <span className="text-white font-bold">&quot;{courseToDelete.name}&quot;</span>? This action cannot be undone and all study materials will be lost.
                </p>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setCourseToDelete(null)} 
                    className="glass-btn flex-1"
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={confirmDeleteCourse} 
                    className="glass-btn bg-red-500/20 hover:bg-red-500 text-white flex-1 border-red-500/50"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Delete'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Course Modal */}
      <AnimatePresence>
        {isCreating && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setIsCreating(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-card relative z-10 w-full max-w-md"
            >
              <h2 className="text-2xl font-bold mb-6">Create Course</h2>
              <form onSubmit={handleCreateCourse} className="space-y-4">
                <div>
                  <label className="text-xs uppercase tracking-widest text-white/40 mb-2 block font-semibold">Course Name</label>
                  <input
                    autoFocus
                    value={newCourseName}
                    onChange={(e) => setNewCourseName(e.target.value)}
                    className="glass-input text-lg py-3"
                    placeholder="e.g. Introduction to Psychology"
                  />
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setIsCreating(false)} className="glass-btn flex-1" disabled={isSubmitting}>Cancel</button>
                  <button type="submit" className="glass-btn glass-btn-primary flex-1" disabled={isSubmitting || !newCourseName.trim()}>
                    {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin mx-auto" /> : 'Create'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
