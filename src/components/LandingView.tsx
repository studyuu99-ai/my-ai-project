import React from 'react';
import { motion } from 'motion/react';
import { Heart, Sparkles, Mail } from 'lucide-react';
import { auth } from '../lib/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import AuthView from './AuthView';

interface LandingViewProps {
  onComplete: () => void;
}

export default function LandingView({ onComplete }: LandingViewProps) {
  const [error, setError] = React.useState<string | null>(null);
  const [showAuth, setShowAuth] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const handleGoogleStart = async () => {
    try {
      setLoading(true);
      setError(null);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      console.error("Google Sign in failed", error);
      setError("Google 로그인에 실패했습니다. " + (error.message || "다시 시도해주세요."));
    } finally {
      setLoading(false);
    }
  };

  if (showAuth) {
    return <AuthView onBack={() => setShowAuth(false)} />;
  }

  return (
    <div className="max-w-md mx-auto h-screen bg-brand-light flex flex-col items-center justify-center px-8 relative overflow-hidden">
      {/* Decorative Orbs */}
      <motion.div 
        animate={{ scale: [1, 1.2, 1], x: [0, 40, 0] }}
        transition={{ duration: 8, repeat: Infinity }}
        className="absolute top-[-10%] right-[-10%] w-80 h-80 bg-brand/20 rounded-full blur-3xl" 
      />
      <motion.div 
        animate={{ scale: [1.2, 1, 1.2], x: [0, -40, 0] }}
        transition={{ duration: 10, repeat: Infinity }}
        className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-accent-pink/30 rounded-full blur-3xl" 
      />

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center z-10 w-full"
      >
        <div className="w-24 h-24 bg-white rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 shadow-xl shadow-brand/10 border border-brand-light">
          <Heart className="w-12 h-12 text-brand fill-brand/20" />
        </div>
        
        <h1 className="text-4xl font-bold text-text-main mb-2 tracking-tight">마음쉼터</h1>
        <p className="text-text-muted font-medium mb-12">당신의 마음이 쉬어가는 곳</p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="bg-white/40 p-10 rounded-[40px] mb-16 border border-white/60 shadow-inner"
        >
          <p className="text-text-muted text-xl font-serif italic leading-relaxed">
            "오늘 마음은 어때요?"
          </p>
        </motion.div>

        <div className="space-y-4 w-full">
          <motion.button
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleGoogleStart}
            disabled={loading}
            className="w-full bg-brand text-white py-5 rounded-3xl font-bold shadow-2xl shadow-brand/20 flex items-center justify-center gap-2 text-lg disabled:opacity-50"
          >
            {loading ? (
              <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Sparkles size={20} />
                Google로 시작하기
              </>
            )}
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.02, y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowAuth(true)}
            disabled={loading}
            className="w-full bg-white text-brand py-5 rounded-3xl font-bold shadow-xl shadow-brand/10 border border-brand-light flex items-center justify-center gap-2 text-lg disabled:opacity-50"
          >
            <Mail size={20} />
            이메일로 시작하기
          </motion.button>

          {error && (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-rose-400 text-xs font-medium text-center bg-rose-50 p-2 rounded-xl"
            >
              {error}
            </motion.p>
          )}
        </div>
      </motion.div>
    </div>
  );
}
