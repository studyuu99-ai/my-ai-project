import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, X, ChevronLeft, ChevronRight, Calendar as CalendarIcon, PieChart, Star } from 'lucide-react';
import { auth, db } from '../lib/firebase';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp, getDocs, updateDoc, doc } from 'firebase/firestore';
import { UserProfile, DiaryEntry, AttendanceRecord } from '../types';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday, startOfDay } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function DiaryView() {
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedEntry, setSelectedEntry] = useState<DiaryEntry | null>(null);
  const [checkingAttendance, setCheckingAttendance] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    // Fetch profile for attendance count
    const profileUnsubscribe = onSnapshot(doc(db, 'users', auth.currentUser.uid), (doc) => {
      if (doc.exists()) setProfile(doc.data() as UserProfile);
    });

    // Fetch diaries
    const diariesQ = query(collection(db, 'users', auth.currentUser.uid, 'diaries'), orderBy('date', 'desc'));
    const diariesUnsubscribe = onSnapshot(diariesQ, (snapshot) => {
      setEntries(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as DiaryEntry[]);
    });

    // Fetch attendance
    const attendanceQ = query(collection(db, 'users', auth.currentUser.uid, 'attendance'));
    const attendanceUnsubscribe = onSnapshot(attendanceQ, (snapshot) => {
      setAttendance(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AttendanceRecord[]);
    });

    return () => {
      profileUnsubscribe();
      diariesUnsubscribe();
      attendanceUnsubscribe();
    };
  }, []);

  const handleAttendanceCheck = async () => {
    if (!auth.currentUser || checkingAttendance) return;
    
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const alreadyChecked = attendance.some(a => a.date === todayStr);
    
    if (alreadyChecked) {
      alert('오늘은 이미 출석체크를 완료했습니다!');
      return;
    }

    setCheckingAttendance(true);
    try {
      const userRef = doc(db, 'users', auth.currentUser.uid);
      const attCol = collection(db, 'users', auth.currentUser.uid, 'attendance');
      
      await addDoc(attCol, {
        date: todayStr,
        timestamp: serverTimestamp()
      });

      const yesterdayStr = format(new Date(Date.now() - 86400000), 'yyyy-MM-dd');
      const isConsecutive = profile?.lastCheckIn === yesterdayStr;

      await updateDoc(userRef, {
        lastCheckIn: todayStr,
        points: (profile?.points || 0) + 10,
        consecutiveAttendance: isConsecutive 
          ? (profile?.consecutiveAttendance || 0) + 1 
          : 1
      });
      
      alert('출석체크 완료! 10포인트가 지급되었습니다.');
    } catch (error) {
      console.error('Attendance error:', error);
    } finally {
      setCheckingAttendance(false);
    }
  };

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Mood Mapping for Stats
  const moodMap: Record<string, number> = {
    '😊': 5, '🥰': 4, '😐': 3, '😢': 2, '😡': 1
  };

  const chartData = entries
    .slice(0, 7)
    .reverse()
    .map(e => ({
      date: format(new Date(e.date), 'MM/dd'),
      score: moodMap[e.moodEmoji] || 3
    }));

  return (
    <div className="space-y-6">
      <header className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-text-main font-sans tracking-tight">감정 기록</h2>
          {profile?.consecutiveAttendance && (
            <p className="text-[10px] text-brand font-bold uppercase tracking-widest mt-1">
              {profile.consecutiveAttendance}일 연속 출석 중 🔥
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <button 
            disabled={checkingAttendance || attendance.some(a => a.date === format(new Date(), 'yyyy-MM-dd'))}
            onClick={handleAttendanceCheck}
            className="px-4 py-3 bg-brand-light text-brand rounded-2xl font-bold text-xs shadow-sm hover:bg-brand hover:text-white transition-all disabled:opacity-50"
          >
            {attendance.some(a => a.date === format(new Date(), 'yyyy-MM-dd')) ? '출석 완료' : '출석체크'}
          </button>
          <button onClick={() => setShowForm(true)} className="p-3 bg-brand text-white rounded-2xl shadow-lg shadow-brand/20 transition-transform active:scale-95">
            <Plus size={20} />
          </button>
        </div>
      </header>

      {/* Stats Summary */}
      <div className="organic-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-text-label font-bold text-xs uppercase tracking-widest">
          <PieChart size={14} />
          나의 감정 곡선
        </div>
        <div className="h-32 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E9E2FF" />
              <XAxis dataKey="date" hide />
              <YAxis hide domain={[0, 6]} />
              <Tooltip 
                contentStyle={{ borderRadius: '16px', border: '1px solid #E9E2FF', boxShadow: '0 8px 24px rgba(184, 167, 224, 0.15)', fontSize: '12px' }}
              />
              <Line 
                type="monotone" 
                dataKey="score" 
                stroke="#B8A7E0" 
                strokeWidth={4} 
                dot={{ fill: '#B8A7E0', r: 4, strokeWidth: 2, stroke: '#fff' }} 
                activeDot={{ r: 6, strokeWidth: 0 }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-50">
        <div className="flex items-center justify-between mb-6">
          <span className="font-bold text-slate-800">{format(currentMonth, 'yyyy년 MM월')}</span>
          <div className="flex gap-1">
            <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1 hover:bg-slate-100 rounded-md">
              <ChevronLeft size={18} />
            </button>
            <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-slate-100 rounded-md">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {['일', '월', '화', '수', '목', '금', '토'].map(d => (
            <div key={d} className="text-center text-[10px] font-bold text-slate-400 mb-2">{d}</div>
          ))}
          {days.map(day => {
            const dateStr = format(day, 'yyyy-MM-dd');
            const entry = entries.find(e => e.date === dateStr);
            const hasAttendance = attendance.some(a => a.date === dateStr);
            const isTodayDate = isToday(day);

            return (
              <motion.button
                key={dateStr}
                whileTap={{ scale: 0.9 }}
                onClick={() => entry && setSelectedEntry(entry)}
                className={`aspect-square flex flex-col items-center justify-center gap-1 relative rounded-xl transition-colors ${
                  entry ? 'bg-brand-light/20 cursor-pointer' : ''
                }`}
              >
                <span className={`text-xs font-medium ${isTodayDate ? 'text-brand font-bold ring-2 ring-brand/20 rounded-full w-6 h-6 flex items-center justify-center' : 'text-slate-500'}`}>
                  {format(day, 'd')}
                </span>
                <div className="flex gap-0.5 mt-0.5">
                  {entry && (
                    <span className="text-[10px]">{entry.moodEmoji}</span>
                  )}
                  {hasAttendance && (
                    <div className="w-1 h-1 bg-brand rounded-full mt-1" />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Entry List */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-800 px-1">최근 기록</h3>
        {entries.length === 0 ? (
          <div className="text-center py-10 opacity-40">
            <CalendarIcon size={32} className="mx-auto mb-2" />
            <p className="text-xs">아직 기록이 없어요.</p>
          </div>
        ) : (
          entries.slice(0, 5).map(entry => (
            <motion.div 
              key={entry.id} 
              whileHover={{ x: 4 }}
              onClick={() => setSelectedEntry(entry)}
              className="bg-white/50 border border-slate-100 p-4 rounded-2xl flex gap-4 cursor-pointer"
            >
               <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-2xl shadow-sm">
                 {entry.moodEmoji}
               </div>
               <div className="flex-1">
                 <div className="flex justify-between items-start mb-1">
                   <h4 className="font-bold text-slate-800 text-sm">{format(new Date(entry.date), 'M월 d일')}</h4>
                   <span className="text-[10px] text-slate-400 font-medium">{entry.moodText}</span>
                 </div>
                 <p className="text-xs text-slate-600 line-clamp-1 leading-relaxed">
                   {entry.content}
                 </p>
               </div>
            </motion.div>
          ))
        )}
      </div>

      <AnimatePresence>
        {showForm && (
          <DiaryForm onClose={() => setShowForm(false)} />
        )}
        {selectedEntry && (
          <DiaryDetail entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}

function DiaryDetail({ entry, onClose }: { entry: DiaryEntry, onClose: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[110] bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-6"
    >
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white w-full max-w-sm rounded-[3rem] p-8 relative shadow-2xl"
      >
        <button onClick={onClose} className="absolute top-6 right-6 text-text-label opacity-40 hover:opacity-100 p-2">
          <X size={24} />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 bg-brand-light/30 rounded-[2rem] flex items-center justify-center text-5xl mb-4">
            {entry.moodEmoji}
          </div>
          <span className="text-brand font-bold text-sm mb-1">{entry.moodText}</span>
          <h3 className="text-xl font-bold text-slate-800 mb-6">{format(new Date(entry.date), 'yyyy년 M월 d일')}</h3>
          
          <div className="w-full bg-slate-50/80 rounded-3xl p-6 text-left">
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {entry.content}
            </p>
          </div>
        </div>

        <button 
          onClick={onClose}
          className="w-full mt-8 bg-brand text-white py-4 rounded-2xl font-bold shadow-lg shadow-brand/20"
        >
          확인
        </button>
      </motion.div>
    </motion.div>
  );
}

function DiaryForm({ onClose }: { onClose: () => void }) {
  const [mood, setMood] = useState('😊');
  const [moodText, setMoodText] = useState('행복해요');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  const moods = [
    { emoji: '😊', text: '행복해요' },
    { emoji: '🥰', text: '사랑스러워요' },
    { emoji: '😐', text: '흐뭇해요' },
    { emoji: '😢', text: '슬퍼요' },
    { emoji: '😡', text: '화나요' },
  ];

  const handleSave = async () => {
    if (!content.trim() || !auth.currentUser) return;
    setLoading(true);
    const path = `users/${auth.currentUser.uid}/diaries`;
    try {
      await addDoc(collection(db, 'users', auth.currentUser.uid, 'diaries'), {
        userId: auth.currentUser.uid,
        date: format(new Date(), 'yyyy-MM-dd'),
        moodEmoji: mood,
        moodText: moodText,
        content: content,
        createdAt: serverTimestamp()
      });
      onClose();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-slate-900/40 backdrop-blur-sm flex items-end sm:items-center justify-center"
    >
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="bg-white w-full max-w-md rounded-t-[3rem] sm:rounded-[3rem] p-8 relative shadow-2xl"
      >
        <button onClick={onClose} className="absolute top-8 right-8 text-text-label opacity-40 hover:opacity-100 hover:rotate-90 transition-all p-2">
          <X size={24} />
        </button>

        <h3 className="text-xl font-bold text-slate-800 mb-8">오늘의 기록</h3>

        <div className="space-y-6">
          <div>
            <label className="text-sm font-bold text-slate-400 block mb-3">오늘 기분은 어떤가요?</label>
            <div className="flex justify-between">
              {moods.map(m => (
                <button 
                  key={m.emoji}
                  onClick={() => { setMood(m.emoji); setMoodText(m.text); }}
                  className={`flex flex-col items-center gap-1 transition-all ${mood === m.emoji ? 'scale-110 opacity-100' : 'opacity-40 grayscale'}`}
                >
                  <span className="text-4xl">{m.emoji}</span>
                  <span className={`text-[10px] font-bold ${mood === m.emoji ? 'text-brand' : 'text-slate-400'}`}>{m.text}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-bold text-slate-400 block mb-3">무슨 일이 있었나요?</label>
            <textarea 
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="여기에 적어주세요..."
              className="w-full bg-slate-50 rounded-2xl p-4 text-sm text-slate-700 outline-none focus:ring-2 ring-brand/20 transition-all resize-none"
            />
          </div>

          <button 
            disabled={loading || !content.trim()}
            onClick={handleSave}
            className="w-full bg-brand text-white py-4 rounded-2xl font-bold shadow-lg shadow-brand/20 disabled:opacity-50"
          >
            {loading ? '저장 중...' : '기록하기'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
