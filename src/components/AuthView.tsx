import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  Mail, 
  Lock, 
  User, 
  ChevronLeft, 
  AlertCircle,
  Eye,
  EyeOff,
  Sparkles
} from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  GoogleAuthProvider, 
  signInWithPopup, 
  updateProfile 
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

interface AuthViewProps {
  onBack: () => void;
}

export default function AuthView({ onBack }: AuthViewProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      setError(null);
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Check if profile exists, if not create it
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, {
        uid: user.uid,
        nickname: user.displayName || '익명',
        level: 1,
        points: 0,
        createdAt: new Date().toISOString()
      }, { merge: true });

    } catch (err: any) {
      console.error(err);
      setError('Google 로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        if (password !== confirmPassword) {
          throw new Error('비밀번호가 일치하지 않습니다.');
        }
        if (!nickname.trim()) {
          throw new Error('닉네임을 입력해주세요.');
        }

        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Update profile
        await updateProfile(user, { displayName: nickname });

        // Save to Firestore
        const path = `users/${user.uid}`;
        try {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            nickname: nickname,
            level: 1,
            points: 0,
            createdAt: new Date().toISOString()
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, path);
        }
      }
    } catch (err: any) {
      console.error(err);
      let message = '인증에 실패했습니다.';
      if (err.code === 'auth/email-already-in-use') message = '이미 사용 중인 이메일입니다.';
      if (err.code === 'auth/weak-password') message = '비밀번호가 너무 약합니다.';
      if (err.code === 'auth/invalid-email') message = '유효하지 않은 이메일 형식입니다.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') message = '이메일 또는 비밀번호가 틀렸습니다.';
      setError(err.message || message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto h-screen bg-bg-soft flex flex-col p-6 overflow-y-auto scrollbar-none">
      <header className="flex items-center justify-between mb-8">
        <button 
          onClick={onBack}
          className="p-3 bg-white rounded-2xl shadow-sm border border-brand-light transition-colors group"
        >
          <ChevronLeft size={20} className="text-brand group-hover:-translate-x-1 transition-transform" />
        </button>
        <span className="text-sm font-bold text-text-muted">마음쉼터</span>
        <div className="w-10" />
      </header>

      <div className="flex-1 flex flex-col">
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-white rounded-[2rem] flex items-center justify-center mx-auto mb-6 shadow-xl border border-brand-light">
            <Heart className="w-10 h-10 text-brand fill-brand/10" />
          </div>
          <h2 className="text-3xl font-bold text-text-main tracking-tight mb-2">
            {isLogin ? '다시 만나서 반가워요' : '새로운 마음의 시작'}
          </h2>
          <p className="text-text-muted font-medium">
            {isLogin ? '로그인하여 마음 기록을 이어가세요' : '함께 마음을 돌보는 쉼터를 만들어요'}
          </p>
        </div>

        <div className="bg-white/60 p-1.5 rounded-[2rem] flex mb-8 border border-white/80 shadow-inner">
          <button 
            onClick={() => { setIsLogin(true); setError(null); }}
            className={`flex-1 py-3 rounded-[1.7rem] font-bold text-sm transition-all ${isLogin ? 'bg-white shadow-md text-brand' : 'text-text-label opacity-60'}`}
          >
            로그인
          </button>
          <button 
            onClick={() => { setIsLogin(false); setError(null); }}
            className={`flex-1 py-3 rounded-[1.7rem] font-bold text-sm transition-all ${!isLogin ? 'bg-white shadow-md text-brand' : 'text-text-label opacity-60'}`}
          >
            회원가입
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            {!isLogin && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="relative"
              >
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-text-label opacity-40">
                  <User size={18} />
                </div>
                <input 
                  type="text"
                  placeholder="닉네임"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  maxLength={50}
                  className="w-full bg-white/50 border border-brand-light/50 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-all font-medium"
                  required={!isLogin}
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-text-label opacity-40">
              <Mail size={18} />
            </div>
            <input 
              type="email"
              placeholder="이메일 주소"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-white/50 border border-brand-light/50 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-all font-medium"
              required
            />
          </div>

          <div className="relative">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-text-label opacity-40">
              <Lock size={18} />
            </div>
            <input 
              type={showPassword ? "text" : "password"}
              placeholder="비밀번호"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white/50 border border-brand-light/50 rounded-2xl py-4 pl-12 pr-12 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-all font-medium"
              required
            />
            <button 
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-text-label opacity-40 hover:opacity-100 transition-opacity"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <AnimatePresence mode="wait">
            {!isLogin && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="relative"
              >
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-text-label opacity-40">
                  <Lock size={18} />
                </div>
                <input 
                  type={showPassword ? "text" : "password"}
                  placeholder="비밀번호 확인"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white/50 border border-brand-light/50 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-brand/30 transition-all font-medium"
                  required={!isLogin}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-rose-50 text-rose-400 text-xs font-bold p-4 rounded-2xl flex items-center gap-2 border border-rose-100"
            >
              <AlertCircle size={14} />
              {error}
            </motion.div>
          )}

          <motion.button
            whileHover={{ scale: 1.01, y: -2 }}
            whileTap={{ scale: 0.99 }}
            type="submit"
            disabled={loading}
            className="w-full bg-brand text-white py-5 rounded-[2rem] font-bold shadow-xl shadow-brand/20 text-lg flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Sparkles size={20} />
                {isLogin ? '로그인하기' : '회원가입 완료'}
              </>
            )}
          </motion.button>
        </form>

        <div className="relative my-10">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-brand-light/50"></div>
          </div>
          <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold text-text-label opacity-40">
            <span className="bg-bg-soft px-4">또는</span>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.01, y: -2 }}
          whileTap={{ scale: 0.99 }}
          onClick={handleGoogleLogin}
          type="button"
          disabled={loading}
          className="w-full bg-white text-text-main py-5 rounded-[2rem] font-bold shadow-lg border border-brand-light flex items-center justify-center gap-3 text-lg mb-8"
        >
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-6 h-6" />
          Google로 시작하기
        </motion.button>
      </div>
    </div>
  );
}
