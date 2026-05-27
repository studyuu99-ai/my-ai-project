export interface UserProfile {
  uid: string;
  nickname: string;
  level: number;
  points: number;
  currentMood?: string;
  aiType?: '공감형 AI' | '해결형 AI' | '활발형 AI' | '차분형 AI' | '혼합형 AI' | '공부도우미 AI' | '진로상담 AI' | '친구형 AI';
  createdAt: string;
  lastCheckIn?: string;
  consecutiveAttendance?: number;
  avatarSeed?: string;
  settings?: {
    darkMode: boolean;
    notifications: boolean;
    pushAlerts: boolean;
  };
}

export type PetType = 'dog' | 'cat' | 'rabbit' | 'hamster';

export interface Pet {
  id: string;
  userId: string;
  type: PetType;
  name: string;
  level: number;
  happiness: number;
  hunger: number;
  cleanliness: number;
  lastActionAt: string;
}

export interface DiaryEntry {
  id: string;
  userId: string;
  date: string;
  moodEmoji: string;
  moodText: string;
  content: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  userId: string;
  role: 'user' | 'model';
  content: string;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  timestamp: any;
}

export interface AiAnalysisReport {
  id: string;
  userId: string;
  analysisDate: string;
  summary: string;
  traits: string[];
  emotionPatterns: { emotion: string; value: number }[];
  frequentKeywords: { text: string; value: number }[];
  psychologicalState: string;
  stabilityScore: number;
  advice: string;
}

export type ViewType = 'home' | 'chat' | 'diary' | 'pet' | 'counsel' | 'mypage' | 'test' | 'test-result' | 'analysis' | 'account';
