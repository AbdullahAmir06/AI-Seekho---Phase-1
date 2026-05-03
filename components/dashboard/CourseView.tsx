'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, MessageSquare, Files, GraduationCap, Sparkles } from 'lucide-react';
import { MaterialManager } from './MaterialManager';
import { ChatPanel } from '../chat/ChatPanel';
import { QuizPanel } from '../quiz/QuizPanel';

export function CourseView({ 
  course, 
  activeTab,
  onTabChange,
  onBack 
}: { 
  course: any; 
  activeTab: 'materials' | 'chat' | 'quiz';
  onTabChange: (tab: 'materials' | 'chat' | 'quiz') => void;
  onBack: () => void 
}) {
  return (
    <div className="h-screen flex flex-col">
      <nav className="glass sticky top-0 z-20 border-x-0 border-t-0 rounded-none px-8 py-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div>
              <div className="flex items-center gap-3">
                <h2 className="font-bold text-2xl tracking-tight text-white/90">{course.name}</h2>
                <div className="px-2 py-0.5 bg-liquid-cyan/10 border border-liquid-cyan/20 rounded text-[10px] uppercase font-bold text-liquid-cyan">Live Course</div>
              </div>
              <div className="flex gap-6 mt-3">
                {[
                  { id: 'chat', label: 'Dual-Phase Chat', icon: MessageSquare },
                  { id: 'materials', label: 'Materials', icon: Files },
                  { id: 'quiz', label: 'Preparation Quiz', icon: GraduationCap },
                ].map((tab) => (
                  <button 
                    key={tab.id}
                    onClick={() => onTabChange(tab.id as any)}
                    className={`flex items-center gap-2 text-xs font-bold uppercase tracking-widest transition-all duration-200 pb-1 border-b-2 ${
                      activeTab === tab.id 
                        ? 'text-liquid-cyan border-liquid-cyan' 
                        : 'text-white/30 border-transparent hover:text-white/50'
                    }`}
                  >
                    <tab.icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden lg:flex items-center gap-2 bg-white/5 px-4 py-2 rounded-xl border border-white/10 shadow-lg">
              <Sparkles className="h-4 w-4 text-liquid-purple" />
              <span className="text-[10px] font-bold uppercase tracking-tight text-white/60">Aetheria AI Active</span>
            </div>
            <button 
              onClick={onBack}
              className="glass-btn !p-2 text-white/40 hover:text-white"
              title="Close Course"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-1 overflow-hidden flex flex-col">
        <div className="max-w-5xl w-full mx-auto h-full flex flex-col p-8 overflow-y-auto custom-scrollbar">
          <div className={`${activeTab === 'materials' ? 'block' : 'hidden'}`}>
            <MaterialManager key={course.id} course={course} />
          </div>

          <div className={`${activeTab === 'chat' ? 'block h-full flex flex-col' : 'hidden'}`}>
            <ChatPanel key={course.id} course={course} isActive={activeTab === 'chat'} />
          </div>

          <div className={`${activeTab === 'quiz' ? 'block' : 'hidden'}`}>
            <QuizPanel key={course.id} course={course} isActive={activeTab === 'quiz'} />
          </div>
        </div>
      </main>
    </div>
  );
}
