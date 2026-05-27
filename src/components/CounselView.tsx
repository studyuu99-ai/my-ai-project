import React from 'react';
import { motion } from 'motion/react';
import { Phone, HeartPulse, Sparkles } from 'lucide-react';

export default function CounselView() {
  const contacts = [
    { name: '청소년 모바일 상담 (다 들어줄 개)', phone: '1661-5004', desc: '24시간 청소년 고민 상담' },
    { name: '정신건강 위기상담전화', phone: '1577-0199', desc: '전국 공통 정신건강 위기상담' },
    { name: '보건복지상담센터', phone: '129', desc: '희망의 전화, 보건복지 상담' },
    { name: '생명의 전화', phone: '1588-9191', desc: '자살 예방 및 심층 상담' },
    { name: '한국여성의전화', phone: '02-3156-5400', desc: '가정폭력, 성폭력 상담' },
  ];

  return (
    <div className="space-y-6">
      <header>
        <p className="text-text-label text-[10px] font-bold uppercase tracking-widest mb-1">도움이 필요할 때</p>
        <h2 className="text-2xl font-bold text-text-main">전문가 상담</h2>
      </header>

      <div className="bg-brand text-white p-6 rounded-[32px] flex gap-4 items-start shadow-xl shadow-brand/20 relative overflow-hidden">
        <Sparkles className="absolute -top-2 -right-2 text-white/20" size={60} />
        <div className="p-2 bg-white text-brand rounded-xl z-10 shadow-sm border border-brand/10">
          <HeartPulse size={20} />
        </div>
        <div className="z-10">
          <h4 className="font-bold text-white mb-1 text-sm tracking-tight">긴급 상담 안내</h4>
          <p className="text-xs text-white/90 leading-relaxed font-medium">
            지금 당장 누군가와 대화가 필요하다면 아래 기관들이 24시간 열려있습니다. 혼자 고민하지 마세요.
          </p>
        </div>
      </div>

      <div className="space-y-3 pb-20">
        {contacts.map((contact, idx) => (
          <motion.a 
            href={`tel:${contact.phone}`}
            key={idx}
            whileHover={{ y: -2 }}
            className="flex items-center justify-between p-5 organic-card bg-white active:bg-brand-light/30 transition-all border border-transparent group"
          >
            <div>
              <h4 className="font-bold text-text-main text-sm group-hover:text-brand transition-colors tracking-tight">{contact.name}</h4>
              <p className="text-[10px] text-text-label font-bold uppercase tracking-tight mt-0.5">{contact.desc}</p>
              <span className="text-brand font-black text-lg mt-1 block tracking-tight">{contact.phone}</span>
            </div>
            <div className="p-3 bg-brand-light text-brand rounded-2xl group-hover:bg-brand group-hover:text-white transition-all shadow-sm">
              <Phone size={20} fill="currentColor" />
            </div>
          </motion.a>
        ))}
      </div>
    </div>
  );
}
