import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  RefreshCw,
  LogOut,
  Copy,
  Check,
  ExternalLink,
  Sliders,
  Monitor,
  RotateCcw,
  AlertCircle,
  Save,
  Loader2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
} from 'lucide-react';
import api from '../services/api';
import usePlayerData from '../hooks/usePlayerData';
import PlayerCard from '../components/PlayerCard';
import ConnectionStatus from '../components/ConnectionStatus';
import LoadingState from '../components/LoadingState';

const DEFAULT_SETTINGS = {
  slug: '',
  theme: 'gradient',
  layout: 'compact',
  refreshInterval: 60,
  showAvatar: false,
  showUsername: false,
  showLevel: false,
  showUserId: false,
  showCurrentRank: true,
  showHighestRank: false,
  showUpdatedAt: false,
  showConnectionStatus: false,
  contentScale: 200,
  cardPadding: 34,
  elementGap: 22,
  contentAlign: 'between',
  showCard: true,
  bgColor: '#051b16',
  bgColorSecondary: '#064e3b',
  borderColor: 'none',
  customText: 'W=10 L=100',
  customTextFont: 'Rajdhani',
  customTextColor: '#fbbf24',
  customTextSize: 70,
  customTextPosition: 'bottom-left',
};

const FONT_OPTIONS = [
  'Rajdhani',
  'Inter',
  'Orbitron',
  'Bebas Neue',
  'Montserrat',
  'Poppins',
  'JetBrains Mono',
];

const TEXT_COLOR_PRESETS = ['#f8fafc', '#fbbf24', '#38bdf8', '#34d399', '#fb7185', '#c084fc'];

const TEXT_POSITION_OPTIONS = [
  { value: 'top-left', label: 'Top Left' },
  { value: 'top-center', label: 'Top Center' },
  { value: 'top-right', label: 'Top Right' },
  { value: 'bottom-left', label: 'Bottom Left' },
  { value: 'bottom-center', label: 'Bottom Center' },
  { value: 'bottom-right', label: 'Bottom Right' },
];

const BG_COLOR_PRESETS = [
  { label: 'Obsidian', primary: '#0d1117', secondary: '#1e1b4b' },
  { label: 'Midnight', primary: '#070b18', secondary: '#0c4a6e' },
  { label: 'Crimson', primary: '#1f0812', secondary: '#4c0519' },
  { label: 'Emerald', primary: '#051b16', secondary: '#064e3b' },
  { label: 'Royal Gold', primary: '#1c1408', secondary: '#451a03' },
  { label: 'Violet', primary: '#140b24', secondary: '#3b0764' },
];

const PREVIEW_PRESETS = [
  { label: '1080 × 380', width: 1080, height: 380 },
  { label: '1080 × 280', width: 1080, height: 280 },
  { label: '1080 × 200', width: 1080, height: 200 },
  { label: '1080 × 520', width: 1080, height: 520 },
];

const ALIGN_OPTIONS = [
  { value: 'between', label: 'Spread', icon: AlignJustify },
  { value: 'left', label: 'Left', icon: AlignLeft },
  { value: 'center', label: 'Center', icon: AlignCenter },
  { value: 'right', label: 'Right', icon: AlignRight },
];

