import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Heart, 
  ChevronLeft, 
  Sparkles, 
  BarChart2, 
  Activity, 
  MessageCircle, 
  ShieldCheck,
  RefreshCw,
  TrendingUp,
  Brain
} from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { collection, query, orderBy, limit, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { AiAnalysisReport, ViewType, UserProfile } from '../types';
import { analyzeChatHistory } from '../lib/gemini';
import { 
  ResponsiveContainer, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  Radar,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell
} from 'recharts';

interface AnalysisViewProps {
  setView: (view: ViewType) => void;
  profile: UserProfile | null;
}

export default function AnalysisView({ setView, profile }: AnalysisViewProps) {
  const [report, setReport] = useState<AiAnalysisReport | null>(null);
  const [pastReports, setPastReports] = useState<AiAnalysisReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);

  const fetchReports = async () => {
    if (!auth.currentUser) return;
    const q = query(
      collection(db, 'users', auth.currentUser.uid, 'reports'),
      orderBy('analysisDate', 'desc')
    );
    const snap = await getDocs(q);
    const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AiAnalysisReport[];
    setPastReports(data);
    if (data.length > 0) {
      setReport(data[0]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleStartAnalysis = async () => {
    if (!auth.currentUser) return;
    setAnalyzing(true);
    try {
      // 1. Get recent chat history
      const chatQ = query(
        collection(db, 'users', auth.currentUser.uid, 'chats'),
        orderBy('createdAt', 'desc'),
        limit(50)
      );
      const chatSnap = await getDocs(chatQ);
      
      if (chatSnap.size < 5) {
        alert('분석할 대화 내용이 아직 부족해요. 마음이와 조금 더 대화해볼까요? (최소 5회 이상)');
        setAnalyzing(false);
        return;
      }

      const historyText = chatSnap.docs
        .reverse()
        .map(doc => `${doc.data().role}: ${doc.data().content}`)
        .join('\n');

      // 2. Call Gemini
      const analysisData = await analyzeChatHistory(historyText);

      // 3. Save Report
      const reportData = {
        userId: auth.currentUser.uid,
        analysisDate: new Date().toISOString(),
        ...analysisData
      };
      
      const docRef = await addDoc(collection(db, 'users', auth.currentUser.uid, 'reports'), reportData);
      const newReport = { id: docRef.id, ...reportData } as AiAnalysisReport;
      setReport(newReport);
      setPastReports([newReport, ...pastReports]);
    } catch (error) {
      console.error('Analysis failed:', error);
      alert('분석 중 오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><RefreshCw className="animate-spin text-brand" /></div>;

  return (
    <div className="space-y-8 pb-10">
      <header className="flex items-center justify-between">
        <button onClick={() => setView('mypage')} className="p-3 bg-white rounded-2xl shadow-sm border border-brand-light">
          <ChevronLeft size={20} className="text-brand" />
        </button>
        <h2 className="text-xl font-bold text-text-main tracking-tight">마음 분석 리포트</h2>
        <button 
          onClick={() => setView('test')}
          className="px-4 py-2 bg-brand-light/30 text-brand rounded-xl font-bold text-xs"
        >
          성향 재검사
        </button>
      </header>

      {!report && !analyzing ? (
        <div className="text-center py-20 px-8 flex flex-col items-center">
          <div className="w-24 h-24 bg-brand-light/30 rounded-[3rem] flex items-center justify-center mb-8">
            <Brain size={48} className="text-brand" />
          </div>
          <h3 className="text-2xl font-bold text-text-main mb-3">당신의 마음을 읽어드릴까요?</h3>
          <p className="text-sm text-text-muted leading-relaxed mb-10">
            지금까지 {profile?.nickname}님과 나누었던 대화를 바탕으로<br />
            감정 패턴과 대화 성향을 분석해 드립니다.
          </p>
          <div className="w-full space-y-3">
            <button 
              onClick={handleStartAnalysis}
              className="w-full bg-brand text-white py-5 rounded-[2rem] font-bold shadow-xl shadow-brand/20 transition-transform active:scale-95 flex items-center justify-center gap-2"
            >
              <Activity size={20} />
              분석 시작하기
            </button>
            <p className="text-[10px] text-text-label font-bold uppercase tracking-widest">
              최소 5회 이상의 대화 기록이 필요합니다
            </p>
          </div>
        </div>
      ) : analyzing ? (
        <div className="text-center py-20 px-8 flex flex-col items-center">
          <div className="relative mb-12">
             <motion.div 
               animate={{ scale: [1, 1.2, 1], rotate: 360 }}
               transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
               className="w-32 h-32 border-4 border-brand/10 border-t-brand rounded-full"
             />
             <div className="absolute inset-0 flex items-center justify-center">
               <Heart className="text-brand animate-pulse" size={40} />
             </div>
          </div>
          <h3 className="text-xl font-bold text-text-main mb-2">마음을 분석하고 있어요...</h3>
          <p className="text-sm text-text-label font-medium opacity-60">잠시만 기다려주세요. 소중한 대화를 읽고 있어요.</p>
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* History Selector */}
          <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-none">
            {pastReports.map((r) => (
              <button 
                key={r.id}
                onClick={() => setReport(r)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  report?.id === r.id 
                    ? 'bg-brand text-white shadow-lg shadow-brand/20' 
                    : 'bg-white text-text-label border border-slate-100'
                }`}
              >
                {new Date(r.analysisDate).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}
              </button>
            ))}
          </div>

          {/* Summary Card */}
          <div className="organic-card p-8 bg-gradient-to-br from-[#F8F9FF] to-[#FFF8FE] border-white shadow-xl shadow-brand/5">
            <div className="flex items-center gap-2 text-brand font-bold text-[10px] uppercase tracking-[0.2em] mb-6">
              <Sparkles size={14} className="text-brand animate-pulse" />
              AI 마음 요약 리포트
            </div>
            <p className="text-xl serif-quote text-text-main leading-relaxed">
              "{report?.summary}"
            </p>
            <div className="flex flex-wrap gap-2 mt-8">
              {report?.traits.map(trait => (
                <span key={trait} className="px-4 py-2 bg-white rounded-full text-xs font-bold text-brand shadow-sm border border-brand-light">
                  #{trait}
                </span>
              ))}
            </div>
          </div>

          {/* Emotion Chart */}
          <div className="organic-card p-8 space-y-6">
            <div className="flex items-center justify-between">
               <div className="flex items-center gap-2 text-text-label font-bold text-[10px] uppercase tracking-[0.2em]">
                <Activity size={14} />
                감정 패턴 분석
              </div>
              <div className="bg-brand/10 px-3 py-1 rounded-full text-[10px] font-black text-brand tracking-widest">
                 안정도 {report?.stabilityScore}%
              </div>
            </div>
            <div className="h-64 w-full">
               <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={report?.emotionPatterns}>
                    <PolarGrid stroke="#94a3b8" opacity={0.2} />
                    <PolarAngleAxis 
                      dataKey="emotion" 
                      tick={{ fontSize: 10, fontWeight: 700, fill: '#94a3b8' }} 
                    />
                    <Radar
                      name="감정"
                      dataKey="value"
                      stroke="#B8A7E0"
                      strokeWidth={3}
                      fill="#B8A7E0"
                      fillOpacity={0.4}
                    />
                  </RadarChart>
               </ResponsiveContainer>
            </div>
          </div>

          {/* Psychological State */}
          <div className="organic-card p-8 space-y-6 shadow-xl shadow-brand/5">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-[10px] uppercase tracking-[0.2em]">
              <Activity size={14} className="animate-pulse" />
              심리 상태 정밀 분석
            </div>
            <div className="space-y-6">
              <p className="text-sm text-text-main leading-relaxed font-medium">
                {report?.psychologicalState}
              </p>
              <div className="p-6 bg-bg-soft rounded-3xl border border-white shadow-inner">
                <div className="flex items-center gap-2 text-brand text-[10px] font-black uppercase tracking-widest mb-3">
                   <TrendingUp size={12} />
                   AI 추천 조언
                </div>
                <p className="text-sm text-brand-dark leading-relaxed font-bold italic">
                  "{report?.advice}"
                </p>
              </div>
            </div>
          </div>

          {/* Keyword Analysis */}
          <div className="organic-card p-8 space-y-6">
            <div className="flex items-center gap-2 text-text-label font-bold text-[10px] uppercase tracking-[0.2em]">
              <BarChart2 size={14} />
              자주 언급된 마음 키워드
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={report?.frequentKeywords} layout="vertical" margin={{ left: -20 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="text" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#94a3b8' }} />
                  <Tooltip 
                    cursor={{ fill: 'rgba(184, 167, 224, 0.05)' }} 
                    contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.05)', backgroundColor: '#ffffff', color: '#4D455D' }}
                    itemStyle={{ color: '#4D455D' }}
                  />
                  <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={20}>
                    {report?.frequentKeywords.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#B8A7E0' : '#FFCCD5'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Re-analyze Button */}
          <button 
            onClick={handleStartAnalysis}
            disabled={analyzing}
            className="w-full py-6 flex items-center justify-center gap-3 text-text-label hover:text-brand transition-colors group"
          >
            <RefreshCw size={18} className="group-hover:rotate-180 transition-transform duration-700" />
            <span className="text-xs font-bold tracking-widest uppercase">다시 분석하기</span>
          </button>
        </motion.div>
      )}
    </div>
  );
}
