import React from 'react';
import { UserProfile } from '../types';
import { Atom, Compass, Cpu, Rocket, Shield, Sparkles } from 'lucide-react';

interface AvatarBadgeProps {
  profile: UserProfile;
  size?: 'sm' | 'md' | 'lg';
}

const COLOR_GRADIENTS: Record<UserProfile['avatarColor'], string> = {
  blue: 'from-blue-600 via-indigo-600 to-violet-600 shadow-blue-600/30',
  violet: 'from-violet-600 via-purple-600 to-fuchsia-600 shadow-violet-600/30',
  cyan: 'from-cyan-500 via-sky-600 to-blue-600 shadow-cyan-500/30',
  emerald: 'from-emerald-500 via-teal-600 to-cyan-600 shadow-emerald-500/30',
  amber: 'from-amber-500 via-orange-500 to-rose-500 shadow-amber-500/30',
};

export const AVATAR_OPTIONS: {
  id: UserProfile['avatarId'];
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'shield', label: 'Aegis Core', icon: Shield },
  { id: 'atom', label: 'Quantum', icon: Atom },
  { id: 'cpu', label: 'Neural Chip', icon: Cpu },
  { id: 'compass', label: 'Navigator', icon: Compass },
  { id: 'rocket', label: 'Starship', icon: Rocket },
  { id: 'sparkles', label: 'Nova Spark', icon: Sparkles },
];

export const AVATAR_COLORS: {
  id: UserProfile['avatarColor'];
  label: string;
  swatch: string;
}[] = [
  { id: 'blue', label: 'Electric Blue', swatch: 'bg-blue-600' },
  { id: 'violet', label: 'Cosmic Violet', swatch: 'bg-violet-600' },
  { id: 'cyan', label: 'Cyber Cyan', swatch: 'bg-cyan-500' },
  { id: 'emerald', label: 'Quantum Emerald', swatch: 'bg-emerald-500' },
  { id: 'amber', label: 'Solar Amber', swatch: 'bg-amber-500' },
];

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({ profile, size = 'md' }) => {
  const sizeClass =
    size === 'lg'
      ? 'w-20 h-20 rounded-3xl'
      : size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : 'w-12 h-12 rounded-2xl';

  const iconSize =
    size === 'lg' ? 'w-10 h-10' : size === 'sm' ? 'w-4 h-4' : 'w-6 h-6';

  if (profile.customAvatarDataUrl) {
    return (
      <img
        src={profile.customAvatarDataUrl}
        alt={profile.displayName}
        className={`${sizeClass} object-cover border border-white/20 shadow-lg shrink-0`}
      />
    );
  }

  const found = AVATAR_OPTIONS.find((a) => a.id === profile.avatarId) || AVATAR_OPTIONS[0];
  const Icon = found.icon;
  const gradient = COLOR_GRADIENTS[profile.avatarColor] || COLOR_GRADIENTS.blue;

  return (
    <div
      className={`${sizeClass} bg-gradient-to-tr ${gradient} flex items-center justify-center text-white shadow-lg shrink-0`}
    >
      <Icon className={iconSize} />
    </div>
  );
};
