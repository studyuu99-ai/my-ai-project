import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  Utensils, 
  Bath, 
  Gamepad2, 
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Info
} from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { collection, query, limit, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, getDocs } from 'firebase/firestore';
import { Pet, PetType } from '../types';

export default function PetView() {
  const [pet, setPet] = useState<Pet | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [lastAction, setLastAction] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(collection(db, 'users', auth.currentUser.uid, 'pets'), limit(1));
    const path = `users/${auth.currentUser.uid}/pets`;
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const petData = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Pet;
        setPet(petData);
      } else {
        setPet(null);
      }
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    });

    return () => unsubscribe();
  }, []);

  const createPet = async (type: PetType, name: string) => {
    if (!auth.currentUser) return;
    const petCol = collection(db, 'users', auth.currentUser.uid, 'pets');
    const path = `users/${auth.currentUser.uid}/pets`;
    try {
      await addDoc(petCol, {
        userId: auth.currentUser.uid,
        type,
        name,
        level: 1,
        happiness: 80,
        hunger: 50,
        cleanliness: 100,
        lastActionAt: new Date().toISOString()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  };

  const performAction = async (action: 'feed' | 'wash' | 'play') => {
    if (!pet || !auth.currentUser) return;

    setLastAction(action);
    setTimeout(() => setLastAction(null), 1000);

    const updates: Partial<Pet> = {
      lastActionAt: new Date().toISOString()
    };

    let feedback = "";
    if (action === 'feed') {
      updates.hunger = Math.max(0, pet.hunger - 20);
      updates.happiness = Math.min(100, pet.happiness + 5);
      feedback = "냠냠! 맛있어요!";
    } else if (action === 'wash') {
      updates.cleanliness = 100;
      updates.happiness = Math.min(100, pet.happiness + 10);
      feedback = "뽀득뽀득 시원해요!";
    } else if (action === 'play') {
      updates.happiness = Math.min(100, pet.happiness + 20);
      updates.hunger = Math.min(100, pet.hunger + 10);
      feedback = "꺄아! 너무 즐거워요!";
    }

    setActionFeedback(feedback);
    setTimeout(() => setActionFeedback(null), 2000);

    const path = `users/${auth.currentUser.uid}/pets/${pet.id}`;
    try {
      const petDoc = doc(db, 'users', auth.currentUser.uid, 'pets', pet.id);
      await updateDoc(petDoc, updates);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-400">Loading your friend...</div>;

  if (!pet) {
    return <PetSelection onSelect={createPet} />;
  }

  return (
    <div className="flex flex-col h-full space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-text-main">{pet.name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="bg-brand-light text-brand text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-tighter">Lv.{pet.level}</span>
            <span className="text-text-label text-xs font-semibold">당신의 소중한 친구</span>
          </div>
        </div>
        <button className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-text-label border border-brand-light shadow-sm">
          <Info size={18} />
        </button>
      </header>

      {/* Main Pet Area */}
      <div className="flex-1 organic-card p-4 relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-brand-light/30 to-white/40">
        <div className="absolute top-6 left-6 flex flex-col gap-3">
            <StatBar icon={Heart} value={pet.happiness} color="bg-accent-pink" />
            <StatBar icon={Utensils} value={100 - pet.hunger} color="bg-accent-yellow" />
            <StatBar icon={Bath} value={pet.cleanliness} color="bg-accent-blue" />
        </div>

        {/* Character Rendering with "3D Feel" */}
        <div className="relative w-64 h-64 flex items-center justify-center">
           <AnimatePresence>
            {actionFeedback && (
              <motion.div 
                initial={{ opacity: 0, y: 0 }}
                animate={{ opacity: 1, y: -80 }}
                exit={{ opacity: 0 }}
                className="absolute top-0 bg-white/90 backdrop-blur-sm px-4 py-2 rounded-2xl shadow-sm border border-brand/20 text-brand font-bold text-sm z-20"
              >
                {actionFeedback}
              </motion.div>
            )}
           </AnimatePresence>

           <PetCharacter type={pet.type} mood={pet.happiness > 50 ? 'happy' : 'sad'} lastAction={lastAction} />
           
           {/* Shadow */}
           <motion.div 
              animate={{ scale: [1, 1.1, 1], opacity: [0.1, 0.15, 0.1] }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="absolute bottom-4 w-32 h-6 bg-black rounded-[100%] blur-md -z-10" 
           />
        </div>

        <div className="absolute bottom-6 flex gap-4">
          <ActionButton onClick={() => performAction('feed')} icon={Utensils} label="먹이주기" />
          <ActionButton onClick={() => performAction('wash')} icon={Bath} label="씻기기" />
          <ActionButton onClick={() => performAction('play')} icon={Gamepad2} label="놀아주기" />
        </div>
      </div>
    </div>
  );
}

function StatBar({ icon: Icon, value, color }: { icon: any, value: number, color: string }) {
  return (
    <div className="flex items-center gap-2 bg-white/50 backdrop-blur-sm rounded-full p-1 pr-3 border border-white">
      <div className={`p-1.5 rounded-full ${color} text-white`}>
        <Icon size={12} />
      </div>
      <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className={`h-full ${color}`} 
        />
      </div>
    </div>
  );
}

function ActionButton({ onClick, icon: Icon, label }: { onClick: () => void, icon: any, label: string }) {
  return (
    <motion.button
      whileHover={{ y: -5 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="flex flex-col items-center gap-1 group"
    >
      <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-brand/20 group-hover:bg-brand-light transition-all border border-slate-50">
        <Icon size={24} className="text-slate-600 group-hover:text-brand" />
      </div>
      <span className="text-[10px] font-bold text-slate-500">{label}</span>
    </motion.button>
  );
}

// 2.5D Style Character Renderer - Procedural SVG
function PetCharacter({ type, mood, lastAction }: { type: PetType, mood: 'happy' | 'sad', lastAction: string | null }) {
  const [isBlinking, setIsBlinking] = useState(false);
  const [isPatting, setIsPatting] = useState(false);
  const [actionAnim, setActionAnim] = useState<string | null>(null);

  useEffect(() => {
    if (lastAction) {
      setActionAnim(lastAction);
      setTimeout(() => setActionAnim(null), 1000);
    }
  }, [lastAction]);

  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 150);
    }, 3500 + Math.random() * 3000);
    return () => clearInterval(blinkInterval);
  }, []);

  const handlePat = () => {
    setIsPatting(true);
    setTimeout(() => setIsPatting(false), 1200);
  };

  const colors = {
    dog: { main: '#E6B9A6', light: '#F4E0AF', accent: '#4D455D', blush: '#FFB7B7' },
    cat: { main: '#B1AFFF', light: '#D5D4FB', accent: '#4D455D', blush: '#FFB7B7' },
    rabbit: { main: '#FFD1DC', light: '#FFF0F3', accent: '#4D455D', blush: '#FFB7B7' },
    hamster: { main: '#FDF6E3', light: '#FFFBEB', accent: '#4D455D', blush: '#FFB7B7' }
  };

  const c = colors[type];

  const getHeadAnim = () => {
    if (actionAnim === 'feed') return { y: [0, 8, 0], rotate: [0, -5, 5, 0] };
    if (actionAnim === 'play') return { y: [0, -20, 0], scale: [1, 1.15, 1], rotate: [0, 10, -10, 0] };
    if (actionAnim === 'wash') return { rotate: [0, 15, -15, 0], x: [0, 5, -5, 0] };
    if (isPatting) return { scale: [1, 1.05, 1], y: [0, 2, 0] };
    return { y: [0, -4, 0], rotateX: [-3, 3, -3] };
  };

  return (
    <motion.div 
      onClick={handlePat}
      className="relative cursor-pointer select-none"
      whileHover={{ scale: 1.02 }}
    >
      {/* Interaction Feedback Icons */}
      <AnimatePresence>
        {actionAnim && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5, y: 0 }}
            animate={{ opacity: 1, scale: 1, y: -120 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div className="bg-white/90 backdrop-blur-md rounded-full p-4 shadow-2xl border border-brand/20">
              {actionAnim === 'feed' && <Utensils className="text-amber-500" size={32} />}
              {actionAnim === 'wash' && <Bath className="text-sky-500" size={32} />}
              {actionAnim === 'play' && <Gamepad2 className="text-brand" size={32} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Heart Particles for Patting */}
      <AnimatePresence>
        {isPatting && (
          <div className="absolute inset-0 pointer-events-none">
            {[1,2,3,4,5].map(i => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                animate={{ 
                  opacity: [0, 1, 0], 
                  scale: [0.5, 1.5, 0.8],
                  x: [(i-3)*30, (i-3)*50],
                  y: [-20, -150] 
                }}
                transition={{ duration: 1.2, delay: i * 0.1 }}
                className="absolute top-0 left-1/2 text-rose-400"
              >
                <Heart size={20} fill="currentColor" />
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      <svg width="280" height="280" viewBox="0 0 200 200" className="drop-shadow-[0_20px_50px_rgba(0,0,0,0.1)]">
        {/* Tail Animation */}
        <motion.path 
          d={type === 'dog' ? "M130 160 Q170 140 160 100" : type === 'cat' ? "M130 160 Q180 120 140 80" : "M125 165 Q135 155 130 145"}
          stroke={c.main}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
          animate={{ 
            rotate: (actionAnim === 'play' || isPatting) ? [-30, 30, -30] : [-10, 15, -10],
            scale: (actionAnim === 'play') ? [1, 1.2, 1] : 1
          }}
          transition={{ repeat: Infinity, duration: (actionAnim === 'play' || isPatting) ? 0.4 : 2, ease: "easeInOut" }}
          style={{ originX: "130px", originY: "160px" }}
        />

        {/* Ears */}
        {type === 'rabbit' && (
          <>
            <motion.path d="M75 80 Q65 10 90 40" fill={c.main} animate={{ rotate: [-8, 8, -8] }} transition={{ repeat: Infinity, duration: 4 }} style={{ originX: "75px", originY: "80px" }} />
            <motion.path d="M125 80 Q135 10 110 40" fill={c.main} animate={{ rotate: [8, -8, 8] }} transition={{ repeat: Infinity, duration: 4 }} style={{ originX: "125px", originY: "80px" }} />
          </>
        )}
        {type === 'dog' && (
          <>
            <motion.path d="M65 75 Q40 60 55 110" fill={c.main} animate={{ rotate: [-5, 15, -5] }} transition={{ repeat: Infinity, duration: 3 }} style={{ originX: "65px", originY: "75px" }} />
            <motion.path d="M135 75 Q160 60 145 110" fill={c.main} animate={{ rotate: [5, -15, 5] }} transition={{ repeat: Infinity, duration: 3 }} style={{ originX: "135px", originY: "75px" }} />
          </>
        )}
        {type === 'cat' && (
          <>
            <motion.path d="M65 80 L55 35 L95 65 Z" fill={c.main} animate={{ rotate: [-3, 3, -3] }} transition={{ repeat: Infinity, duration: 4 }} />
            <motion.path d="M135 80 L145 35 L105 65 Z" fill={c.main} animate={{ rotate: [3, -3, 3] }} transition={{ repeat: Infinity, duration: 4 }} />
          </>
        )}
        {type === 'hamster' && (
          <>
            <circle cx="75" cy="65" r="10" fill={c.main} />
            <circle cx="125" cy="65" r="10" fill={c.main} />
          </>
        )}

        {/* Body */}
        <motion.ellipse 
          cx="100" cy="150" rx="55" ry="45" 
          fill={c.main}
          animate={{ scaleY: [1, 0.96, 1], scaleX: [1, 1.02, 1] }}
          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        />

        {/* Head Group */}
        <motion.g
          animate={getHeadAnim()}
          transition={actionAnim || isPatting ? { duration: 0.6 } : { repeat: Infinity, duration: 4, ease: "easeInOut" }}
        >
          <circle cx="100" cy="100" r="45" fill={c.main} />
          
          {/* Muzzle */}
          <ellipse cx="100" cy="118" rx="22" ry="14" fill={c.light} />
          
          {/* Nose */}
          <motion.circle 
            cx="100" cy="112" r="5" fill={c.accent} 
            animate={actionAnim === 'feed' ? { scale: [1, 1.3, 1] } : {}}
          />
          
          {/* Mouth */}
          {mood === 'happy' || isPatting ? (
            <path d="M92 122 Q100 132 108 122" stroke={c.accent} fill="none" strokeWidth="2.5" strokeLinecap="round" />
          ) : (
            <path d="M94 125 Q100 120 106 125" stroke={c.accent} fill="none" strokeWidth="2.5" strokeLinecap="round" />
          )}

          {/* Eyes */}
          {isBlinking || isPatting ? (
            <>
              <motion.path d="M78 100 Q85 92 92 100" stroke={c.accent} strokeWidth="3" fill="none" strokeLinecap="round" />
              <motion.path d="M108 100 Q115 92 122 100" stroke={c.accent} strokeWidth="3" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <motion.circle 
                cx="85" cy="100" 
                r={mood === 'happy' ? 5 : 4} 
                fill={c.accent} 
                animate={actionAnim === 'play' ? { scale: [1, 1.3, 1] } : {}} 
              />
              <motion.circle 
                cx="115" cy="100" 
                r={mood === 'happy' ? 5 : 4} 
                fill={c.accent} 
                animate={actionAnim === 'play' ? { scale: [1, 1.3, 1] } : {}} 
              />
              {/* Eye sparkle */}
              <circle cx="83" cy="98" r="1.5" fill="white" opacity="0.8" />
              <circle cx="113" cy="98" r="1.5" fill="white" opacity="0.8" />
            </>
          )}

          {/* Blush */}
          {(mood === 'happy' || isPatting || actionAnim) && (
            <>
              <motion.circle 
                cx="70" cy="115" r="8" fill={c.blush} opacity="0.5" 
                initial={{ scale: 0 }} animate={{ scale: 1 }}
              />
              <motion.circle 
                cx="130" cy="115" r="8" fill={c.blush} opacity="0.5" 
                initial={{ scale: 0 }} animate={{ scale: 1 }}
              />
            </>
          )}

          {/* Whiskers for Cat */}
          {type === 'cat' && (
            <>
              <line x1="60" y1="120" x2="35" y2="115" stroke={c.accent} strokeWidth="1" opacity="0.3" />
              <line x1="60" y1="125" x2="35" y2="130" stroke={c.accent} strokeWidth="1" opacity="0.3" />
              <line x1="140" y1="120" x2="165" y2="115" stroke={c.accent} strokeWidth="1" opacity="0.3" />
              <line x1="140" y1="125" x2="165" y2="130" stroke={c.accent} strokeWidth="1" opacity="0.3" />
            </>
          )}
        </motion.g>

        {/* Paws */}
        <motion.circle cx="75" cy="182" r="10" fill={c.light} animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 3, delay: 0.2 }} />
        <motion.circle cx="125" cy="182" r="10" fill={c.light} animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 3, delay: 0.5 }} />
      </svg>

      {/* Touch Visual Hint */}
      <motion.div 
        animate={{ opacity: [0.3, 0.6, 0.3], scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[10px] font-bold text-text-label opacity-40 uppercase tracking-widest whitespace-nowrap"
      >
        쓰다듬어주세요
      </motion.div>
    </motion.div>
  );
}

function PetSelection({ onSelect }: { onSelect: (type: PetType, name: string) => void }) {
  const [selected, setSelected] = useState<PetType>('dog');
  const [name, setName] = useState('');

  const types: { type: PetType, emoji: string, label: string }[] = [
    { type: 'dog', emoji: '🐶', label: '강아지' },
    { type: 'cat', emoji: '🐱', label: '고양이' },
    { type: 'rabbit', emoji: '🐰', label: '토끼' },
    { type: 'hamster', emoji: '🐹', label: '햄스터' },
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-slate-800 mb-2">당신의 단짝 친구를 선택해요</h2>
        <p className="text-slate-500 font-medium">마음과 함께 성장할 친구를 골라주세요</p>
      </div>

      <div className="grid grid-cols-2 gap-4 w-full">
        {types.map((item) => (
          <motion.div
            key={item.type}
            whileTap={{ scale: 0.95 }}
            onClick={() => setSelected(item.type)}
            className={`p-6 bg-white rounded-3xl border-2 transition-all flex flex-col items-center gap-3 cursor-pointer ${
              selected === item.type ? 'border-brand shadow-lg shadow-brand/10' : 'border-slate-100 opacity-60'
            }`}
          >
            <span className="text-4xl">{item.emoji}</span>
            <span className="font-bold text-slate-700">{item.label}</span>
          </motion.div>
        ))}
      </div>

      <div className="w-full space-y-4">
        <input 
          type="text" 
          placeholder="아이의 이름을 지어주세요"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-white border border-slate-100 rounded-2xl px-6 py-4 text-center font-bold text-slate-700 outline-none focus:border-brand transition-all"
        />
        <button 
          onClick={() => name && onSelect(selected, name)}
          disabled={!name}
          className="w-full bg-brand text-white py-5 rounded-3xl font-bold shadow-lg shadow-brand/20 disabled:opacity-50"
        >
          시작하기
        </button>
      </div>
    </div>
  );
}
