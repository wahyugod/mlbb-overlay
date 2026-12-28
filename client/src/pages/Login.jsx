import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Send, LogIn, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import api from '../services/api';
import useUiStyle from '../hooks/useUiStyle';
import UiStyleSwitcher from '../components/UiStyleSwitcher';

export function Login({ onAuthSuccess }) {
  const navigate = useNavigate();
  const { uiStyle, setUiStyle } = useUiStyle();

  const [userId, setUserId] = useState('');
  const [serverId, setServerId] = useState('');
  const [verificationCode, setVerificationCode] = useState('');

  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sendingCode, setSendingCode] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    if (countdown <= 0) {
      return undefined;
    }
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const validateIds = () => {
    const cleanUserId = userId.trim();
    const cleanServerId = serverId.trim();

    if (!/^\d{5,15}$/.test(cleanUserId)) {
      setError('Invalid User ID. Enter your numeric MLBB User ID (5–15 digits).');
      return false;
    }
    if (!/^\d{3,8}$/.test(cleanServerId)) {
      setError('Invalid Server ID. Enter your numeric MLBB Server/Zone ID (3–8 digits).');
      return false;
    }
    return true;
  };

  const handleSendCode = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!validateIds()) {
      return;
    }

    setSendingCode(true);
    try {
      const res = await api.sendVerificationCode(userId.trim(), serverId.trim());
      setCodeSent(true);
      setCountdown(300);
      setInfoMessage(res.message || 'Verification code sent to your in-game MLBB mail.');
    } catch (err) {
      setError(err.message || 'Failed to send verification code.');
    } finally {
      setSendingCode(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateIds()) {
      return;
    }

    const cleanCode = verificationCode.trim();
    if (!/^\d{4,8}$/.test(cleanCode)) {
      setError('Invalid verification code. Enter the numeric code from your MLBB mail.');
      return;
    }

    setLoggingIn(true);
    try {
      const res = await api.login(userId.trim(), serverId.trim(), cleanCode);
      if (onAuthSuccess) {
        onAuthSuccess(res.data);
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed. Check your verification code.');
    } finally {
      setLoggingIn(false);
    }
  };

  const formatCountdown = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className="app-shell flex flex-col items-center justify-center p-4 relative"
      data-ui-style={uiStyle}
    >
      <div className="absolute top-4 right-4">
        <UiStyleSwitcher value={uiStyle} onChange={setUiStyle} />
      </div>

      <div className="ui-card w-full max-w-md p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <div className="ui-subcard w-11 h-11 flex items-center justify-center ui-accent-icon">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl ui-title leading-tight">
              MLBB OBS Rank Overlay
            </h1>
            <p className="text-xs ui-muted">
              Connect your Mobile Legends account via in-game verification
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-950/60 border border-rose-700/80 px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-rose-100">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {infoMessage && (
          <div className="mb-4 rounded-xl bg-emerald-950/60 border border-emerald-700/80 px-3.5 py-2.5 flex items-start gap-2.5 text-sm text-emerald-100">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>{infoMessage}</span>
          </div>
        )}

        <form onSubmit={codeSent ? handleLogin : handleSendCode} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label htmlFor="userId" className="block text-xs font-medium ui-label mb-1.5">
                User ID
              </label>
              <input
                id="userId"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 603993738"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                disabled={sendingCode || loggingIn}
                className="ui-input w-full px-3 py-2.5 text-sm transition-colors"
              />
            </div>

            <div>
              <label htmlFor="serverId" className="block text-xs font-medium ui-label mb-1.5">
                Server ID
              </label>
              <input
                id="serverId"
                type="text"
                inputMode="numeric"
                placeholder="e.g. 8400"
                value={serverId}
                onChange={(e) => setServerId(e.target.value)}
                disabled={sendingCode || loggingIn}
                className="ui-input w-full px-3 py-2.5 text-sm transition-colors"
              />
            </div>
          </div>

          {!codeSent ? (
            <button
              type="submit"
              disabled={sendingCode}
              className="ui-btn-primary w-full font-semibold text-sm py-2.5 px-4 flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
            >
              {sendingCode ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending Verification Code...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Verification Code
                </>
              )}
            </button>
          ) : (
            <>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="verificationCode"
                    className="block text-xs font-medium ui-label"
                  >
                    In-Game Verification Code
                  </label>
                  {countdown > 0 ? (
                    <span className="text-[11px] ui-accent-text font-mono font-semibold">
                      Expires in {formatCountdown(countdown)}
                    </span>
                  ) : (
                    <span className="text-[11px] text-rose-500 font-semibold">
                      Code may have expired
                    </span>
                  )}
                </div>
                <input
                  id="verificationCode"
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter code from MLBB mail"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  disabled={loggingIn}
                  autoFocus
                  className="ui-input w-full px-3 py-2.5 text-sm tracking-widest font-mono transition-colors"
                />
              </div>

              <div className="flex gap-2.5">
                <button
                  type="submit"
                  disabled={loggingIn}
                  className="ui-btn-primary flex-1 font-semibold text-sm py-2.5 px-4 flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
                >
                  {loggingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-4 h-4" />
                      Connect Account
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleSendCode}
                  disabled={sendingCode || loggingIn}
                  className="ui-btn-secondary font-medium text-xs px-3.5 py-2.5 disabled:opacity-50 transition-colors"
                >
                  {sendingCode ? 'Sending...' : 'Resend'}
                </button>
              </div>
            </>
          )}
        </form>

        <div className="mt-6 pt-4 border-t ui-divider text-[11px] ui-muted leading-relaxed">
          Your session token is encrypted and stored strictly on the backend. It is never exposed
          to your browser or OBS overlay URL.
        </div>
      </div>
    </div>
  );
}

export default Login;
