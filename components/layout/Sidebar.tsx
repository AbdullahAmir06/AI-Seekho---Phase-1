'use client';

import { Plus, Book, Trash2, BrainCircuit, LogOut, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SidebarProps {
  courses: any[];
  selectedCourseId: string | null;
  activeTab: 'chat' | 'materials' | 'quiz';
  onSelectCourse: (course: any, tab?: 'chat' | 'materials' | 'quiz') => void;
  onNewCourse: () => void;
  onDeleteCourse: (e: React.MouseEvent, id: string) => void;
  userEmail: string | undefined;
  onLogout: () => void;
}

export function Sidebar({ 
  courses, 
  selectedCourseId, 
  activeTab,
  onSelectCourse, 
  onNewCourse, 
  onDeleteCourse,
  userEmail,
  onLogout
}: SidebarProps) {
  return (
    <aside className="w-72 bg-black/40 backdrop-blur-3xl border-r border-white/5 h-screen sticky top-0 flex flex-col z-30">
      <div className="p-8 flex items-center gap-3">
        <div className="p-1.5 bg-white/10 rounded-lg shadow-inner">
          <BrainCircuit className="h-6 w-6 text-liquid-cyan" />
        </div>
        <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">Aetheria</h1>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-8">
        <div>
          <div className="flex items-center justify-between px-2 mb-4">
            <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-white/30">Your Courses</span>
            <button 
              onClick={onNewCourse}
              className="p-1 hover:bg-white/10 rounded-md transition-colors text-white/40 hover:text-white"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          
          <div className="space-y-4">
            {courses.length === 0 ? (
              <div className="px-3 py-4 text-center">
                <p className="text-xs text-white/20 italic">No courses yet</p>
              </div>
            ) : (
              courses.map((course) => (
                <div key={course.id} className="space-y-1">
                  <div
                    onClick={() => onSelectCourse(course, 'chat')}
                    className={`group flex items-center gap-3 px-3 py-2 rounded-xl cursor-pointer transition-all duration-200 ${
                      selectedCourseId === course.id 
                        ? 'text-white' 
                        : 'text-white/40 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <Book className={`h-4 w-4 ${selectedCourseId === course.id ? 'text-liquid-cyan' : 'text-white/20'}`} />
                    <p className="text-sm font-bold truncate flex-1">{course.name}</p>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteCourse(e, course.id);
                      }}
                      className="p-2 text-white/40 hover:bg-red-500/20 hover:text-red-400 rounded-lg transition-all z-10"
                      title="Delete Course"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {selectedCourseId === course.id && (
                    <motion.div 
                      initial={{ opacity: 0, x: -5 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="ml-6 space-y-1 border-l border-white/5 pl-2 mt-1"
                    >
                      {[
                        { id: 'chat', label: 'Course Chat', icon: MessageSquare },
                        { id: 'materials', label: 'Materials', icon: Plus },
                        { id: 'quiz', label: 'Quiz Prep', icon: BrainCircuit },
                      ].map((item) => (
                        <button
                          key={item.id}
                          onClick={() => onSelectCourse(course, item.id as any)}
                          className={`w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                            activeTab === item.id 
                              ? 'bg-white/10 text-liquid-cyan' 
                              : 'text-white/30 hover:text-white/60 hover:bg-white/5'
                          }`}
                        >
                          <item.icon className="h-3 w-3" />
                          {item.label}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-white/5">
        <div className="glass-card !bg-white/5 !p-3 flex items-center justify-between">
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="text-[10px] text-white/40 font-medium truncate">Logged in as</span>
            <span className="text-xs font-semibold text-white/80 truncate">{userEmail}</span>
          </div>
          <button 
            onClick={onLogout}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors text-white/40 hover:text-white shrink-0"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
