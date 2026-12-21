import type { ReactNode } from 'react';
import {
  Ear,
  Flame,
  House,
  LayoutGrid,
  ListMusic,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
  type LucideIcon,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

export type View = 'today' | 'lessons' | 'ear' | 'lab';

export interface ViewMeta {
  title: string;
  tagline: string;
}

interface NavItem {
  id: View;
  label: string;
  icon: LucideIcon;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Today', icon: House },
  { id: 'lessons', label: 'Lessons', icon: ListMusic },
  { id: 'ear', label: 'Ear Gym', icon: Ear },
  { id: 'lab', label: 'Chord Lab', icon: LayoutGrid },
];

interface AppShellProps {
  view: View;
  meta: ViewMeta;
  streak: number;
  xp: number;
  todayXp: number;
  dailyGoal: number;
  goalPercent: number;
  muted: boolean;
  onNavigate: (view: View) => void;
  onToggleMuted: () => void;
  onReset: () => void;
  children: ReactNode;
}

function GoalRing({ percent }: { percent: number }) {
  const radius = 25;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference * (1 - clamped / 100);

  return (
    <svg className="goal-ring" viewBox="0 0 64 64" aria-hidden="true">
      <circle className="goal-ring-track" cx="32" cy="32" r={radius} />
      <circle
        className="goal-ring-fill"
        cx="32"
        cy="32"
        r={radius}
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
      <text className="goal-ring-text" x="32" y="36" textAnchor="middle">
        {clamped}%
      </text>
    </svg>
  );
}

function StatPill({
  icon: Icon,
  value,
  label,
  tone,
  compact = false,
}: {
  icon: LucideIcon;
  value: number;
  label: string;
  tone: 'fire' | 'star';
  compact?: boolean;
}) {
  return (
    <div
      className={`stat-pill stat-pill--${tone} ${compact ? 'is-compact' : ''}`}
      role="status"
      aria-label={`${value} ${label}`}
      title={`${value} ${label}`}
    >
      <Icon className="stat-icon" size={17} aria-hidden="true" />
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

function SoundButton({ muted, onToggleMuted }: { muted: boolean; onToggleMuted: () => void }) {
  return (
    <button
      type="button"
      className="icon-btn sound-btn"
      onClick={onToggleMuted}
      aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
      aria-pressed={muted}
      title={muted ? 'Unmute sounds' : 'Mute sounds'}
    >
      {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
    </button>
  );
}

export function AppShell({
  view,
  meta,
  streak,
  xp,
  todayXp,
  dailyGoal,
  goalPercent,
  muted,
  onNavigate,
  onToggleMuted,
  onReset,
  children,
}: AppShellProps) {
  const goalHit = goalPercent >= 100;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button type="button" className="brand" onClick={() => onNavigate('today')} aria-label="Chart Room, go to Today">
          <BrandMark size="md" />
          <span className="brand-copy">
            <span className="brand-name">Chart Room</span>
            <span className="brand-tagline">Nashville by numbers</span>
          </span>
        </button>

        <nav className="side-nav" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${active ? 'is-active' : ''}`}
                onClick={() => onNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-foot">
          <div className="goal-card" role="group" aria-label="Daily goal">
            <GoalRing percent={goalPercent} />
            <div className="goal-copy">
              <p className="goal-title">Daily goal</p>
              <p className={`goal-sub ${goalHit ? 'is-hit' : ''}`}>
                {goalHit ? `${todayXp} XP. Goal hit.` : `${todayXp} of ${dailyGoal} XP today`}
              </p>
            </div>
          </div>
          <button type="button" className="reset-btn" onClick={onReset}>
            <RotateCcw size={14} aria-hidden="true" />
            Reset progress
          </button>
        </div>
      </aside>

      <div className="main-wrap">
        <header className="mobile-topbar">
          <button
            type="button"
            className="mobile-brand"
            onClick={() => onNavigate('today')}
            aria-label="Chart Room, go to Today"
          >
            <BrandMark size="sm" />
            <span>Chart Room</span>
          </button>
          <div className="mobile-topbar-actions">
            <StatPill icon={Flame} value={streak} label="day streak" tone="fire" compact />
            <StatPill icon={Star} value={xp} label="XP" tone="star" compact />
            <SoundButton muted={muted} onToggleMuted={onToggleMuted} />
          </div>
        </header>

        <div className="topbar">
          <div className="topbar-copy">
            <h1>{meta.title}</h1>
            <p>{meta.tagline}</p>
          </div>
          <div className="topbar-stats">
            <StatPill icon={Flame} value={streak} label="day streak" tone="fire" />
            <StatPill icon={Star} value={xp} label="XP" tone="star" />
            <SoundButton muted={muted} onToggleMuted={onToggleMuted} />
          </div>
        </div>

        <main className="main-content">{children}</main>
      </div>

      <nav className="mobile-tabs" aria-label="Primary navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-tab ${active ? 'is-active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={21} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
