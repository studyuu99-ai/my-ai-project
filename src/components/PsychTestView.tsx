import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ViewType } from '../types';
import { Sparkles, Heart, Brain, Zap, Moon } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { doc, updateDoc } from 'firebase/firestore';

interface PsychTestViewProps {
  setView: (view: ViewType) => void;
}

export default function PsychTestView({ setView }: PsychTestViewProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showResult, setShowResult] = useState(false);

  // ... (questions remain the same)
  const questions = [
    "최근 감정 기복이 심하다고 느끼나요?",
    "일이나 학업에 집중하기가 예전보다 어렵나요?",
    "충분한 휴식을 취했음에도 몸이 무겁게 느껴지나요?",
    "평소 즐기던 일들이 더 이상 즐겁지 않나요?",
    "사소한 일에도 화가 나거나 짜증이 나나요?",
    "미래에 대해 막막하거나 불안한 기분이 드나요?",
    "주변 사람들과 대화하는 것이 귀찮게 느껴지나요?",
    "식욕이 너무 없거나, 반대로 폭식을 하게 되나요?",
    "작은 실수에도 자신을 자책하는 편인가요?",
    "잠들기 전 생각이 많아져 숙면이 어렵나요?",
    "갑자기 가슴이 답답하거나 숨이 차는 느낌이 드나요?",
    "혼자 있는 시간이 편안하면서도 외롭다고 느끼나요?",
    "남들의 시선이 전보다 더 예민하게 신경 쓰이나요?",
    "의욕이 없어 할 일을 자꾸 미루게 되나요?",
    "가끔 아무 이유 없이 눈물이 나거나 울컥하나요?",
    "사람이 많은 곳에 가면 기가 빨리는 기분인가요?",
    "나만 뒤처지는 것 같은 조바심이 드나요?",
    "작은 소음이나 자극에도 쉽게 놀라나요?",
    "내 마음을 이해해주는 사람이 아무도 없다고 느끼나요?",
    "거절하는 것이 힘들어서 억지로 부탁을 들어주나요?",
    "과거의 실수나 속상했던 기억이 자주 떠오르나요?",
    "누군가에게 하소연하고 싶은데 말할 곳이 없나요?",
    "가끔 가출하고 싶거나 어딘가로 훌쩍 떠나고 싶나요?",
    "내가 정말 잘하고 있는지 확신이 안 서나요?",
    "오늘 하루가 의미 없이 지나갔다고 생각하나요?"
  ];

  const handleAnswer = (score: number) => {
    const nextAnswers = [...answers, score];
    if (step < questions.length - 1) {
      setAnswers(nextAnswers);
      setStep(step + 1);
    } else {
      setAnswers(nextAnswers);
      setShowResult(true);
    }
  };

  const calculateResult = () => {
    const total = answers.reduce((a, b) => a + b, 0);
    const avg = total / answers.length;
    
    // avg range 1 to 5
    if (avg >= 4) return { type: '해결형 AI' as const, icon: Zap, color: 'bg-amber-400', desc: '지금은 명확한 가이드가 필요한 시기네요. 시원시원한 해결책을 주는 친구를 추천해요.' };
    if (avg >= 3) return { type: '공감형 AI' as const, icon: Heart, color: 'bg-rose-400', desc: '누군가의 따뜻한 위로가 가장 큰 힘이 될 거예요. 당신의 마음을 안아줄 친구를 추천해요.' };
    if (avg >= 2.5) return { type: '혼합형 AI' as const, icon: Brain, color: 'bg-violet-400', desc: '따뜻한 공감과 현실적인 조언이 모두 필요해 보여요. 밸런스 좋은 친구를 추천해요.' };
    if (avg >= 2) return { type: '활발형 AI' as const, icon: Sparkles, color: 'bg-brand', desc: '에너지가 조금 부족한 상태인가요? 당신의 텐션을 올려줄 밝은 친구가 필요해요.' };
    return { type: '차분형 AI' as const, icon: Moon, color: 'bg-indigo-400', desc: '마음의 평온이 필요해 보여요. 조용히 이야기를 들어줄 침착한 친구를 추천해요.' };
  };

  const saveResultAndStartChat = async (type: any) => {
    if (auth.currentUser) {
      const path = `users/${auth.currentUser.uid}`;
      try {
        const userDoc = doc(db, 'users', auth.currentUser.uid);
        await updateDoc(userDoc, { aiType: type });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
    setView('chat');
  };

  if (showResult) {
    const res = calculateResult();
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-8 px-4 text-center">
         <motion.div 
           initial={{ scale: 0 }}
           animate={{ scale: 1 }}
           className={`w-36 h-36 rounded-[3.5rem] ${res.color} text-white flex items-center justify-center shadow-2xl shadow-brand/20 border-8 border-white mb-4`}
         >
           <res.icon size={64} />
         </motion.div>
         
         <div className="space-y-4">
            <h2 className="text-xs font-bold text-brand uppercase tracking-[0.2em] bg-brand-light inline-block px-4 py-1.5 rounded-full">당신을 위한 맞춤 추천</h2>
            <h3 className="text-4xl font-black text-text-main tracking-tight">{res.type}</h3>
            <p className="text-text-muted font-medium leading-relaxed max-w-[300px] mx-auto serif-quote text-xl">
               "{res.desc}"
            </p>
         </div>

         <div className="w-full space-y-4 pt-10 px-4">
            <motion.button 
              whileHover={{ y: -5, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => saveResultAndStartChat(res.type)}
              className="w-full bg-brand text-white py-6 rounded-[2.5rem] font-bold shadow-2xl shadow-brand/20 text-xl flex items-center justify-center gap-3"
            >
              <res.icon size={24} />
              이 친구와 대화 시작하기
            </motion.button>
            <button 
              onClick={() => setView('home')}
              className="w-full text-text-label font-bold py-2 opacity-40 hover:opacity-100 transition-opacity"
            >
              다음에 할게요
            </button>
         </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col pt-10">
       <header className="flex items-center gap-6 mb-12">
          <div className="flex-1 h-3 bg-white/60 rounded-full overflow-hidden border border-brand-light shadow-inner p-0.5">
             <motion.div 
               animate={{ width: `${(step / questions.length) * 100}%` }}
               className="h-full bg-brand rounded-full"
             />
          </div>
          <span className="text-[10px] font-bold text-text-label uppercase tracking-widest">{step + 1} / {questions.length}</span>
       </header>

       <div className="flex-1 flex flex-col items-center justify-center space-y-16">
          <AnimatePresence mode="wait">
            <motion.h3 
              key={step}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="text-2xl font-bold text-text-main text-center px-4 leading-snug tracking-tight"
            >
              {questions[step]}
            </motion.h3>
          </AnimatePresence>

          <div className="w-full space-y-3 px-4">
             {[
               { label: '전혀 그렇지 않다', score: 1 },
               { label: '그렇지 않다', score: 2 },
               { label: '보통이다', score: 3 },
               { label: '그렇다', score: 4 },
               { label: '매우 그렇다', score: 5 },
             ].map((opt) => (
               <motion.button
                 key={opt.score}
                 whileHover={{ scale: 1.02, backgroundColor: '#fff' }}
                 whileTap={{ scale: 0.98 }}
                 onClick={() => handleAnswer(opt.score)}
                 className="w-full py-5 bg-white/40 rounded-[2.5rem] border border-white/60 text-text-main font-bold hover:shadow-lg hover:shadow-brand/5 hover:border-brand/40 transition-all text-sm"
               >
                 {opt.label}
               </motion.button>
             ))}
          </div>
       </div>
    </div>
  );
}
