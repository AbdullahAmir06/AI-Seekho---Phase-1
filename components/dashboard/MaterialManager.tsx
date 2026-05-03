'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/components/auth/AuthProvider';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { useDropzone } from 'react-dropzone';
import { extractTextFromPDF } from '@/lib/pdf-utils';
import { FileText, Upload, Trash2, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export function MaterialManager({ course }: { course: any }) {
  const { user } = useAuth();
  const [materials, setMaterials] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!course?.id || !user) return;
    const path = 'materials';
    const q = query(
      collection(db, path), 
      where('courseId', '==', course.id),
      where('ownerId', '==', user.uid)
    );
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMaterials(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
    return () => unsubscribe();
  }, [course?.id, user]);

  const onDrop = async (acceptedFiles: File[]) => {
    if (!user || acceptedFiles.length === 0) return;
    setIsUploading(true);
    setUploadError(null);

    const path = 'materials';
    for (const file of acceptedFiles) {
      if (file.type !== 'application/pdf') {
        setUploadError('Only PDF files are supported currently.');
        continue;
      }
      try {
        const text = await extractTextFromPDF(file);
        await addDoc(collection(db, path), {
          courseId: course.id,
          title: file.name,
          content: text.substring(0, 100000), // Safety limit for text size
          type: 'pdf',
          ownerId: user.uid,
          createdAt: serverTimestamp()
        });
      } catch (error) {
        setUploadError(error instanceof Error ? error.message : 'Upload failed');
        console.error('Upload Error:', error);
      }
    }
    setIsUploading(false);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    multiple: true
  });

  const handleDeleteMaterial = async (id: string) => {
    const path = `materials/${id}`;
    try {
      await deleteDoc(doc(db, 'materials', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  return (
    <div className="space-y-8 h-full flex flex-col">
      <div 
        {...getRootProps()} 
        className={`glass h-48 border-dashed border-2 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 ${isDragActive ? 'border-liquid-cyan bg-liquid-cyan/10 scale-[1.02]' : 'border-white/10 hover:border-white/20'}`}
      >
        <input {...getInputProps()} />
        {isUploading ? (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-10 w-10 animate-spin text-liquid-cyan" />
            <p className="text-white/60 font-medium">Extracting intelligence from materials...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <div className="p-3 bg-white/5 rounded-full">
              <Upload className="h-8 w-8 text-white/40" />
            </div>
            <div className="text-center">
              <p className="font-semibold text-lg">Drop lecture notes or PDFs</p>
              <p className="text-white/40 text-sm">Click or drag & drop to upload</p>
            </div>
          </div>
        )}
      </div>

      {uploadError && (
        <motion.div 
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm"
        >
          <AlertCircle className="h-5 w-5" />
          {uploadError}
        </motion.div>
      )}

      <div className="flex-1 space-y-4 overflow-y-auto pb-4">
        <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-white/30 px-2">Uploaded KnowledgeBase</h3>
        {materials.length === 0 ? (
          <div className="glass flex flex-col items-center justify-center p-12 text-white/20">
            <FileText className="h-12 w-12 mb-4 opacity-50" />
            <p className="font-medium">No materials yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AnimatePresence>
              {materials.map((mat) => (
                <motion.div
                  key={mat.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="glass-card flex items-center justify-between group py-4"
                >
                  <div className="flex items-center gap-4 overflow-hidden">
                    <div className="p-2 bg-liquid-cyan/10 rounded-lg">
                      <FileText className="h-5 w-5 text-liquid-cyan" />
                    </div>
                    <div className="overflow-hidden">
                      <h4 className="font-medium truncate text-white/90">{mat.title}</h4>
                      <p className="text-[10px] text-white/30 uppercase tracking-widest flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3 text-green-500" />
                        Text Extracted
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => handleDeleteMaterial(mat.id)}
                    className="p-2 text-white/20 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
