import React, { useState, useEffect } from 'react';
import { 
  ChevronRight, 
  ShieldCheck, 
  LogOut, 
  Calendar, 
  Settings,
  BookHeart,
  Bell,
  Moon,
  User,
  Heart,
  Trash2,
  X,
  Activity
} from 'lucide-react';
import { UserProfile, ViewType } from '../types';
import { auth, db } from '../lib/firebase';
import { signOut } from 'firebase/auth';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';

interface MyPageViewProps {
  profile: UserProfile | null;
  setView: (view: ViewType) => void;
}

export default function MyPageView({ profile, setView }: MyPageViewProps) {
  const [stats, setStats] = useState({ diaryCount: 0, attendanceCount: 0 });
  const [showSettings, setShowSettings] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [localSettings, setLocalSettings] = useState(profile?.settings || {
    notifications: true,
    pushAlerts: true
  });

  useEffect(() => {
    async function fetchStats() {
      if (!auth.currentUser) return;
      try {
        const diarySnap = await getDocs(collection(db, 'users', auth.currentUser.uid, 'diaries'));
        setStats({
          diaryCount: diarySnap.size,
          attendanceCount: profile?.points ? Math.floor(profile.points / 10) : 0
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    }
    fetchStats();
  }, [profile]);

  const handleUpdateSettings = async (updates: Partial<typeof localSettings>) => {
    if (!auth.currentUser) return;
    const newSettings = { ...localSettings, ...updates };
    setLocalSettings(newSettings);
    
    try {
      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        settings: newSettings
      });
    } catch (error) {
      console.error('Failed to update settings:', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Logout failed', err);
    }
  };

  return (
    <div className="space-y-8 pb-10">
      <AnimatePresence>
        {showLogoutConfirm && (
          <ConfirmModal 
            onConfirm={handleLogout} 
            onCancel={() => setShowLogoutConfirm(false)} 
            title="로그아웃 하시겠습니까?"
            desc="쉼터에서의 기록은 계정에 안전하게 저장되어 있습니다."
          />
        )}
        {showSettings && (
          <SettingsModal 
            settings={localSettings} 
            onClose={() => setShowSettings(false)} 
            onUpdate={handleUpdateSettings}
            setView={setView}
          />
        )}
      </AnimatePresence>

      <header className="flex flex-col items-center">
        <div className="relative mb-4 group cursor-pointer">
          <motion.div 
            whileHover={{ scale: 1.05, rotate: 2 }}
            className="w-28 h-28 rounded-[2.5rem] bg-brand overflow-hidden shadow-2xl shadow-brand/20 border-4 border-white"
          >
             <img 
               src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.avatarSeed || profile?.uid || 'default'}`} 
               alt="avatar" 
             />
          </motion.div>
          <div className="absolute -bottom-2 -right-2 bg-accent-pink text-white p-2.5 rounded-2xl shadow-lg border-2 border-white">
            <ShieldCheck size={20} />
          </div>
        </div>
        <h3 className="text-2xl font-bold text-text-main tracking-tight">
          {profile?.nickname + '님'}
        </h3>
        <p className="text-text-label text-[10px] font-bold uppercase tracking-widest mt-1">
          {`LV. ${profile?.level} 치유 마스터`}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-4">
        <StatCard 
          icon={BookHeart} 
          label="총 일기" 
          value={`${stats.diaryCount}개`} 
          color="bg-[#F0EAFD]" 
          textColor="text-brand" 
        />
        <StatCard 
          icon={Calendar} 
          label="출석 횟수" 
          value={`${stats.attendanceCount}회`} 
          color="bg-[#FFF0F3]" 
          textColor="text-rose-400" 
        />
      </div>

      <div className="space-y-4">
        <motion.button 
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setView('analysis')}
          className="w-full bg-gradient-to-br from-brand to-brand-dark p-6 rounded-[2.5rem] text-white shadow-xl shadow-brand/20 relative overflow-hidden group"
        >
          <div className="relative z-10 flex items-center justify-between">
            <div className="text-left">
              <span className="text-[10px] uppercase font-black tracking-widest opacity-70">Deep Analysis</span>
              <h4 className="text-xl font-bold mt-1">마음 리포트 보기</h4>
              <p className="text-[11px] opacity-80 mt-1">당신의 감정 패턴을 확인해보세요.</p>
            </div>
            <div className="bg-white/20 p-3 rounded-2xl backdrop-blur-md">
              <Activity size={24} className="text-white" />
            </div>
          </div>
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
        </motion.button>

        <div className="pt-4">
          <h4 className="text-[10px] font-black text-text-label uppercase tracking-[0.2em] px-6 mb-2">환경 설정</h4>
          <div className="space-y-1">
            <MenuButton icon={Settings} label="설정 및 알림" onClick={() => setShowSettings(true)} />
            <MenuButton icon={ShieldCheck} label="계정 관리" onClick={() => setView('account')} />
            <button 
              onClick={() => setShowLogoutConfirm(true)}
              className="w-full flex items-center justify-between px-6 py-5 hover:bg-white rounded-[2rem] transition-all text-left group"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-400 group-hover:bg-rose-400 group-hover:text-white transition-colors">
                  <LogOut size={20} />
                </div>
                <span className="text-sm font-bold text-text-main group-hover:text-rose-400 transition-colors tracking-tight">로그아웃</span>
              </div>
              <ChevronRight size={18} className="text-text-label opacity-40" />
            </button>
          </div>
        </div>
      </div>

      <button className="w-full text-text-label opacity-40 text-[10px] font-bold uppercase tracking-widest py-4 hover:opacity-100 transition-opacity">
        계정 탈퇴하기
      </button>
    </div>
  );
}

function SettingsModal({ settings, onClose, onUpdate, setView }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[110] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="bg-white w-full max-w-sm rounded-[3rem] p-8 relative shadow-2xl overflow-hidden"
      >
        <button onClick={onClose} className="absolute top-6 right-6 text-text-label opacity-40 hover:opacity-100 p-2">
          <X size={24} />
        </button>

        <h3 className="text-xl font-bold text-text-main mb-8">환경 설정</h3>

        <div className="space-y-6">
          <SettingItem 
            icon={Bell} 
            label="알림 설정" 
            desc="새로운 메시지 및 알림 수신"
            active={settings.notifications}
            onToggle={() => onUpdate({ notifications: !settings.notifications })}
          />
          
          <div className="pt-4 border-t border-slate-100">
            <button 
              onClick={() => { setView('account'); onClose(); }}
              className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-slate-50 transition-colors text-left group"
            >
              <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-brand group-hover:text-white transition-colors">
                <User size={20} />
              </div>
              <div>
                <p className="text-sm font-bold text-text-main">계정 관리</p>
                <p className="text-[10px] text-text-label font-medium">프로필 및 비밀번호 변경</p>
              </div>
            </button>
            <button 
              onClick={() => { setView('account'); onClose(); }}
              className="w-full flex items-center gap-3 p-4 rounded-2xl hover:bg-rose-50 transition-colors text-left group text-rose-400"
            >
              <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center group-hover:bg-rose-400 group-hover:text-white transition-colors">
                <Trash2 size={20} />
              </div>
              <p className="text-sm font-bold">계정 삭제</p>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function SettingItem({ icon: Icon, label, desc, active, onToggle }: any) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex gap-4">
        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${active ? 'bg-brand/10 text-brand' : 'bg-slate-100 text-slate-400'}`}>
          <Icon size={20} />
        </div>
        <div>
          <p className="text-sm font-bold text-text-main">{label}</p>
          {desc && <p className="text-[10px] text-text-label font-medium">{desc}</p>}
        </div>
      </div>
      <button 
        onClick={onToggle}
        className={`w-12 h-6 rounded-full relative transition-colors ${active ? 'bg-brand' : 'bg-slate-200'}`}
      >
        <motion.div 
          animate={{ x: active ? 26 : 2 }}
          className="absolute top-1 left-0 w-4 h-4 bg-white rounded-full shadow-sm"
        />
      </button>
    </div>
  );
}

