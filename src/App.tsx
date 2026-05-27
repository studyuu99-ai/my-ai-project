/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Home, 
  MessageSquare, 
  BookHeart, 
  PawPrint, 
  Phone, 
  User, 
  Heart,
  ChevronRight,
  X,
  Send,
  Activity
} from 'lucide-react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { ViewType, UserProfile } from './types';
import { handleFirestoreError, OperationType } from './lib/firestore-errors';

// Page Components (will be defined in their own files for cleanliness)
import HomeView from './components/HomeView';
import ChatView from './components/ChatView';
import DiaryView from './components/DiaryView';
import PetView from './components/PetView';
import CounselView from './components/CounselView';
import MyPageView from './components/MyPageView';
import PsychTestView from './components/PsychTestView';
import LandingView from './components/LandingView';
import AnalysisView from './components/AnalysisView';
import AccountSettingsView from './components/AccountSettingsView';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeView, setActiveView] = useState<ViewType>('home');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (user) {
          setCurrentUser(user);
          // Real-time profile sync
          const userDoc = doc(db, 'users', user.uid);
          const unsubscribeProfile = onSnapshot(userDoc, (snap) => {
            if (snap.exists()) {
              setProfile(snap.data() as UserProfile);
            } else {
              // Create default profile if missing
              const newProfile: UserProfile = {
                uid: user.uid,
                nickname: user.displayName || '익명의 친구',
                level: 1,
                points: 0,
                createdAt: new Date().toISOString()
              };
              setDoc(userDoc, newProfile);
            }
          }, (error) => {
            console.error('Profile snap error:', error);
            handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
          });

          return () => unsubscribeProfile();
        } else {
          setCurrentUser(null);
          setProfile(null);
          setActiveView('home');
        }
      } catch (err) {
        console.error('Auth state change error:', err);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-brand-light">
        <motion.div
          animate={{ scale: [1, 1.1, 1] }}
          transition={{ repeat: Infinity, duration: 2 }}
        >
          <Heart className="w-12 h-12 text-brand fill-brand/30" />
        </motion.div>
      </div>
    );
  }

  if (!currentUser) {
    return <LandingView onComplete={() => {}} />;
  }

  const renderView = () => {
    switch (activeView) {
      case 'home': return <HomeView setView={setActiveView} profile={profile} />;
      case 'chat': return <ChatView setView={setActiveView} profile={profile} />;
      case 'diary': return <DiaryView />;
      case 'pet': return <PetView />;
      case 'counsel': return <CounselView />;
      case 'mypage': return <MyPageView profile={profile} setView={setActiveView} />;
      case 'test': return <PsychTestView setView={setActiveView} />;
      case 'analysis': return <AnalysisView setView={setActiveView} profile={profile} />;
      case 'account': return <AccountSettingsView profile={profile} setView={setActiveView} />;
      default: return <HomeView setView={setActiveView} profile={profile} />;
    }
  };

  return (
    <div className="max-w-md mx-auto h-screen bg-bg-soft flex flex-col relative overflow-hidden shadow-2xl transition-colors">
      {/* Content Area */}
      <main className="flex-1 overflow-y-auto pb-24 px-6 pt-12 scrollbar-none transition-colors">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.3 }}
            className="h-full"
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="absolute bottom-0 left-0 right-0 bg-white border-t border-brand-light flex justify-between px-6 py-4 rounded-t-[42px] shadow-lg z-50 transition-colors">
        {[
          { icon: Home, label: '홈', view: 'home' },
          { icon: MessageSquare, label: '상담', view: 'chat' },
          { icon: BookHeart, label: '일기', view: 'diary' },
          { icon: Activity, label: '분석', view: 'analysis' },
          { icon: User, label: '마이', view: 'mypage' },
        ].map((item) => {
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              onClick={() => setActiveView(item.view as ViewType)}
              className="flex flex-col items-center gap-1 group"
            >
              <div 
                className={`p-2 rounded-2xl transition-all ${
                  isActive ? 'bg-brand text-white shadow-sm' : 'text-text-label group-hover:text-brand'
                }`}
              >
                <item.icon size={22} />
              </div>
              <span className={`text-[10px] font-bold ${isActive ? 'text-brand' : 'text-text-label opacity-60'}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
