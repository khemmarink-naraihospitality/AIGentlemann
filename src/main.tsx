import {createRoot} from 'react-dom/client';
import {lazy, Suspense, useState, useEffect} from 'react';
import {GoogleAuthProvider, onAuthStateChanged, signInWithPopup} from 'firebase/auth';
import {auth, logout} from './services/googleAuth';
import {GoogleSignInButton} from './components/GoogleSignInButton';
import './index.css';

const App = lazy(() => import('./App'));
function Login() {
  const [uid,setUid] = useState<string|null>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  useEffect(() => onAuthStateChanged(auth, user => {
    if (user && (!user.emailVerified || !user.providerData.some(p=>p.providerId==='google.com'))) {
      setError('กรุณาใช้บัญชี Google ที่ยืนยันอีเมลแล้ว');
      void logout();
    }
    setUid(user?.emailVerified && user.providerData.some(p=>p.providerId==='google.com') ? user.uid : null);
  }),[]);
  async function login() {
    setBusy(true);
    setError('');
    try { await signInWithPopup(auth,new GoogleAuthProvider()); }
    catch(e:any) {
      setError(e.code==='auth/unauthorized-domain' ? 'ต้องเพิ่มโดเมนนี้ใน Firebase ก่อนเข้าสู่ระบบ' :
        e.code==='auth/popup-blocked' ? 'กรุณาอนุญาตหน้าต่างป๊อปอัปแล้วลองอีกครั้ง' : 'เข้าสู่ระบบไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally { setBusy(false); }
  }
  if(uid) return <Suspense fallback="กำลังเปิดสตูดิโอ…"><App key={uid} uid={uid}/></Suspense>;
  return <main className="grid min-h-dvh place-items-center p-5">
    <section className="w-full max-w-sm overflow-hidden rounded-3xl border border-white/10 bg-[#15181e] shadow-2xl">
      <div className="relative">
        <img className="h-52 w-full object-cover" src="/src/assets/images/sample_cafe_golden_1796892983870.jpg" alt=""/>
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/90 to-transparent p-7 font-display text-3xl font-semibold">Genterman<span className="text-amber-400">.</span></div>
      </div>
      <div className="p-7">
        <h1 className="mb-2 text-xl font-semibold">เข้าสู่สตูดิโอ</h1>
        <p className="mb-6 text-sm text-gray-300">สร้างวิดีโอจากภาพและจัดเก็บพรอมต์ของคุณ</p>
        <GoogleSignInButton onClick={login} loading={busy || uid===undefined} label="เข้าสู่ระบบด้วย Google"/>
        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
      </div>
    </section>
  </main>
}
createRoot(document.getElementById('root')!).render(<Login/>);
