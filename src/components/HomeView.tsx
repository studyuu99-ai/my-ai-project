import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  MessageSquare, 
  BookHeart, 
  PawPrint, 
  Phone, 
  ChevronRight, 
  Sparkles,
  Heart,
  Activity
} from 'lucide-react';
import { UserProfile, ViewType, Pet } from '../types';
import { doc, updateDoc, collection, query, limit, getDocs } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

interface HomeViewProps {
  setView: (view: ViewType) => void;
  profile: UserProfile | null;
}

// Re-using the PetCharacter logic simplified for preview
function MiniPetPreview({ type, mood }: { type: any, mood: 'happy' | 'sad' }) {
  const colors = {
    dog: { main: '#E6B9A6', light: '#F4E0AF', accent: '#4D455D' },
    cat: { main: '#B1AFFF', light: '#D5D4FB', accent: '#4D455D' },
    rabbit: { main: '#FFD1DC', light: '#FFF0F3', accent: '#4D455D' },
    hamster: { main: '#FDF6E3', light: '#FFFBEB', accent: '#4D455D' }
  };
  const c = colors[type as keyof typeof colors] || colors.rabbit;

  return (
    <div className="relative w-32 h-32 flex items-center justify-center">
      <svg width="100" height="100" viewBox="0 0 200 200" className="drop-shadow-lg">
        <motion.g animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 3 }}>
          <ellipse cx="100" cy="150" rx="55" ry="45" fill={c.main} />
          <circle cx="100" cy="100" r="45" fill={c.main} />
          <ellipse cx="100" cy="118" rx="22" ry="14" fill={c.light} />
          <circle cx="100" cy="112" r="5" fill={c.accent} />
          <circle cx="85" cy="100" r={4} fill={c.accent} />
          <circle cx="115" cy="100" r={4} fill={c.accent} />
        </motion.g>
      </svg>
    </div>
  );
}