function ConfirmModal({ onConfirm, onCancel, title, desc }: any) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="bg-white w-full max-w-xs rounded-[2.5rem] p-8 text-center shadow-2xl"
      >
        <h3 className="text-xl font-bold text-text-main mb-2 tracking-tight">{title}</h3>
        {desc && <p className="text-sm text-text-muted mb-8 leading-relaxed font-medium">{desc}</p>}
        
        <div className="flex flex-col gap-2">
          <button 
            onClick={onConfirm}
            className="w-full bg-rose-400 text-white py-4 rounded-2xl font-bold shadow-lg shadow-rose-200"
          >
            확인
          </button>
          <button 
            onClick={onCancel}
            className="w-full bg-bg-soft text-text-label py-4 rounded-2xl font-bold"
          >
            취소
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function StatCard({ icon: Icon, label, value, color, textColor }: any) {
  return (
    <div className={`organic-card p-5 flex flex-col items-center ${color} border-white`}>
      <Icon size={18} className={`${textColor} mb-2 opacity-60`} />
      <p className={`text-[10px] font-bold ${textColor} uppercase mb-1 tracking-tighter`}>{label}</p>
      <span className="text-2xl font-bold text-text-main">{value}</span>
    </div>
  );
}

function MenuButton({ icon: Icon, label, value, onClick }: { icon: any, label: string, value?: string, onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center justify-between px-6 py-5 hover:bg-white rounded-[2rem] transition-all text-left group">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 rounded-2xl bg-bg-soft flex items-center justify-center text-text-label group-hover:bg-brand group-hover:text-white transition-colors">
          <Icon size={20} />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-text-main group-hover:text-brand transition-colors tracking-tight">{label}</span>
          {value && <span className="text-[10px] font-bold text-brand">{value}</span>}
        </div>
      </div>
      <ChevronRight size={18} className="text-text-label opacity-40 group-hover:text-brand transition-colors" />
    </button>
  );
}
