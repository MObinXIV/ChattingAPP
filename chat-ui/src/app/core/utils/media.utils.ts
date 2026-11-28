import { MessageType } from '../models/message.model';

export function buildMediaDataUrl(
  base64: string | null | undefined,
  type: MessageType
): string | null {
  if (!base64) {
    return null;
  }

  if (base64.startsWith('data:')) {
    return base64;
  }

  const mimeType = detectMimeType(base64, type);
  return `data:${mimeType};base64,${base64}`;
}

export function detectMimeType(base64: string, fallbackType: MessageType): string {
  if (base64.startsWith('iVBOR')) return 'image/png';
  if (base64.startsWith('/9j/')) return 'image/jpeg';
  if (base64.startsWith('R0lGOD')) return 'image/gif';
  if (base64.startsWith('UklGR')) return 'image/webp';
  if (base64.startsWith('PHN2Zy')) return 'image/svg+xml';
  if (base64.startsWith('T2dn')) return 'audio/ogg';
  if (base64.startsWith('SUQz') || base64.startsWith('//uQ')) return 'audio/mpeg';
  if (base64.startsWith('GkXfo')) return 'video/webm';
  if (base64.startsWith('AAAA')) return 'video/mp4';

  switch (fallbackType) {
    case 'VIDEO':
      return 'video/mp4';
    case 'AUDIO':
      return 'audio/mpeg';
    case 'IMAGE':
    default:
      return 'image/jpeg';
  }
}

export function getInitials(name: string | null | undefined): string {
  if (!name?.trim()) {
    return '?';
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_COLORS = [
  '#00a884',
  '#027eb5',
  '#7c4dff',
  '#d9534f',
  '#e67e22',
  '#16a085',
  '#8e44ad',
  '#2c82c9',
];

export function getAvatarColor(seed: string | null | undefined): string {
  if (!seed) {
    return AVATAR_COLORS[0];
  }
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function formatMessageTime(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatChatListTime(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate();

  if (isYesterday) {
    return 'Yesterday';
  }

  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatLastSeen(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return 'offline';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'offline';
  }
  const label = formatChatListTime(isoDate);
  if (label === 'Yesterday') {
    return `last seen yesterday at ${formatMessageTime(isoDate)}`;
  }
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isToday) {
    return `last seen today at ${formatMessageTime(isoDate)}`;
  }
  return `last seen ${label}`;
}

export function isSameDay(
  firstIso: string | null | undefined,
  secondIso: string | null | undefined
): boolean {
  if (!firstIso || !secondIso) {
    return false;
  }
  const a = new Date(firstIso);
  const b = new Date(secondIso);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) {
    return false;
  }
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatDateDivider(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const now = new Date();
  if (isSameDay(isoDate, now.toISOString())) {
    return 'Today';
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameDay(isoDate, yesterday.toISOString())) {
    return 'Yesterday';
  }
  return date.toLocaleDateString([], {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}
