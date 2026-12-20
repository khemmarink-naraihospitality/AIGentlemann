import {createRoot} from 'react-dom/client';
import {lazy, Suspense, useState, useEffect} from 'react';
import {GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup} from 'firebase/auth';
import {auth, logout} from './services/googleAuth';
import {GoogleSignInButton} from './components/GoogleSignInButton';
import './index.css';

const App = lazy(() => import('./App'));
function Login() {
  const [uid,setUid] = useState<string|null>();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  useEffect(() => onAuthStateChanged(auth, user => {
    if (user && (!user.emailVerified || !user.providerData.some(p=>['google.com','password'].includes(p.providerId)))) {
      setError('กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ');
      void logout();
    }
    setUid(user?.emailVerified && user.providerData.some(p=>['google.com','password'].includes(p.providerId)) ? user.uid : null);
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
        <img className="h-32 w-full object-cover" src="/src/assets/images/sample_cafe_golden_1796892983870.jpg" alt=""/>
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/90 to-transparent p-7 font-display text-3xl font-semibold">Gentermann<span className="text-amber-400">.</span></div>
      </div>
      <div className="p-7">
        <h1 className="mb-2 text-xl font-semibold">เข้าสู่สตูดิโอ</h1>
        <p className="mb-6 text-sm text-gray-300">สร้างวิดีโอจากภาพและจัดเก็บพรอมต์ของคุณ</p>
        <form className="grid gap-3 text-sm" onSubmit={async event => {
          event.preventDefault()
          if (busy) return
          const data = new FormData(event.currentTarget)
          setBusy(true)
          setError('')
          try {
            await signInWithEmailAndPassword(auth, String(data.get('email')).trim(), String(data.get('password')))
          } catch {
            setError('เข้าสู่ระบบไม่ได้ โปรดตรวจสอบอีเมลและรหัสผ่าน')
          } finally {
            setBusy(false)
          }
        }}>
          <label>ชื่อผู้ใช้ (อีเมล)
            <input className="mt-1 w-full rounded-lg border border-white/20 bg-black/30 p-3" name="email" type="email" autoComplete="username" required />
          </label>
          <label>รหัสผ่าน
            <input className="mt-1 w-full rounded-lg border border-white/20 bg-black/30 p-3" type="password" name="password" autoComplete="current-password" required />
          </label>
          <button className="rounded-lg bg-amber-400 p-3 font-semibold text-black disabled:opacity-50" disabled={busy || uid===undefined}>เข้าสู่ระบบ</button>
        </form>
        <p className="my-3 text-sm text-gray-400">หรือ</p>
        <GoogleSignInButton onClick={login} loading={busy || uid===undefined} label="เข้าสู่ระบบด้วย Google"/>
        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
      </div>
    </section>
  </main>
}
createRoot(document.getElementById('root')!).render(<Login/>);
