import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, Camera, ChevronDown, ChevronUp, Clock3, ImagePlus, Music2, Pause, Play, Plus, Settings2, Sparkles, Trash2, Volume2, VolumeX, X } from 'lucide-react';

const DEFAULT_MILESTONES = [
  { id: 'new-year-2027', title: 'Giao thừa năm mới 2027', date: '2027-01-01T00:00', wish: 'Chúc mừng năm mới! Chúc bạn và gia đình bình an, mạnh khỏe và vạn sự như ý.' }
];
const DEFAULT_WISH = 'Mong năm mới mang đến thật nhiều bình an, những cuộc gặp gỡ đẹp và những điều tốt lành.';

function readStore(key, fallback) {
  try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; }
  catch { return fallback; }
}
function formatNumber(value) { return String(value).padStart(2, '0'); }

function useCountdown(target) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 250); return () => clearInterval(timer); }, []);
  const diff = Math.max(0, new Date(target).getTime() - now);
  return { days: Math.floor(diff / 86400000), hours: Math.floor(diff / 3600000) % 24, minutes: Math.floor(diff / 60000) % 60, seconds: Math.floor(diff / 1000) % 60, done: diff <= 0 };
}

function Fireworks() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let width = 0, height = 0, frame = 0, lastLaunch = 0, particles = [], rockets = [], raf = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
      width = window.innerWidth; height = window.innerHeight;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const burst = (x, y) => {
      const hue = [8, 35, 46, 340, 190][Math.floor(Math.random() * 5)];
      for (let i = 0; i < 42; i++) {
        const angle = Math.random() * Math.PI * 2, speed = 1 + Math.random() * 3.2;
        particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 45 + Math.random() * 28, hue, radius: 1 + Math.random() * 1.5 });
      }
    };
    const tick = (time) => {
      frame++;
      if (time - lastLaunch > 950) {
        const x = width * (.12 + Math.random() * .76), y = height * (.12 + Math.random() * .43);
        rockets.push({ x, y: height + 8, target: y, life: 48 }); lastLaunch = time;
      }
      ctx.clearRect(0, 0, width, height);
      rockets = rockets.filter(r => r.life > 0);
      rockets.forEach(r => {
        r.y += (r.target - r.y) / Math.max(1, r.life); r.life--;
        ctx.fillStyle = 'rgba(255,220,150,.9)'; ctx.fillRect(r.x, r.y, 2, 7);
        if (!r.life) burst(r.x, r.y);
      });
      particles = particles.filter(p => p.life > 0);
      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += .025; p.vx *= .99; p.life--;
        ctx.globalAlpha = Math.max(0, p.life / 70);
        ctx.fillStyle = `hsl(${p.hue} 90% 68%)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1; raf = requestAnimationFrame(tick);
    };
    resize(); window.addEventListener('resize', resize); raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, []);
  return <canvas className="fireworks" ref={canvasRef} aria-hidden="true" />;
}

function Countdown({ milestone }) {
  const time = useCountdown(milestone.date);
  const units = [['Ngày', time.days], ['Giờ', time.hours], ['Phút', time.minutes], ['Giây', time.seconds]];
  return <section className="countdown glass-panel">
    <div className="section-kicker"><Clock3 size={15}/> ĐẾM NGƯỢC ĐẾN KHOẢNH KHẮC</div>
    <h2>{milestone.title}</h2>
    {time.done ? <div className="countdown-done">✨ Đã đến khoảnh khắc đặc biệt! ✨</div> :
      <div className="time-grid">{units.map(([label, value]) => <div className="time-unit" key={label}><strong>{formatNumber(value)}</strong><span>{label}</span></div>)}</div>}
    <p className="milestone-date"><CalendarDays size={14}/> {new Date(milestone.date).toLocaleString('vi-VN', { dateStyle: 'full', timeStyle: 'short' })}</p>
  </section>;
}

function App() {
  const [milestones, setMilestones] = useState(() => readStore('hny-milestones', DEFAULT_MILESTONES));
  const [activeId, setActiveId] = useState(() => readStore('hny-active', DEFAULT_MILESTONES[0].id));
  const [wishes, setWishes] = useState(() => readStore('hny-wishes', [DEFAULT_WISH]));
  const [photos, setPhotos] = useState(() => readStore('hny-photos', []));
  const [musicUrl, setMusicUrl] = useState('');
  const [musicName, setMusicName] = useState('');
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.55);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newWish, setNewWish] = useState('');
  const [newMilestone, setNewMilestone] = useState({ title: '', date: '', wish: '' });
  const [zoomPhoto, setZoomPhoto] = useState(null);
  const [wishIndex, setWishIndex] = useState(0);
  const audioRef = useRef(null);
  const photoInput = useRef(null);
  const musicInput = useRef(null);
  const active = milestones.find(m => m.id === activeId) || milestones[0];

  useEffect(() => { localStorage.setItem('hny-milestones', JSON.stringify(milestones)); }, [milestones]);
  useEffect(() => { localStorage.setItem('hny-active', JSON.stringify(activeId)); }, [activeId]);
  useEffect(() => { localStorage.setItem('hny-wishes', JSON.stringify(wishes)); }, [wishes]);
  useEffect(() => { localStorage.setItem('hny-photos', JSON.stringify(photos)); }, [photos]);

  const addPhotos = (files) => {
    const selected = [...files].filter(f => f.type.startsWith('image/'));
    const next = selected.map(file => ({ id: crypto.randomUUID(), name: file.name, url: URL.createObjectURL(file), file }));
    setPhotos(current => [...current, ...next]);
  };
  const removePhoto = (id) => setPhotos(current => {
    const photo = current.find(p => p.id === id); if (photo?.url) URL.revokeObjectURL(photo.url);
    return current.filter(p => p.id !== id);
  });
  const addMilestone = (event) => {
    event.preventDefault();
    if (!newMilestone.title.trim() || !newMilestone.date) return;
    const item = { ...newMilestone, id: crypto.randomUUID(), wish: newMilestone.wish.trim() || 'Chúc bạn có một ngày thật đáng nhớ!' };
    setMilestones(current => [...current, item]); setActiveId(item.id);
    setNewMilestone({ title: '', date: '', wish: '' });
  };
  const addWish = (event) => {
    event.preventDefault(); if (!newWish.trim()) return;
    setWishes(current => [...current, newWish.trim()]); setNewWish('');
  };
  const chooseMusic = (file) => {
    if (!file) return;
    if (musicUrl) URL.revokeObjectURL(musicUrl);
    const url = URL.createObjectURL(file); setMusicUrl(url); setMusicName(file.name); setPlaying(false);
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.src = url; audioRef.current.load(); }
  };
  const toggleMusic = async () => {
    const audio = audioRef.current; if (!audio || !musicUrl) { musicInput.current?.click(); return; }
    if (playing) { audio.pause(); setPlaying(false); } else { try { await audio.play(); setPlaying(true); } catch { setPlaying(false); } }
  };
  useEffect(() => { if (audioRef.current) audioRef.current.volume = volume; }, [volume, musicUrl]);

  return <main className="app-shell">
    <Fireworks />
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/>
    <header className="topbar">
      <a className="brand" href="#"><span className="brand-mark">✦</span> HAPPY NEW YEAR</a>
      <button className="icon-button settings-trigger" onClick={() => setSettingsOpen(v => !v)} aria-label="Mở cài đặt"><Settings2 size={19}/></button>
    </header>

    <section className="hero">
      <div className="hero-overline"><span/> NEW BEGINNINGS · 2027 <span/></div>
      <h1>Chúc Mừng <em>Năm Mới</em></h1>
      <p className="hero-subtitle">An khang · Thịnh vượng · Vạn sự như ý</p>
      <div className="hero-ornament"><span/>✧<span/></div>
      {active && <Countdown milestone={active}/>}
      <p className="hero-wish">{wishes.length ? wishes[wishIndex % wishes.length] : DEFAULT_WISH}</p>
      <button className="wish-refresh" onClick={() => setWishIndex(i => i + 1)}><Sparkles size={15}/> Đổi lời chúc</button>
    </section>

    <section className="content-section photo-section">
      <div className="section-heading"><div><div className="section-kicker"><Camera size={15}/> KHOẢNH KHẮC ĐÁNG NHỚ</div><h2>Album của chúng ta</h2></div><button className="outline-button" onClick={() => photoInput.current?.click()}><ImagePlus size={16}/> Thêm ảnh</button></div>
      <input ref={photoInput} hidden type="file" accept="image/*" multiple onChange={e => { addPhotos(e.target.files); e.target.value = ''; }}/>
      {photos.length ? <div className="photo-grid">{photos.map((photo, index) => <figure className="photo-card" key={photo.id}><button className="photo-open" onClick={() => setZoomPhoto(photo)}><img src={photo.url} alt={photo.name}/></button><figcaption>MEMORY {String(index + 1).padStart(2, '0')}</figcaption><button className="photo-delete" onClick={() => removePhoto(photo.id)} aria-label="Xóa ảnh"><X size={14}/></button></figure>)}</div> :
        <button className="empty-photos" onClick={() => photoInput.current?.click()}><ImagePlus size={28}/><strong>Thêm những tấm ảnh đầu tiên</strong><span>Chọn ảnh từ thiết bị để lưu lại khoảnh khắc đẹp</span></button>}
    </section>

    <section className="content-section wishes-section">
      <div className="section-kicker"><Sparkles size={15}/> GỬI ĐIỀU TỐT ĐẸP</div><h2>Những lời chúc đầu năm</h2>
      <div className="wish-list">{wishes.map((wish, i) => <article className="wish-card" key={i}><span>✧</span><p>{wish}</p><button onClick={() => setWishes(current => current.filter((_, index) => index !== i))} aria-label="Xóa lời chúc"><Trash2 size={14}/></button></article>)}</div>
    </section>

    <footer className="footer"><div className="footer-star">✦</div><p>Chúc một năm mới bình an và rực rỡ.</p><span>MADE WITH WARM WISHES</span></footer>

    <div className="music-dock">
      <div className="music-icon"><Music2 size={18}/></div><div className="music-info"><strong>{musicName || 'Nhạc của mùa xuân'}</strong><span>{musicName ? 'Nhạc do bạn chọn' : 'Thêm một bản nhạc yêu thích'}</span></div>
      <button className="music-play" onClick={toggleMusic} aria-label={playing ? 'Tạm dừng nhạc' : 'Phát nhạc'}>{playing ? <Pause size={17}/> : <Play size={17}/>}</button>
      <button className="music-volume" onClick={() => setVolume(v => v > 0 ? 0 : .55)} aria-label="Bật tắt âm lượng">{volume ? <Volume2 size={17}/> : <VolumeX size={17}/>}</button>
      <input aria-label="Âm lượng" className="volume-range" type="range" min="0" max="1" step=".05" value={volume} onChange={e => setVolume(Number(e.target.value))}/>
      <button className="music-add" onClick={() => musicInput.current?.click()} aria-label="Chọn nhạc"><Plus size={17}/></button>
      <input ref={musicInput} hidden type="file" accept="audio/*" onChange={e => chooseMusic(e.target.files?.[0])}/>
      <audio ref={audioRef} loop onEnded={() => setPlaying(false)} onPause={() => setPlaying(false)} onPlay={() => setPlaying(true)}/>
    </div>

    {settingsOpen && <div className="settings-backdrop" onClick={() => setSettingsOpen(false)}><aside className="settings-panel" onClick={e => e.stopPropagation()}>
      <div className="settings-title"><div><div className="section-kicker"><Settings2 size={14}/> TÙY CHỈNH TRANG</div><h2>Cài đặt nội dung</h2></div><button className="icon-button" onClick={() => setSettingsOpen(false)}><X size={18}/></button></div>
      <section className="settings-group"><h3><Clock3 size={16}/> Mốc thời gian</h3>
        <label className="field-label">Mốc đang hiển thị</label><select value={activeId} onChange={e => setActiveId(e.target.value)}>{milestones.map(m => <option value={m.id} key={m.id}>{m.title}</option>)}</select>
        {milestones.map(m => <div className="manage-row" key={m.id}><span>{m.title}</span>{milestones.length > 1 && <button onClick={() => { setMilestones(list => list.filter(x => x.id !== m.id)); if (activeId === m.id) setActiveId(milestones.find(x => x.id !== m.id)?.id); }}><Trash2 size={14}/></button>}</div>)}
        <form className="settings-form" onSubmit={addMilestone}><input placeholder="Tên cột mốc" value={newMilestone.title} onChange={e => setNewMilestone(v => ({...v,title:e.target.value}))} required/><input type="datetime-local" value={newMilestone.date} onChange={e => setNewMilestone(v => ({...v,date:e.target.value}))} required/><textarea placeholder="Lời chúc khi đến mốc (không bắt buộc)" value={newMilestone.wish} onChange={e => setNewMilestone(v => ({...v,wish:e.target.value}))}/><button className="primary-button" type="submit"><Plus size={15}/> Thêm cột mốc</button></form>
      </section>
      <section className="settings-group"><h3><Sparkles size={16}/> Thêm lời chúc</h3><form className="settings-form" onSubmit={addWish}><textarea placeholder="Viết lời chúc của bạn..." value={newWish} onChange={e => setNewWish(e.target.value)} required/><button className="primary-button" type="submit"><Plus size={15}/> Lưu lời chúc</button></form></section>
      <p className="settings-note">Nội dung được lưu trên trình duyệt hiện tại. Ảnh và nhạc đã chọn không tự đồng bộ sang thiết bị khác.</p>
    </aside></div>}
    {zoomPhoto && <div className="lightbox" onClick={() => setZoomPhoto(null)}><button className="icon-button lightbox-close" onClick={() => setZoomPhoto(null)}><X/></button><img src={zoomPhoto.url} alt={zoomPhoto.name}/></div>}
  </main>;
}

export default App;