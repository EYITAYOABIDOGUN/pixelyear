import { NavLink } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { Icon } from '../ui/Icon';

export const navItems = [
  { to: '/', label: 'Home', icon: 'home', end: true },
  { to: '/logs', label: 'Logs', icon: 'list', end: false },
  { to: '/stats', label: 'Stats', icon: 'chart', end: false },
  { to: '/settings', label: 'Settings', icon: 'sliders', end: false },
] as const;

export type NavItemConfig = (typeof navItems)[number];

export function NavItem({ to, label, icon, end }: NavItemConfig) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold transition',
          isActive ? 'text-accent' : 'text-muted hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span className={cn('flex h-7 w-12 items-center justify-center rounded-full transition', isActive && 'bg-accent/10')}>
            <Icon name={icon} size={19} strokeWidth={isActive ? 2.2 : 1.8} />
          </span>
          <span>{label}</span>
        </>
      )}
    </NavLink>
  );
}
