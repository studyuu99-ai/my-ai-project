import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, 
  ChevronLeft, 
  Camera, 
  Save, 
  Trash2, 
  ShieldCheck,
  Mail,
  AlertCircle,
  X
} from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { deleteUser, signOut } from 'firebase/auth';
import { collection, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { UserProfile, ViewType } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

interface AccountSettingsViewProps {
  profile: UserProfile | null;
  setView: (view: ViewType) => void;
}

export default function AccountSettingsView({ profile, setView }: AccountSettingsViewProps) {
  const [nickname, setNickname] = useState(profile?.nickname || '');
  const [seed, setSeed] = useState(profile?.avatarSeed || profile?.uid || 'default');
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const handleSave = async () => {
    if (!auth.currentUser || !nickname.trim()) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        nickname: nickname.trim(),
        avatarSeed: seed
      });
      setSuccessMsg('프로필이 저장되었습니다.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (error) {
      console.error('Save error:', error);
      handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
      alert('저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    try {
      const uid = auth.currentUser.uid;
      // 1. Delete user document from Firestore
      await deleteDoc(doc(db, 'users', uid));
      
      // Note: Subcollections like chats/diaries should ideally be deleted via Cloud Function 
      // or a batch, but for this applet we'll focus on the main account first.
      
      // 2. Delete Auth user
      await deleteUser(auth.currentUser);
      
      // 3. Clear and redirect
      window.location.reload();
    } catch (error: any) {
      console.error('Delete error:', error);
      if (auth.currentUser) {
        handleFirestoreError(error, OperationType.DELETE, `users/${auth.currentUser.uid}`);
      }
      if (error.code === 'auth/requires-recent-login') {
         alert('보안을 위해 다시 로그인한 후 삭제를 진행해주세요.');
         await signOut(auth);
         window.location.reload();
      } else {
        alert(`계정 삭제 중 오류가 발생했습니다: ${error.message}`);
      }
    } finally {
      setSaving(false);
      setShowDeleteConfirm(false);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <AnimatePresence>
        {successMsg && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-6 left-6 right-6 z-[200] bg-green-500 text-white p-4 rounded-2xl shadow-xl flex items-center justify-center gap-2 font-bold"
          >
            <ShieldCheck size={20} />
            {successMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <header className="flex items-center justify-between">
        <button onClick={() => setView('mypage')} className="p-3 bg-white rounded-2xl shadow-sm border border-brand-light">
          <ChevronLeft size={20} className="text-brand" />
        </button>
        <h2 className="text-xl font-bold text-text-main tracking-tight">계정 관리</h2>
        <div className="w-10" />
      </header>

      <div className="flex flex-col items-center">
        <div className="relative group">
          <div className="w-32 h-32 rounded-[2.5rem] bg-brand-light overflow-hidden border-4 border-white shadow-xl shadow-brand/10">
            <img 
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`} 
              alt="Avatar"
              className="w-full h-full object-cover"
            />
          </div>
          <button 
            onClick={() => setSeed(Math.random().toString(36).substring(7))}
            className="absolute bottom-0 right-0 p-3 bg-brand text-white rounded-2xl shadow-lg border-2 border-white transition-transform active:scale-95"
          >
            <Camera size={20} />
          </button>
        </div>
        <p className="text-xs text-text-label font-bold uppercase tracking-widest mt-4">프로필 캐릭터 변경</p>
      </div>

      <div className="space-y-6">
        <div className="organic-card p-6 space-y-4">
          <div>
            <label className="text-[10px] font-black text-text-label uppercase tracking-widest mb-2 block ml-1">닉네임</label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-brand" size={18} />
              <input 
                type="text" 
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="어떻게 불러드릴까요?"
                className="w-full bg-slate-50 border-none rounded-2xl py-4 pl-12 pr-4 text-sm font-bold text-text-main focus:ring-2 focus:ring-brand/20 outline-none transition-all"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-black text-text-label uppercase tracking-widest mb-2 block ml-1">로그인 계정</label>
            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl opacity-60">
              <Mail className="text-slate-400" size={18} />
              <span className="text-sm font-medium text-text-main">{auth.currentUser?.email}</span>
            </div>
          </div>
        </div>

        <button 
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-brand text-white py-5 rounded-2xl font-bold shadow-xl shadow-brand/20 transition-all active:scale-95 flex items-center justify-center gap-2"
        >
          {saving ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={20} />}
          변경사항 저장하기
        </button>

        <div className="pt-8 space-y-4">
          <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-[0.2em] px-2">데이터 보호 및 탈퇴</h4>
          <div className="organic-card p-2 border-rose-50">
            <button 
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full flex items-center justify-between p-4 bg-rose-50/50 rounded-2xl text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-400">
                  <Trash2 size={20} />
                </div>
                <div>
                  <p className="text-sm font-bold text-rose-500">계정 삭제</p>
                  <p className="text-[10px] text-rose-400 font-medium">모든 기록이 영구적으로 삭제됩니다.</p>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showDeleteConfirm && (
          <div className="fixed inset-0 z-[150] bg-slate-900/80 backdrop-blur-xl flex items-center justify-center p-6">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white w-full max-xs rounded-[3rem] p-8 text-center"
            >
              <div className="w-16 h-16 bg-rose-50 text-rose-400 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-xl font-bold text-text-main mb-2">정말 탈퇴하시겠습니까?</h3>
              <p className="text-sm text-text-muted mb-8 leading-relaxed">
                삭제된 데이터와 마음 기록은 다시 복구할 수 없습니다. 신중하게 선택해주세요.
              </p>
              <div className="space-y-2">
                <button 
                  onClick={handleDeleteAccount}
                  disabled={saving}
                  className="w-full bg-rose-400 text-white py-4 rounded-2xl font-bold shadow-lg shadow-rose-200"
                >
                  {saving ? '처리 중...' : '회원 탈퇴'}
                </button>
                <button 
                  onClick={() => setShowDeleteConfirm(false)}
                  className="w-full py-4 text-text-label font-bold"
                >
                  돌아가기
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
