import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { useLogin } from '../hooks/useProjectHub';

const SUBDOMAINS = [
  { host: 'neargrab.abdulkadir.in', active: true },
  { host: 'skaur.abdulkadir.in', active: false },
  { host: 'beyond-sleep.abdulkadir.in', active: false },
];

export function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();

  const [email, setEmail] = useState('');
  const [passphrase, setPassphrase] = useState('');
  const [showPassphrase, setShowPassphrase] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !passphrase) {
      setErrorMsg('Please enter both your admin email and passphrase.');
      return;
    }

    try {
      await login.mutateAsync({ email: email.trim(), password: passphrase });
      navigate('/');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Invalid credentials. Please try again.'
      );
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#141416] p-2 sm:p-3 flex flex-col">
      <div className="flex flex-1 flex-col w-full">
        {/* Top Bar */}
        <header className="flex items-center justify-between px-3 py-2.5 sm:px-5 sm:py-3">
          <Link
            to="/"
            className="flex items-center text-[20px] sm:text-[22px] font-bold tracking-[-0.03em] text-white"
          >
            <span>neargrab</span>
            <span className="ml-0.5 inline-block h-2 w-2 rounded-full bg-[#DDF247]" />
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-[#1F1F23] px-3.5 py-1.5 text-[12.5px] font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Public Board</span>
          </Link>
        </header>

        {/* Inner White Sheet */}
        <main className="bg-dot-grid flex-1 rounded-[18px] sm:rounded-[22px] border border-[#141416]/10 p-4 sm:p-6 md:p-8 flex flex-col justify-center">
          {/* Mobile Compact Banner */}
          <div className="mb-5 rounded-[18px] bg-[#141416] p-4 text-white md:hidden">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-[#1F1F23] px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-[#DDF247]" />
              Admin Gateway
            </div>
            <h1 className="mt-2 text-[20px] font-bold tracking-[-0.02em]">
              One session. <span className="text-[#DDF247]">Every project.</span>
            </h1>
            <p className="mt-1 font-mono text-[11px] text-zinc-400">
              neargrab.abdulkadir.in · *.abdulkadir.in
            </p>
          </div>

          <div className="mx-auto grid w-full max-w-[1040px] grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-center">
            {/* Left Dark Panel (Desktop) */}
            <div className="hidden md:flex md:col-span-6 relative overflow-hidden rounded-[22px] bg-[#141416] p-8 text-white flex-col justify-between min-h-[520px] shadow-[4px_4px_0px_#DDF247]">
              {/* Top-right acid-lime circle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-[#DDF247]"
              />

              <div className="relative z-10">
                <div className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-[#1F1F23] px-3 py-1 font-mono text-[10.5px] uppercase tracking-wider text-zinc-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#DDF247]" />
                  Admin Gateway
                </div>

                <h1 className="mt-7 text-[36px] font-bold leading-[1.08] tracking-[-0.03em]">
                  One session.
                  <br />
                  <span className="text-[#DDF247]">Every project.</span>
                </h1>

                <p className="mt-4 max-w-[340px] text-[13.5px] leading-relaxed text-zinc-400">
                  Signing in sets a scoped HttpOnly PASETO v4 cookie across all your
                  build-in-public project subdomains.
                </p>

                {/* Subdomain List */}
                <div className="mt-7 space-y-2.5">
                  {SUBDOMAINS.map((sub) => (
                    <div
                      key={sub.host}
                      className={`flex items-center justify-between rounded-[14px] border px-4 py-3 ${
                        sub.active
                          ? 'border-[#DDF247] bg-[#1C1C20]'
                          : 'border-zinc-800 bg-[#19191D]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            sub.active ? 'bg-[#DDF247]' : 'bg-[#2DD4BF]'
                          }`}
                        />
                        <span className="font-mono text-[12.5px] text-zinc-100">
                          {sub.host}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          sub.active
                            ? 'bg-[#DDF247] text-[#141416]'
                            : 'bg-zinc-800 text-zinc-400'
                        }`}
                      >
                        {sub.active ? 'Active' : 'Linked'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="relative z-10 mt-8 border-t border-zinc-800 pt-4 font-mono text-[10.5px] tracking-wider text-zinc-500">
                RUST AXUM · ARGON2ID · DOMAIN=.ABDULKADIR.IN
              </div>
            </div>

            {/* Right Sign-In Card */}
            <div className="md:col-span-6 flex justify-center">
              <div className="w-full max-w-[440px] rounded-[22px] border-[1.4px] border-[#141416] bg-white p-6 sm:p-8 shadow-[4px_4px_0px_#141416]">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-[12px] border-[1.4px] border-[#141416] bg-kpi-lavender shadow-[2px_2px_0px_#141416]">
                    <Lock className="h-5 w-5 text-[#141416]" />
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border-[1.4px] border-[#141416] bg-[#DDF247] px-3 py-1 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#141416]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    PASETO v4
                  </span>
                </div>

                <h2 className="mt-4 text-[24px] font-bold tracking-[-0.025em] text-[#141416]">
                  Admin Sign In
                </h2>
                <p className="mt-1 text-[13px] text-zinc-500">
                  Unlock inline Kanban drag-and-drop &amp; Markdown publishing.
                </p>

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                  {errorMsg && (
                    <div className="flex items-start gap-2.5 rounded-[14px] border-[1.4px] border-red-600 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-semibold text-[#141416]">
                      Admin Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                      <input
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="admin@abdulkadir.in"
                        className="w-full rounded-[14px] border-[1.4px] border-[#141416] bg-white py-2.5 pl-10 pr-3.5 font-mono text-[13px] text-[#141416] placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#DDF247]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-[12.5px] font-semibold text-[#141416]">
                        Passphrase
                      </label>
                      <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700">
                        ARGON2ID
                      </span>
                    </div>
                    <div className="relative">
                      <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                      <input
                        type={showPassphrase ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={passphrase}
                        onChange={(e) => setPassphrase(e.target.value)}
                        placeholder="••••••••••••••••••••"
                        className="w-full rounded-[14px] border-[1.4px] border-[#141416] bg-white py-2.5 pl-10 pr-11 font-mono text-[13px] text-[#141416] placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#DDF247]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassphrase((prev) => !prev)}
                        aria-label={showPassphrase ? 'Hide passphrase' : 'Show passphrase'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-[#141416]"
                      >
                        {showPassphrase ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={login.isPending}
                    className="neo-pill mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#DDF247] py-3 text-[14px] font-bold text-[#141416] disabled:opacity-60"
                  >
                    <span>
                      {login.isPending ? 'Unlocking...' : 'Unlock Workspace'}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="mt-6 flex items-center gap-2 border-t border-zinc-200 pt-4 font-mono text-[11px] text-zinc-500">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#2DD4BF]" />
                  <span>HttpOnly cookie persists across *.abdulkadir.in for 7 days.</span>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

