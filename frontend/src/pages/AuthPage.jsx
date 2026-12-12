import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useLoginMutation, useSignupMutation, useGoogleLoginMutation } from '../services/api.js';
import { useDispatch } from 'react-redux';
import { setUser } from '../features/auth/authSlice.js';

export default function AuthPage({ mode }) {
  const signup = mode === 'signup';
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [login, { isLoading: loggingIn }] = useLoginMutation();
  const [register, { isLoading: signingUp }] = useSignupMutation();
  const [googleLogin] = useGoogleLoginMutation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const returnTo = location.state?.from || '/';
  const busy = loggingIn || signingUp;

  async function submit(event) {
    event.preventDefault();
    const email = form.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      toast.error('Enter a valid email address.');
      return;
    }
    try {
      const result = await (signup ? register({ ...form, email }) : login({ email, password: form.password })).unwrap();
      dispatch(setUser(result.user));
      toast.success(signup ? 'Account created' : 'Welcome back');
      navigate(returnTo, { replace: true });
    } catch (error) { toast.error(error.data?.message || 'Authentication failed'); }
  }
  const google = useCallback(async (response) => {
    try {
      const result = await googleLogin(response.credential).unwrap();
      dispatch(setUser(result.user));
      navigate(returnTo, { replace: true });
    } catch (error) { toast.error(error.data?.message || 'Google sign-in failed'); }
  }, [dispatch, googleLogin, navigate, returnTo]);

  return (
    <main className="auth-shell auth-shell-editorial">
      <section className="auth-visual">
        <Link className="auth-brand" to="/"><img src="/logo.svg" alt=""/><span>MoneyFlow</span></Link>
        <div className="visual-copy"><span className="eyebrow">PERSONAL FINANCE, SIMPLIFIED</span><h1>{signup ? 'Make room for better money habits.' : 'Your money, in a clearer light.'}</h1><p>Bring your everyday finances together. Know what comes in, what goes out, and what matters next.</p></div>
        <div className="visual-orbit"><div className="orbit-card"><span>YOUR FINANCIAL SNAPSHOT</span><strong>BDT 38,420</strong><small>A little more clarity, every day.</small><div className="orbit-bars"><i/><i/><i/><i/><i/><i/><i/></div></div></div>
        <div className="visual-caption">A calmer way to stay on top of your finances.</div>
      </section>
      <section className="auth-content">
        <div className="auth-card panel">
          <div className="eyebrow">{signup ? 'START WITH A CLEAR VIEW' : 'WELCOME BACK'}</div>
          <h1>{signup ? 'Create your account' : 'Sign in to MoneyFlow'}</h1>
          <p className="muted">{signup ? 'A more thoughtful relationship with money starts here.' : 'Your financial picture is right where you left it.'}</p>
          <form className="form-stack auth-form" onSubmit={submit}>
            {signup && <label>Full name<input required minLength="2" maxLength="60" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" /></label>}
            <label>Email address<input required type="email" maxLength="254" autoComplete="email" autoCapitalize="none" spellCheck="false" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@example.com" /></label>
            <label>Password<div className="password-input-wrap"><input required minLength="8" maxLength="72" type={showPassword ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" /><button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
            {!signup && <div className="forgot-row"><Link to="/forgot-password">Forgot password?</Link></div>}
            <button className="primary-button" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={17}/></button>
          </form>
          <div className="or-line"><span>OR CONTINUE WITH</span></div>
          {import.meta.env.VITE_GOOGLE_CLIENT_ID ? <div className="google-area"><GoogleButton onCredential={google}/></div> : <p className="muted tiny center">Google sign-in is available after configuring your Google Client ID.</p>}
          <p className="auth-switch">{signup ? 'Already have an account?' : 'New to MoneyFlow?'} <Link to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create account'}</Link></p>
        </div>
        <p className="auth-foot">Thoughtful money habits start here.</p>
      </section>
    </main>
  );
}

let initializedGoogleClientId = null;
let latestGoogleCredentialHandler = null;

function GoogleButton({ onCredential }) {
  latestGoogleCredentialHandler = onCredential;

  useEffect(() => {
    let active = true;
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    const render = () => {
      if (!active || !window.google?.accounts?.id) return;
      if (initializedGoogleClientId !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => latestGoogleCredentialHandler?.(response),
        });
        initializedGoogleClientId = clientId;
      }
      const slot = document.getElementById('google-button-slot');
      if (slot) {
        slot.innerHTML = '';
        window.google.accounts.id.renderButton(slot, { theme: 'filled_black', size: 'large', shape: 'pill', width: 220 });
      }
    };

    if (window.google?.accounts?.id) render();
    else {
      let script = document.getElementById('google-gsi');
      if (!script) {
        script = document.createElement('script');
        script.id = 'google-gsi';
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', render);
      if (script.dataset.loaded === 'true') render();
      script.addEventListener('load', () => { script.dataset.loaded = 'true'; }, { once: true });
    }
    return () => { active = false; };
  }, []);

  return <div id="google-button-slot"/>;
}
