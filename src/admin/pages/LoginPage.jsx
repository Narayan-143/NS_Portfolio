import React, { useState } from 'react';
import { Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useAdmin } from '../AdminContext';

export default function LoginPage() {
  const { login, notify, saving, bootstrapError } = useAdmin();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!identifier.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())) return setError('Enter a valid administrator email.');
    if (!password) return setError('Enter your password.');
    setSubmitting(true);
    try { await login(identifier.trim(), password); }
    catch (failure) { setError(failure.message); notify(failure.message, 'error'); }
    finally { setSubmitting(false); }
  };
  return <main className="flex min-h-screen items-center justify-center bg-chocolate-950 px-4 py-10 text-cream">
    <div className="w-full max-w-md">
      <a href="/" className="mb-7 inline-flex items-center gap-2 text-xs font-semibold text-cream/50 hover:text-cream"><span className="text-burnt">←</span> Back to portfolio</a>
      <div className="rounded-3xl border border-cream/10 bg-chocolate-900/90 p-6 shadow-2xl shadow-black/30 sm:p-9">
        <div className="mb-7 flex items-center gap-3"><span className="rounded-2xl border border-burnt/30 bg-burnt/10 p-3 text-burnt"><ShieldCheck className="h-6 w-6" /></span><div><p className="text-xs font-mono uppercase tracking-[.2em] text-burnt">Private access</p><h1 className="text-2xl font-extrabold">Admin sign in</h1></div></div>
        <p className="mb-6 text-sm leading-relaxed text-cream/55">Sign in to manage your portfolio draft. Public visitors do not need an account.</p>
        {bootstrapError && <div role="status" className="mb-4 rounded-xl border border-amber-300/20 bg-amber-200/5 px-3.5 py-3 text-xs leading-relaxed text-amber-100/80">{bootstrapError}</div>}
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div><label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold text-cream/75">Administrator email</label><input id="admin-email" type="email" autoComplete="username" required value={identifier} onChange={(event) => setIdentifier(event.target.value)} className="w-full rounded-xl border border-cream/15 bg-chocolate-950 px-4 py-3 text-sm outline-none focus:border-burnt" placeholder="you@example.com" /></div>
          <div><label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold text-cream/75">Password</label><div className="relative"><input id="admin-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-cream/15 bg-chocolate-950 px-4 py-3 pr-12 text-sm outline-none focus:border-burnt" placeholder="Enter your password" /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-cream/45 hover:text-cream">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></div>
          {error && <div role="alert" className="rounded-xl border border-red-400/20 bg-red-950/60 px-3.5 py-3 text-sm text-red-100">{error}</div>}
          <button disabled={submitting || saving} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-burnt px-4 font-bold text-white transition hover:bg-burnt-600 disabled:cursor-wait disabled:opacity-60"><LockKeyhole className="h-4 w-4" />{submitting ? 'Signing in…' : 'Sign in securely'}</button>
        </form>
        <p className="mt-5 text-center text-[11px] text-cream/35">Administrator accounts are provisioned privately. Registration is disabled.</p>
      </div>
    </div>
  </main>;
}
