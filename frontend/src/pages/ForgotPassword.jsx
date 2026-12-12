import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft, Chrome, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useForgotPasswordMutation } from '../services/api.js';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [forgot, { isLoading }] = useForgotPasswordMutation();
  async function submit(event) {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      toast.error('Enter a valid email address.');
      return;
    }
    try {
      const response = await forgot({ email: email.trim().toLowerCase() }).unwrap();
      setResult({ method: response.method, message: response.message });
    } catch (error) {
      toast.error(error.data?.message || 'Could not process your request.');
    }
  }
  return (
    <main className="auth-shell auth-shell-editorial">
      <section className="auth-visual">
        <Link className="auth-brand" to="/login"><img src="/logo.svg" alt=""/><span>MoneyFlow</span></Link>
        <div className="visual-copy">
          <span className="eyebrow">PERSONAL FINANCE, SIMPLIFIED</span>
          <h1>Your money, in a clearer light.</h1>
          <p>Bring your everyday finances together. Know what comes in, what goes out, and what matters next.</p>
        </div>
        <div className="visual-orbit"><div className="orbit-card">
          <span>YOUR FINANCIAL SNAPSHOT</span><strong>BDT 38,420</strong>
          <small>A little more clarity, every day.</small>
          <div className="orbit-bars"><i/><i/><i/><i/><i/><i/><i/></div>
        </div></div>
        <div className="visual-caption">A calmer way to stay on top of your finances.</div>
      </section>
      <section className="auth-content">
        <div className="auth-card panel">
          <div className="eyebrow">ACCOUNT RECOVERY</div>
          <h1>{result?.method === 'google' ? 'Continue with Google' : result ? 'Check your inbox' : 'Forgot your password?'}</h1>
          <p className="muted">{result?.message || 'Enter the email address associated with your account. We will send a secure reset link if password sign-in is enabled.'}</p>
          {!result && <form className="form-stack auth-form" onSubmit={submit}>
            <label>Email address<input required type="email" maxLength="254" autoComplete="email" autoCapitalize="none" spellCheck="false" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label>
            <button className="primary-button" disabled={isLoading}>{isLoading ? 'Sending…' : 'Send reset link'} <Mail size={17}/></button>
          </form>}
          {result?.method === 'google' && <div className="google-recovery-actions"><div className="google-recovery-note"><ShieldCheck size={18}/><span>This account is secured by Google. No separate password reset is needed.</span></div><Link className="primary-button google-recovery-button" to="/login"><Chrome size={17}/> Continue to Google sign in</Link></div>}
          {result && result.method !== 'google' && <div className="recovery-confirmation"><Mail size={20}/><span>If a password-based account exists, check your inbox and spam folder for the reset instructions.</span></div>}
          <p className="auth-switch"><Link className="back-signin" to="/login"><ArrowLeft size={14}/> Back to sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