export function Dashboard({ onLogout }) {
  const navigate = useNavigate();

  const {
    data: profile,
    loading: profileLoading,
    refreshing,
    error: profileError,
    connectionStatus,
    refresh,
  } = usePlayerData({ mode: 'dashboard' });

  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [settingsError, setSettingsError] = useState('');
  const [copied, setCopied] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Live 1:1 OBS preview box dimensions
  const [previewWidth, setPreviewWidth] = useState(1080);
  const [previewHeight, setPreviewHeight] = useState(380);
  const previewContainerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(560);

  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) {
      return undefined;
    }
    const updateWidth = () => {
      const next = el.clientWidth - 24;
      if (next > 100) {
        setContainerWidth(next);
      }
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadSettings() {
      try {
        const res = await api.getOverlaySettings();
        if (active && res.data) {
          setSettings((prev) => ({ ...prev, ...res.data }));
        }
      } catch (err) {
        if (active) {
          setSettingsError(err.message || 'Failed to load overlay settings');
        }
      } finally {
        if (active) {
          setSettingsLoading(false);
        }
      }
    }
    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const overlayUrl = settings.slug ? `${window.location.origin}/overlay/${settings.slug}` : '';

  const handleCopyUrl = async () => {
    if (!overlayUrl) {
      return;
    }
    try {
      await navigator.clipboard.writeText(overlayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setSettingsError('Could not copy URL to clipboard.');
    }
  };

  const handleToggle = (key) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
    setSaveMessage('');
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsError('');
    setSaveMessage('');
    try {
      const res = await api.updateOverlaySettings({
        theme: settings.theme,
        layout: settings.layout,
        refreshInterval: Number(settings.refreshInterval),
        showAvatar: settings.showAvatar,
        showUsername: settings.showUsername,
        showLevel: settings.showLevel,
        showUserId: settings.showUserId,
        showCurrentRank: settings.showCurrentRank,
        showHighestRank: settings.showHighestRank,
        showUpdatedAt: settings.showUpdatedAt,
        showConnectionStatus: settings.showConnectionStatus,
        contentScale: Number(settings.contentScale),
        cardPadding: Number(settings.cardPadding),
        elementGap: Number(settings.elementGap),
        contentAlign: settings.contentAlign,
        showCard: settings.showCard,
        bgColor: settings.bgColor,
        bgColorSecondary: settings.bgColorSecondary,
        borderColor: settings.borderColor,
        customText: settings.customText,
        customTextFont: settings.customTextFont,
        customTextColor: settings.customTextColor,
        customTextSize: Number(settings.customTextSize),
        customTextPosition: settings.customTextPosition,
      });
      if (res.data) {
        setSettings((prev) => ({ ...prev, ...res.data }));
      }
      setSaveMessage('Overlay configuration saved.');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      setSettingsError(err.message || 'Failed to save overlay settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleRegenerateSlug = async () => {
    setSavingSettings(true);
    setSettingsError('');
    setSaveMessage('');
    try {
      const res = await api.updateOverlaySettings({ regenerateSlug: true });
      if (res.data) {
        setSettings((prev) => ({ ...prev, ...res.data }));
      }
      setSaveMessage('Generated new secret overlay URL.');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      setSettingsError(err.message || 'Failed to regenerate overlay URL.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await api.logout();
    } catch {
      // Clear local state regardless
    } finally {
      if (onLogout) {
        onLogout();
      }
      navigate('/login', { replace: true });
    }
  };

  const toggleItems = [
    { key: 'showCard', label: 'Show Card Background' },
    { key: 'showAvatar', label: 'Show Avatar' },
    { key: 'showUsername', label: 'Show Username' },
    { key: 'showLevel', label: 'Show Player Level' },
    { key: 'showUserId', label: 'Show User ID' },
    { key: 'showCurrentRank', label: 'Show Current Rank' },
    { key: 'showHighestRank', label: 'Show Highest Rank' },
    { key: 'showUpdatedAt', label: 'Show Last Updated' },
    { key: 'showConnectionStatus', label: 'Show Connection Status' },
  ];

  const previewScale = Math.min(1, containerWidth / previewWidth);
  const scaledHeight = Math.round(previewHeight * previewScale);

  return (
    <div className="app-shell text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="font-display font-bold text-xl text-white tracking-wide">
              MLBB OBS Rank Overlay
            </h1>
            <ConnectionStatus status={connectionStatus} />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={refresh}
              disabled={refreshing || profileLoading}
              className="rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 px-3.5 py-2 text-xs font-semibold text-slate-100 flex items-center gap-2 disabled:opacity-50 transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-sky-400' : ''}`}
              />
              {refreshing ? 'Refreshing...' : 'Refresh Profile'}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/60 px-3.5 py-2 text-xs font-semibold text-rose-200 flex items-center gap-1.5 disabled:opacity-50 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live 1:1 OBS Preview & OBS URL */}
        <div className="lg:col-span-7 space-y-6">
          {/* Live Overlay Preview */}
          <section className="rounded-2xl bg-slate-950/80 border border-slate-800/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-sky-400" />
                <h2 className="font-semibold text-sm text-white">Live OBS Preview (1:1 Scale)</h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {PREVIEW_PRESETS.map((preset) => {
                  const active =
                    previewWidth === preset.width && previewHeight === preset.height;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setPreviewWidth(preset.width);
                        setPreviewHeight(preset.height);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-colors ${
                        active
                          ? 'bg-sky-500/20 border-sky-500/60 text-sky-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {profileError && (
              <div className="mb-4 rounded-xl bg-amber-950/40 border border-amber-800/60 px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>{profileError}</span>
              </div>
            )}

            <div
              ref={previewContainerRef}
              className="rounded-xl border border-dashed border-slate-700/80 p-3 flex items-center justify-center overflow-hidden"
              style={{
                backgroundImage:
                  'linear-gradient(45deg, #111827 25%, transparent 25%), linear-gradient(-45deg, #111827 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #111827 75%), linear-gradient(-45deg, transparent 75%, #111827 75%)',
                backgroundSize: '16px 16px',
                backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                backgroundColor: '#0b1120',
              }}
            >
              {profileLoading && !profile ? (
                <LoadingState message="Fetching MLBB profile..." compact />
              ) : (
                <div
                  style={{
                    width: `${Math.round(previewWidth * previewScale)}px`,
                    height: `${scaledHeight}px`,
                    position: 'relative',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${previewWidth}px`,
                      height: `${previewHeight}px`,
                      transform: `scale(${previewScale})`,
                      transformOrigin: 'top left',
                    }}
                  >
                    <PlayerCard
                      profile={profile}
                      settings={settings}
                      connectionStatus={connectionStatus}
                      isOverlay
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
              <span>
                Preview OBS Box:{' '}
                <strong className="font-mono text-slate-200">
                  {previewWidth} × {previewHeight} px
                </strong>
              </span>
              <span>Element Scale: {settings.contentScale}%</span>
            </div>
          </section>

          {/* OBS Browser Source URL */}
          <section className="rounded-2xl bg-slate-950/80 border border-slate-800/90 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-sm text-white">OBS Browser Source URL</h2>
              <button
                type="button"
                onClick={handleRegenerateSlug}
                disabled={savingSettings || settingsLoading}
                className="text-xs text-slate-400 hover:text-sky-300 flex items-center gap-1 transition-colors"
                title="Generate a new random secret URL"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Regenerate URL
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={overlayUrl || 'Loading...'}
                className="flex-1 rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-xs font-mono text-sky-300 focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  disabled={!overlayUrl}
                  className="rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs px-3.5 py-2 flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy URL'}
                </button>
                {overlayUrl && (
                  <a
                    href={overlayUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs px-3 py-2 flex items-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Open
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/70 border border-slate-800/80 p-3.5 text-xs text-slate-400 space-y-1.5">
              <p className="font-semibold text-slate-200">Recommended OBS Browser Source Settings</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                <div>
                  <span className="text-slate-500">Width:</span>{' '}
                  <span className="text-slate-200 font-mono">{previewWidth}</span>
                </div>
                <div>
                  <span className="text-slate-500">Height:</span>{' '}
                  <span className="text-slate-200 font-mono">{previewHeight}</span>
                </div>
                <div>
                  <span className="text-slate-500">FPS:</span>{' '}
                  <span className="text-slate-200 font-mono">30</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 pt-1">
                Treat this URL as a secret link. The overlay runs independently and updates every{' '}
                {settings.refreshInterval}s even when this dashboard is closed.
              </p>
            </div>
          </section>
        </div>

        {/* Right Column: Overlay Configuration */}
        <section className="lg:col-span-5 rounded-2xl bg-slate-950/80 border border-slate-800/90 p-5 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <Sliders className="w-4 h-4 text-sky-400" />
            <h2 className="font-semibold text-sm text-white">Overlay Configuration</h2>
          </div>

          {settingsLoading ? (
            <LoadingState message="Loading settings..." />
          ) : (
            <form onSubmit={handleSaveSettings} className="space-y-4">
              {settingsError && (
                <div className="rounded-lg bg-rose-950/50 border border-rose-800/70 px-3 py-2 text-xs text-rose-200">
                  {settingsError}
                </div>
              )}

              {saveMessage && (
                <div className="rounded-lg bg-emerald-950/40 border border-emerald-800/70 px-3 py-2 text-xs text-emerald-200">
                  {saveMessage}
                </div>
              )}

              {/* Theme & Layout */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Theme</label>
                  <select
                    value={settings.theme}
                    onChange={(e) => setSettings((prev) => ({ ...prev, theme: e.target.value }))}
                    className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="dark">Dark (Default)</option>
                    <option value="midnight">Midnight Blue</option>
                    <option value="transparent">Glass Transparent</option>
                    <option value="solid">Solid Dark</option>
                    <option value="gradient">Esports Gradient</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">Layout</label>
                  <select
                    value={settings.layout}
                    onChange={(e) => setSettings((prev) => ({ ...prev, layout: e.target.value }))}
                    className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                  >
                    <option value="compact">Grid (2 Columns)</option>
                    <option value="stacked">Stacked (Vertical)</option>
                    <option value="wide">Wide Banner (1 Row)</option>
                  </select>
                </div>
              </div>

              {/* Background Color */}
              {settings.showCard && (
                <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-medium text-slate-300">Background Color</label>
                    <div className="flex items-center gap-1.5">
                      {BG_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          title={preset.label}
                          onClick={() =>
                            setSettings((prev) => ({
                              ...prev,
                              bgColor: preset.primary,
                              bgColorSecondary: preset.secondary,
                            }))
                          }
                          className="w-4 h-4 rounded-full border border-slate-600 hover:scale-110 transition-transform"
                          style={{
                            background:
                              settings.theme === 'gradient'
                                ? `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})`
                                : preset.primary,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div
                    className={`grid gap-2.5 ${
                      settings.theme === 'gradient' ? 'grid-cols-2' : 'grid-cols-1'
                    }`}
                  >
                    <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5">
                      <input
                        type="color"
                        value={settings.bgColor}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, bgColor: e.target.value }))
                        }
                        className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] text-slate-500 leading-none">
                          {settings.theme === 'gradient' ? 'Color 1' : 'Background'}
                        </div>
                        <div className="text-xs font-mono text-slate-200 uppercase">
                          {settings.bgColor}
                        </div>
                      </div>
                    </div>

                    {settings.theme === 'gradient' && (
                      <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5">
                        <input
                          type="color"
                          value={settings.bgColorSecondary}
                          onChange={(e) =>
                            setSettings((prev) => ({
                              ...prev,
                              bgColorSecondary: e.target.value,
                            }))
                          }
                          className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10px] text-slate-500 leading-none">Color 2</div>
                          <div className="text-xs font-mono text-slate-200 uppercase">
                            {settings.bgColorSecondary}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Outline / Border Color */}
                  <div className="pt-1 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] text-slate-400">Outline / Border Color</label>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setSettings((prev) => ({ ...prev, borderColor: 'auto' }))
                          }
                          className={`px-1.5 py-0.5 rounded text-[10px] border transition-colors ${
                            settings.borderColor === 'auto'
                              ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          Auto
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSettings((prev) => ({ ...prev, borderColor: 'none' }))
                          }
                          className={`px-1.5 py-0.5 rounded text-[10px] border transition-colors ${
                            settings.borderColor === 'none'
                              ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          None
                        </button>
                        {TEXT_COLOR_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              setSettings((prev) => ({ ...prev, borderColor: hex }))
                            }
                            className={`w-3.5 h-3.5 rounded-full border hover:scale-110 transition-transform ${
                              settings.borderColor === hex
                                ? 'border-white ring-1 ring-sky-400'
                                : 'border-slate-600'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5">
                      <input
                        type="color"
                        value={
                          /^#[0-9a-fA-F]{6}$/.test(settings.borderColor)
                            ? settings.borderColor
                            : '#a855f7'
                        }
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, borderColor: e.target.value }))
                        }
                        className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] text-slate-500 leading-none">Outline</div>
                        <div className="text-xs font-mono text-slate-200 uppercase">
                          {settings.borderColor === 'auto'
                            ? 'AUTO (BY RANK)'
                            : settings.borderColor === 'none'
                              ? 'NONE'
                              : settings.borderColor}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Custom Text */}
              <div className="pt-2 border-t border-slate-800/80 space-y-2.5">
                <p className="text-xs font-medium text-slate-300">Custom Text</p>

                <input
                  type="text"
                  maxLength={120}
                  placeholder="e.g. ROAD TO MYTHICAL IMMORTAL"
                  value={settings.customText}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, customText: e.target.value }))
                  }
                  className="w-full rounded-lg bg-slate-900 border border-slate-800 px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Font</label>
                    <select
                      value={settings.customTextFont}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, customTextFont: e.target.value }))
                      }
                      className="w-full rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                    >
                      {FONT_OPTIONS.map((font) => (
                        <option key={font} value={font}>
                          {font}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] text-slate-400">Text Color</label>
                      <div className="flex items-center gap-1">
                        {TEXT_COLOR_PRESETS.map((hex) => (
                          <button
                            key={hex}
                            type="button"
                            onClick={() =>
                              setSettings((prev) => ({ ...prev, customTextColor: hex }))
                            }
                            className="w-3.5 h-3.5 rounded-full border border-slate-600 hover:scale-110 transition-transform"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-2 py-1">
                      <input
                        type="color"
                        value={settings.customTextColor}
                        onChange={(e) =>
                          setSettings((prev) => ({ ...prev, customTextColor: e.target.value }))
                        }
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                      />
                      <span className="text-xs font-mono text-slate-200 uppercase">
                        {settings.customTextColor}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] text-slate-400">Font Size</label>
                    <span className="text-xs font-mono text-sky-300">
                      {settings.customTextSize}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={96}
                    step={2}
                    value={settings.customTextSize}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        customTextSize: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Text Position</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {TEXT_POSITION_OPTIONS.map((pos) => {
                      const active = settings.customTextPosition === pos.value;
                      return (
                        <button
                          key={pos.value}
                          type="button"
                          onClick={() =>
                            setSettings((prev) => ({
                              ...prev,
                              customTextPosition: pos.value,
                            }))
                          }
                          className={`rounded-lg border py-1.5 px-2 text-[11px] font-medium transition-colors ${
                            active
                              ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Alignment */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Element Alignment
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {ALIGN_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = settings.contentAlign === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          setSettings((prev) => ({ ...prev, contentAlign: opt.value }))
                        }
                        className={`rounded-lg border py-1.5 px-2 text-[11px] font-medium flex items-center justify-center gap-1 transition-colors ${
                          active
                            ? 'bg-sky-500/20 border-sky-500 text-sky-300'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Size & Spacing Sliders */}
              <div className="pt-2 border-t border-slate-800/80 space-y-3">
                <p className="text-xs font-medium text-slate-300">Size & Spacing</p>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-slate-300">Element Size (Scale)</label>
                    <span className="text-xs font-mono text-sky-300">{settings.contentScale}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={220}
                    step={5}
                    value={settings.contentScale}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, contentScale: Number(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-slate-300">Card Padding</label>
                    <span className="text-xs font-mono text-sky-300">{settings.cardPadding}px</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={64}
                    step={2}
                    value={settings.cardPadding}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, cardPadding: Number(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs text-slate-300">Element Spacing (Gap)</label>
                    <span className="text-xs font-mono text-sky-300">{settings.elementGap}px</span>
                  </div>
                  <input
                    type="range"
                    min={8}
                    max={48}
                    step={2}
                    value={settings.elementGap}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, elementGap: Number(e.target.value) }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>
              </div>

              {/* Auto Refresh */}
              <div className="pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-medium text-slate-300">Auto Refresh Interval</label>
                  <span className="text-xs font-mono text-sky-300">{settings.refreshInterval}s</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={300}
                  step={10}
                  value={settings.refreshInterval}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, refreshInterval: Number(e.target.value) }))
                  }
                  className="w-full accent-sky-400"
                />
                <div className="flex justify-between text-[10px] text-slate-500 mt-0.5">
                  <span>30s</span>
                  <span>60s (Default)</span>
                  <span>300s</span>
                </div>
              </div>

              {/* Visible Elements */}
              <div className="pt-2 border-t border-slate-800/80 space-y-2">
                <p className="text-xs font-medium text-slate-300">Visible Elements</p>
                {toggleItems.map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between py-0.5 cursor-pointer"
                  >
                    <span className="text-xs text-slate-300">{item.label}</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(settings[item.key])}
                      onClick={() => handleToggle(item.key)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                        settings[item.key] ? 'bg-sky-500' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className="inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform"
                        style={{
                          transform: settings[item.key] ? 'translateX(18px)' : 'translateX(3px)',
                        }}
                      />
                    </button>
                  </label>
                ))}
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="w-full rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-xs py-2.5 px-4 flex items-center justify-center gap-2 transition-colors"
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Configuration
                  </>
                )}
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
