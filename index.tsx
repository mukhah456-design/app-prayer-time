
import React, { useState, useEffect, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { GoogleGenAI } from "@google/genai";

// --- Icons Component ---
const Icons = {
  Moon: ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>
  ),
  Sun: ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>
  ),
  MapPin: ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
  ),
  Clock: ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
  ),
  Sparkles: ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>
  )
};

const fetchPrayerTimes = async (lat: number, lon: number) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const response = await fetch(`https://api.aladhan.com/v1/timings/${timestamp}?latitude=${lat}&longitude=${lon}&method=3`);
  const json = await response.json();
  if (json.code !== 200) throw new Error("API Error");
  return json.data;
};

const getSpiritualInsight = async (prayerName: string) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || "" });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Provide a beautiful one-sentence spiritual reflection in English and a poetic Urdu translation for the ${prayerName} prayer. Format as: English line | Urdu line. Make it highly inspirational and clear.`,
    });
    return response.text;
  } catch (e) {
    return "Prayer is the ultimate light for the path of life. | نماز زندگی کے راستے کا آخری نور ہے۔";
  }
};

const PRAYER_META = [
  { name: 'Fajr', urdu: 'فجر', icon: '🌅' },
  { name: 'Sunrise', urdu: 'طلوع', icon: '☀️' },
  { name: 'Dhuhr', urdu: 'ظہر', icon: '🕛' },
  { name: 'Asr', urdu: 'عصر', icon: '🕒' },
  { name: 'Maghrib', urdu: 'مغرب', icon: '🌇' },
  { name: 'Isha', urdu: 'عشاء', icon: '🌙' },
];

const App: React.FC = () => {
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('noor_theme') === 'dark');
  const [location, setLocation] = useState({ lat: 33.6844, lon: 73.0479, city: 'Islamabad' });
  const [prayerData, setPrayerData] = useState<any>(null);
  const [nextPrayer, setNextPrayer] = useState<any>(null);
  const [insight, setInsight] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('noor_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const loadData = useCallback(async (lat: number, lon: number) => {
    setLoading(true);
    try {
      const data = await fetchPrayerTimes(lat, lon);
      setPrayerData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(async (pos) => {
        const { latitude, longitude } = pos.coords;
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
        const geo = await res.json();
        const city = geo.address.city || geo.address.town || 'Your City';
        setLocation({ lat: latitude, lon: longitude, city });
        loadData(latitude, longitude);
      }, () => loadData(location.lat, location.lon));
    } else {
      loadData(location.lat, location.lon);
    }
  }, []);

  useEffect(() => {
    if (!prayerData) return;
    const interval = setInterval(() => {
      const now = new Date();
      const times = PRAYER_META.map(p => {
        const [h, m] = prayerData.timings[p.name].split(':').map(Number);
        const d = new Date(); d.setHours(h, m, 0, 0);
        return { ...p, date: d, timeStr: prayerData.timings[p.name] };
      }).sort((a, b) => a.date.getTime() - b.date.getTime());

      let next = times.find(t => t.date.getTime() > now.getTime());
      if (!next) {
        const first = times[0];
        next = { ...first, date: new Date(first.date.getTime() + 86400000) };
      }

      const diff = next.date.getTime() - now.getTime();
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setNextPrayer({ ...next, remaining: `${h}h ${m}m ${s}s` });
    }, 1000);
    return () => clearInterval(interval);
  }, [prayerData]);

  useEffect(() => {
    if (nextPrayer?.name) {
      getSpiritualInsight(nextPrayer.name).then(setInsight);
    }
  }, [nextPrayer?.name]);

  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-[#020617] text-slate-900 dark:text-white transition-colors duration-500">
      {/* Navbar with Sharp Contrast */}
      <nav className="sticky top-0 z-50 bg-white/90 dark:bg-[#020617]/90 backdrop-blur-xl border-b-2 border-slate-100 dark:border-slate-800 p-4 shadow-sm">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-600/30">
              <Icons.Clock className="w-6 h-6" />
            </div>
            <span className="font-black text-2xl tracking-tighter text-emerald-700 dark:text-emerald-400">NOOR</span>
          </div>
          <button 
            onClick={() => setDarkMode(!darkMode)}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900 border-2 border-slate-100 dark:border-slate-800 text-slate-700 dark:text-amber-400 hover:scale-105 active:scale-95 transition-all shadow-sm"
          >
            {darkMode ? <Icons.Sun className="w-6 h-6" /> : <Icons.Moon className="w-6 h-6 text-slate-900" />}
          </button>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl mx-auto w-full p-6 space-y-12 animate-slide-up">
        {/* Main Countdown - Vibrant Gradients */}
        <section className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#064e3b] rounded-[3.5rem] p-10 sm:p-14 text-white relative overflow-hidden shadow-[0_40px_80px_-15px_rgba(0,0,0,0.5)] border border-white/5">
            <div className="relative z-10 space-y-10">
              <div className="inline-flex items-center gap-3 px-5 py-2 bg-emerald-500/20 rounded-full border border-emerald-500/30">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                <span className="text-xs font-black uppercase tracking-[0.2em] text-emerald-400">Next: {nextPrayer?.name}</span>
              </div>
              <h2 className="text-[10rem] sm:text-[13rem] font-black tracking-tighter arabic leading-[0.7] drop-shadow-[0_10px_10px_rgba(0,0,0,0.5)]">
                {nextPrayer?.urdu || '...'}
              </h2>
              <div className="pt-6">
                <p className="text-xl sm:text-2xl font-bold text-slate-300">
                  Starts in <span className="text-emerald-400 font-mono font-black text-4xl sm:text-6xl ml-3 tracking-tighter">{nextPrayer?.remaining || '--:--'}</span>
                </p>
              </div>
            </div>
            <Icons.Clock className="absolute -top-20 -right-20 w-[30rem] h-[30rem] opacity-[0.03] -rotate-12 pointer-events-none" />
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-[3.5rem] p-12 border-2 border-slate-100 dark:border-slate-800 shadow-xl flex flex-col justify-center gap-10">
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-3xl flex items-center justify-center border-2 border-emerald-100 dark:border-emerald-500/20 shadow-inner">
                <Icons.MapPin className="w-8 h-8" />
              </div>
              <div>
                <p className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] mb-1">Your Location</p>
                <h3 className="text-3xl font-black text-slate-900 dark:text-white truncate">{location.city}</h3>
              </div>
            </div>
            <div className="h-0.5 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
            {prayerData && (
              <div className="space-y-4">
                <p className="text-emerald-700 dark:text-emerald-400 font-black text-3xl tracking-tighter leading-none">{prayerData.date.readable}</p>
                <p className="text-slate-500 dark:text-slate-400 font-bold text-xl arabic">
                  {prayerData.date.hijri.day} {prayerData.date.hijri.month.en} {prayerData.date.hijri.year} AH
                </p>
              </div>
            )}
          </div>
        </section>

        {/* AI Insight - Rich Contrast and Typography */}
        <section className="bg-emerald-50/50 dark:bg-emerald-950/30 p-12 rounded-[3.5rem] border-2 border-emerald-100 dark:border-emerald-900/40 relative overflow-hidden group">
          <div className="relative z-10 flex flex-col md:flex-row gap-10 items-center">
            <div className="w-20 h-20 bg-emerald-600 rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-emerald-600/40 shrink-0">
              <Icons.Sparkles className="w-10 h-10" />
            </div>
            <div className="space-y-6 text-center md:text-left flex-1">
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-emerald-50 leading-tight">
                {insight ? insight.split('|')[0] : 'The light of faith resides in every prayer.'}
              </p>
              <p className="text-4xl sm:text-6xl arabic font-black text-emerald-700 dark:text-emerald-400 leading-relaxed md:text-right">
                {insight ? insight.split('|')[1] : 'نماز مومن کی معراج ہے۔'}
              </p>
            </div>
          </div>
          <Icons.Sparkles className="absolute -bottom-10 -right-10 w-64 h-64 opacity-[0.03] group-hover:rotate-45 transition-transform duration-1000" />
        </section>

        {/* Prayer Grid - High Contrast Labels and Times */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
          {PRAYER_META.map(p => {
            const time = prayerData?.timings[p.name];
            const active = nextPrayer?.name === p.name;
            return (
              <div 
                key={p.name} 
                className={`p-8 rounded-[3rem] border-[3px] transition-all duration-500 group relative ${
                  active 
                    ? 'bg-white dark:bg-slate-800 border-emerald-500 shadow-[0_30px_60px_-15px_rgba(16,185,129,0.4)] scale-105 z-10' 
                    : 'bg-slate-50/50 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-700/50 shadow-sm'
                }`}
              >
                <div className={`text-5xl mb-8 group-hover:scale-110 transition-transform ${active ? 'grayscale-0' : 'opacity-70 group-hover:opacity-100'}`}>
                  {p.icon}
                </div>
                <div className="space-y-2 mb-8">
                  <p className={`text-[10px] font-black uppercase tracking-[0.3em] ${active ? 'text-emerald-600' : 'text-slate-400'}`}>{p.name}</p>
                  <h4 className={`text-2xl font-black ${active ? 'text-slate-900 dark:text-white' : 'text-slate-800 dark:text-slate-300'}`}>{p.urdu}</h4>
                </div>
                <div className={`h-1.5 rounded-full mb-8 ${active ? 'bg-emerald-500 w-full shadow-[0_0_10px_rgba(16,185,129,0.5)]' : 'bg-slate-200 dark:bg-slate-800 w-10'}`}></div>
                <p className={`text-3xl font-mono font-black tracking-tighter ${active ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-white'}`}>
                  {time || '--:--'}
                </p>
              </div>
            );
          })}
        </section>

        <footer className="text-center py-20 border-t-2 border-slate-50 dark:border-slate-900">
           <p className="text-slate-400 font-black text-xs uppercase tracking-[0.5em] mb-6">Built for the Ummah • NOOR App</p>
           <div className="w-16 h-1 bg-emerald-500 rounded-full mx-auto shadow-[0_0_10px_rgba(16,185,129,0.5)]"></div>
        </footer>
      </main>

      {/* Loading Screen - Bright and Dynamic */}
      {loading && !prayerData && (
        <div className="fixed inset-0 z-[100] bg-white dark:bg-[#020617] flex flex-col items-center justify-center gap-10">
          <div className="relative flex items-center justify-center">
            <div className="w-28 h-28 border-[10px] border-emerald-500/10 border-t-emerald-600 rounded-full animate-spin"></div>
            <div className="absolute w-14 h-14 bg-emerald-600 rounded-2xl animate-pulse shadow-2xl shadow-emerald-600/50"></div>
          </div>
          <p className="font-black text-emerald-700 dark:text-emerald-500 animate-pulse tracking-[0.5em] text-sm uppercase">Synchronizing Noor...</p>
        </div>
      )}
    </div>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
