'use client';

import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { collection, query, where, onSnapshot, addDoc, getDocs, serverTimestamp, orderBy, limit } from 'firebase/firestore';
import { GoogleGenAI } from '@google/genai';
import { motion, AnimatePresence } from 'motion/react';
import { Send, Sparkles, Database, Globe, Loader2, User, MessageSquare } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';

export function ChatPanel({ course, isActive }: { course: any; isActive?: boolean }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [materials, setMaterials] = useState<any[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll when becoming active
  useEffect(() => {
    if (isActive && messages.length > 0) {
      setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  }, [isActive, messages.length]);

  // Initialize Gemini
  const ai = useRef(new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY as string }));

  useEffect(() => {
    if (!course?.id || !user) return;
    
    // Fetch materials for context
    const matPath = 'materials';
    const matQ = query(
      collection(db, matPath), 
      where('courseId', '==', course.id),
      where('ownerId', '==', user.uid)
    );
    const unsubscribeMat = onSnapshot(matQ, (snap) => {
      setMaterials(snap.docs.map(d => ({
        title: d.data().title,
        content: d.data().content
      })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, matPath);
    });

    // Handle messages and session
    let unsubscribeMsgs = () => {};
    const sessionPath = 'chatSessions';

    let isMounted = true;
    const initChat = async () => {
      try {
        const q = query(
          collection(db, sessionPath), 
          where('courseId', '==', course.id),
          where('userId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(1)
        );
        
        const snap = await getDocs(q);
        if (!isMounted) return;

        let sessionId: string;

        if (snap.empty) {
          const sessionRef = await addDoc(collection(db, sessionPath), {
            courseId: course.id,
            userId: user.uid,
            createdAt: serverTimestamp()
          });
          sessionId = sessionRef.id;
        } else {
          sessionId = snap.docs[0].id;
        }

        const msgSubPath = `chatSessions/${sessionId}/messages`;
        const msgQ = query(
          collection(db, msgSubPath), 
          where('userId', '==', user.uid),
          orderBy('createdAt', 'asc')
        );

        unsubscribeMsgs = onSnapshot(msgQ, (snapshot) => {
          setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
          setTimeout(() => scrollRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        }, (error) => {
          handleFirestoreError(error, OperationType.LIST, msgSubPath);
        });
      } catch (error) {
        console.error('Chat init error:', error);
      }
    };

    initChat();

    return () => {
      isMounted = false;
      unsubscribeMat();
      unsubscribeMsgs();
    };
  }, [course?.id, user]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !user || isTyping) return;

    const userText = inputText;
    setInputText('');
    setIsTyping(true);

    try {
      const sessionPath = 'chatSessions';
      const q = query(
        collection(db, sessionPath), 
        where('courseId', '==', course.id),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) throw new Error('No active chat session found.');
      
      const sessionId = snap.docs[0].id;
      const msgSubPath = `chatSessions/${sessionId}/messages`;

      // 1. Add user message to Firestore
      await addDoc(collection(db, msgSubPath), {
        sessionId,
        userId: user.uid,
        role: 'user',
        content: userText,
        createdAt: serverTimestamp()
      });

      // 2. Dual-Phase LLM Call
      const contextText = materials.map(m => `### DOCUMENT: ${m.title}\n${m.content}`).join('\n\n').substring(0, 500000); 
      const prompt = `
        You are Aetheria, a specialized study assistant for the course: "${course.name}".
        
        STRICT OPERATIONAL PROTOCOL (REQUIRED):
        1. PHASE 1 [Local Context]: Search ONLY the following uploaded materials. 
           Start with: "Based on your provided material..." 
           IMPORTANT: You currently have ${materials.length} total documents in your knowledge base for this course. 
           The documents are: ${materials.map(m => m.title).join(', ')}.
           If the user asks how many documents you have, you MUST reply with exactly "${materials.length}".
           If the info is missing in materials, say: "Your material does not contain this information."
           
        2. PHASE 2 [Global Knowledge]: Supplement with external knowledge using Google Search.
           Start with: "According to general resources..."
        
        MATERIALS:
        ${contextText}
        
        USER QUESTION: ${userText}
      `;

      const result = await ai.current.models.generateContent({
        model: 'gemini-3-flash-preview', 
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }] 
        }
      });

      const resultText = result.text || 'Sorry, I couldn\'t generate a response.';

      // 3. Add AI response to Firestore
      await addDoc(collection(db, msgSubPath), {
        sessionId,
        userId: user.uid,
        role: 'model',
        content: resultText,
        createdAt: serverTimestamp()
      });

    } catch (error) {
      console.error('Chat error:', error);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col glass overflow-hidden rounded-3xl h-full border-white/5">
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8 text-white/40">
            <div className="p-4 bg-white/5 rounded-full mb-4">
              <MessageSquare className="h-10 w-10 text-liquid-cyan" />
            </div>
            <h3 className="text-xl font-bold mb-2 text-white">Start the Discussion</h3>
            <p className="max-w-xs text-sm">Ask anything about your syllabus. I&apos;ll search your notes first, then the web.</p>
          </div>
        )}

        <AnimatePresence>
          {messages.map((msg, idx) => (
            <motion.div
              key={msg.id || idx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              <div className={`p-2 rounded-xl h-fit ${msg.role === 'user' ? 'bg-liquid-cyan/20' : 'bg-white/10'}`}>
                {msg.role === 'user' ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4 text-liquid-cyan" />}
              </div>
              <div className={`max-w-[85%] rounded-2xl p-4 glass ${msg.role === 'user' ? 'bg-liquid-cyan/10 border-liquid-cyan/20' : 'bg-white/5 border-white/10'}`}>
                <div className="prose prose-invert prose-sm max-w-none">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      code({ node, inline, className, children, ...props }: any) {
                        const match = /language-(\w+)/.exec(className || '');
                        return !inline && match ? (
                          <SyntaxHighlighter
                            style={vscDarkPlus}
                            language={match[1]}
                            PreTag="div"
                            className="rounded-lg my-4"
                            {...props}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        ) : (
                          <code className={`${className} bg-white/10 px-1.5 py-0.5 rounded text-liquid-cyan`} {...props}>
                            {children}
                          </code>
                        );
                      }
                    }}
                  >
                    {msg.content}
                  </ReactMarkdown>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {isTyping && (
          <div className="flex gap-4">
            <div className="p-2 rounded-xl bg-white/10 animate-pulse">
              <Sparkles className="h-4 w-4 text-liquid-cyan" />
            </div>
            <div className="glass bg-white/5 p-4 rounded-2xl flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-liquid-cyan" />
              <span className="text-sm text-white/40 italic">Syncing local & global data...</span>
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <div className="p-6 pt-0">
        <div className="flex gap-2 text-[10px] uppercase tracking-[0.2em] font-bold text-white/20 mb-4 ml-2">
          <div className="flex items-center gap-1"><Database className="h-3 w-3" /> Materials</div>
          <div className="w-4 h-[1px] bg-white/10 mt-2" />
          <div className="flex items-center gap-1"><Globe className="h-3 w-3" /> Global</div>
        </div>
        <form onSubmit={handleSendMessage} className="relative group">
          <input
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask about your course materials..."
            className="glass-input pr-16 py-4 rounded-3xl"
          />
          <button 
            type="submit"
            disabled={isTyping || !inputText.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-liquid-cyan hover:text-white transition-all disabled:opacity-20 disabled:grayscale active:scale-75 z-10"
            title="Send Message"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </div>
    </div>
  );
}
