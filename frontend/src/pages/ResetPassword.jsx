import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useResetPasswordMutation } from '../services/api.js';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [reset, { isLoading }] = useResetPasswordMutation();
  async function submit(event) {
    event.preventDefault();
    if (password !== confirm) return toast.error('Passwords do not match.');
    try {
      const result = await reset({ token, password }).unwrap();
      toast.success(result.message || 'Password reset successfully');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(error.data?.message || 'This reset link is invalid or expired.');
    }
  }
  return <main className="auth-shell auth-shell-editorial"><section className="auth-visual"><div className="auth-brand"><img src="/logo.svg" alt=""/><span>MoneyTrack</span></div><div className="visual-copy"><span className="eyebrow">SECURE YOUR ACCOUNT</span><h1>A fresh start for your finances.</h1><p>Choose a strong password you have not used before.</p></div><div className="visual-orbit"><div className="orbit-card"><span>Private by design</span><strong>Secure access</strong><small>Your money stays yours.</small></div></div></section><section className="auth-content"><div className="auth-card panel"><div className="eyebrow">CREATE NEW PASSWORD</div><h1>Reset password</h1><p className="muted">Choose a new password for your MoneyTrack account.</p><form className="form-stack auth-form" onSubmit={submit}><label>New password<div className="password-input-wrap"><input required type={showPassword ? 'text' : 'password'} minLength="8" maxLength="72" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /><button className="password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label><label>Confirm password<div className="password-input-wrap"><input required type={showConfirm ? 'text' : 'password'} minLength="8" maxLength="72" autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder="Enter it again" /><button className="password-toggle" type="button" onClick={() => setShowConfirm((visible) => !visible)} aria-label={showConfirm ? 'Hide password' : 'Show password'} aria-pressed={showConfirm}>{showConfirm ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label><button className="primary-button" disabled={isLoading}>{isLoading ? 'Updating…' : 'Reset password'}</button></form><div className="reset-actions"><Link className="secondary-button" to="/login"><ArrowLeft size={14}/> Login directly</Link></div><p className="auth-switch">Already have your password? <Link to="/login">Sign in</Link></p></div></section></main>;
}