export default function HomeView({ setView, profile }: HomeViewProps) {
  const [pet, setPet] = useState<Pet | null>(null);

  useEffect(() => {
    async function fetchPet() {
      if (!auth.currentUser) return;
      const path = `users/${auth.currentUser.uid}/pets`;
      try {
        const q = query(collection(db, 'users', auth.currentUser.uid, 'pets'), limit(1));
        const snap = await getDocs(q);
        if (!snap.empty) {
          setPet({ id: snap.docs[0].id, ...snap.docs[0].data() } as Pet);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }
    }
    fetchPet();
  }, [profile]);

  const cards = [
    { 
      id: 'analysis', 
      title: '마음 보고서', 
      desc: 'AI가 분석한 나의 마음', 
      icon: Activity, 
      color: 'bg-[#F0EAFD] text-brand',
      action: () => setView('analysis')
    },
    { 
      id: 'chat', 
      title: 'AI 상담소', 
      desc: '마음이와 대화하기', 
      icon: MessageSquare, 
      color: 'bg-white text-brand',
      action: () => setView('chat')
    },
    { 
      id: 'diary', 
      title: '감정 기록', 
      desc: '오늘의 조각 남기기', 
      icon: BookHeart, 
      color: 'bg-[#FFF0F3] text-rose-400',
      action: () => setView('diary')
    },
    { 
      id: 'test', 
      title: '심리 검사', 
      desc: '나의 성향 분석하기', 
      icon: Heart, 
      color: 'bg-[#FDF6E3] text-amber-500',
      action: () => setView('test')
    },
    { 
      id: 'counsel', 
      title: '전화 상담', 
      desc: '목소리가 필요할 때', 
      icon: Phone, 
      color: 'bg-[#E3F6FD] text-sky-500',
      action: () => setView('counsel')
    },
  ];

  const handleCheckIn = async () => {
    if (!profile || !auth.currentUser) return;
    
    // Simple check-in: Give 10 points and update lastCheckIn
    const userDoc = doc(db, 'users', auth.currentUser.uid);
    try {
      const nextPoints = (profile.points || 0) + 10;
      const nextLevel = Math.floor(nextPoints / 100) + 1;
      await updateDoc(userDoc, {
        points: nextPoints,
        level: nextLevel,
        lastCheckIn: new Date().toISOString()
      });
      alert('출석 체크가 완료되었습니다! 10P가 적립되었습니다.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${auth.currentUser.uid}`);
    }
  };

  const isCheckedInToday = profile?.lastCheckIn && 
    new Date(profile.lastCheckIn).toDateString() === new Date().toDateString();

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="flex items-center justify-between">
        <div>
          <p className="text-text-label text-sm font-bold uppercase tracking-wider mb-0.5">
            {new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })}
          </p>
          <h2 className="text-2xl font-bold text-text-main">오늘 마음은 어때요?</h2>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center border border-white shadow-sm overflow-hidden p-0.5 transition-colors">
            <img 
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profile?.uid || 'default'}`} 
              alt="avatar" 
            />
          </div>
        </div>
      </header>

      {/* Pet Card */}
      <motion.div 
        onClick={() => setView('pet')}
        className="organic-card p-6 flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer bg-gradient-to-br from-[#FFF0F3] to-white transition-colors"
      >
        <div className="absolute top-3 left-4 glass-pill">
          <span className="text-[10px] font-bold text-brand-dark uppercase tracking-tight">
            {pet ? `LV. ${pet.level} ${pet.name}` : `동물 친구를 만나보세요`}
          </span>
        </div>
        <div className="mt-4">
          <MiniPetPreview type={pet?.type || 'rabbit'} mood="happy" />
        </div>
        <p className="mt-2 text-text-muted font-medium serif-quote">
          {pet ? `"당신을 기다리고 있었어요!"` : `"새로운 친구가 필요해요"`}
        </p>
        <div className="flex gap-2 mt-4 w-full px-8">
          <div className="h-1 flex-1 bg-white/40 rounded-full overflow-hidden border border-white/60">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: pet ? `${pet.happiness}%` : '0%' }}
              className="h-full bg-brand" 
            />
          </div>
        </div>
      </motion.div>

      {/* Activity Grid */}
      <div className="grid grid-cols-2 gap-3">
        {cards.filter(c => c.id !== 'test').map((card, idx) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            onClick={card.action}
            className={`${card.color} p-5 rounded-[2.5rem] border border-white flex flex-col items-start gap-3 cursor-pointer hover:shadow-sm transition-all`}
          >
            <div className="w-10 h-10 bg-white rounded-2xl flex items-center justify-center shadow-sm">
              <card.icon size={20} />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-text-main text-sm">{card.title}</span>
              <span className="text-[10px] font-medium text-text-muted opacity-80">{card.desc}</span>
            </div>
          </motion.div>
        ))}
        
        {/* Psych Test - Full Width & Special Styling */}
        {cards.filter(c => c.id === 'test').map((card) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={card.action}
            className="col-span-2 bg-[#FDF6E3] p-6 rounded-[2.5rem] border border-white flex items-center gap-6 cursor-pointer hover:shadow-md transition-all group"
          >
            <div className="w-16 h-16 bg-white rounded-3xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
              <card.icon size={32} className="text-amber-500" />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-text-main text-lg">{card.title}</h4>
              <p className="text-xs font-medium text-text-muted opacity-80">{card.desc}</p>
            </div>
            <div className={`p-3 bg-white rounded-2xl shadow-sm transition-colors`}>
              <ChevronRight className="text-amber-500" size={20} />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Today's Comfort */}
      <div className="bg-white/60 backdrop-blur-sm p-6 rounded-[32px] border border-brand-light transition-colors">
          <p className="text-[10px] text-text-label font-bold uppercase tracking-widest mb-2">오늘의 위로</p>
          <p className="serif-quote text-[#6D5D94]">
            "폭풍이 지난 뒤에는 반드시 맑은 하늘이 찾아온답니다. 오늘 하루도 정말 고생 많았어요."
          </p>
      </div>
    </div>
  );
}
