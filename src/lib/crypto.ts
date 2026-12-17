import type { TeamSession } from '../types';

const DOMAIN_PEPPER = 'HITECH_TREASURE_HUNT_2027_V1';
const API_HEADERS: Record<string, string> = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'HitechTreasureHunt2027',
};

export function normalizeTeamName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function normalizeAnswer(answer: string): string {
  return answer.trim().replace(/\s+/g, ' ').toLowerCase();
}

async function sha256HexBrowser(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function deriveTeamCredHash(teamName: string, accessCode: string): Promise<string> {
  try {
    const res = await fetch('/api/crypto/team-hash', {
      method: 'POST',
      headers: API_HEADERS,
      credentials: 'include',
      body: JSON.stringify({ teamName, accessCode }),
    });
    if (res.status === 429) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || 'Too many login attempts. Please wait a minute and try again.');
    }
    if (res.ok) {
      const data = (await res.json()) as { hash: string };
      if (data.hash && /^[a-f0-9]{64}$/.test(data.hash)) {
        return data.hash;
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Too many')) {
      throw err;
    }
  }
  const input = `${DOMAIN_PEPPER}:TEAM:${normalizeTeamName(teamName)}:${accessCode.trim()}`;
  return sha256HexBrowser(input);
}

export async function deriveStagePasswordHash(stageId: string, password: string): Promise<string> {
  try {
    const res = await fetch('/api/crypto/stage-hash', {
      method: 'POST',
      headers: API_HEADERS,
      credentials: 'include',
      body: JSON.stringify({ stageId, password }),
    });
    if (res.status === 429) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(data.error || 'Too many verification attempts. Please wait a moment and try again.');
    }
    if (res.ok) {
      const data = (await res.json()) as { hash: string };
      if (data.hash && /^[a-f0-9]{64}$/.test(data.hash)) {
        return data.hash;
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Too many')) {
      throw err;
    }
  }
  const input = `${DOMAIN_PEPPER}:STAGE:${stageId.trim()}:${normalizeAnswer(password)}`;
  return sha256HexBrowser(input);
}

export async function createTeamSessionOnServer(session: TeamSession): Promise<void> {
  try {
    await fetch('/api/team-session/create', {
      method: 'POST',
      headers: API_HEADERS,
      credentials: 'include',
      body: JSON.stringify(session),
    });
  } catch {
    // Session cookie unavailable in offline/static mode
  }
}

export async function restoreTeamSessionFromServer(): Promise<TeamSession | null> {
  try {
    const res = await fetch('/api/team-session/current', {
      method: 'GET',
      credentials: 'include',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { session: TeamSession | null };
    return data.session || null;
  } catch {
    return null;
  }
}

export async function clearTeamSessionOnServer(): Promise<void> {
  try {
    await fetch('/api/team-session/logout', {
      method: 'POST',
      headers: API_HEADERS,
      credentials: 'include',
    });
  } catch {
    // Best-effort clear
  }
}

export function generateRandomId(prefix: string, length = 24): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(length);
  window.crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return prefix ? `${prefix}_${out}` : out;
}

export function generateUniqueAccessCode(): string {
  // Unambiguous uppercase characters + digits formatted cleanly: HTH-XXXX-XXXX
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(8);
  window.crypto.getRandomValues(bytes);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += alphabet[bytes[i] % alphabet.length];
    part2 += alphabet[bytes[i + 4] % alphabet.length];
  }
  return `HTH-${part1}-${part2}`;
}

export function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface PreparedImagePayload {
  mimeType: string;
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
}

/**
 * Prepares an admin-uploaded image for persistent Firestore storage in /mediaAssets.
 * Preserves exact original puzzle graphics and aspect ratio without altering content,
 * compressing only when necessary to fit comfortably below the 900KB document ceiling.
 */
export async function prepareImageUpload(file: File): Promise<PreparedImagePayload> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload a valid image file (PNG, JPG, or WebP).');
  }
  const safeName = file.name.slice(0, 140) || 'puzzle-image.png';

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode image file.'));
    image.src = rawDataUrl;
  });

  // If the original file already fits under 850KB as a data URL, keep it 100% untouched byte-for-byte!
  if (rawDataUrl.length <= 850_000) {
    return {
      mimeType: file.type,
      dataUrl: rawDataUrl,
      fileName: safeName,
      width: Math.max(1, img.naturalWidth),
      height: Math.max(1, img.naturalHeight),
    };
  }

  // Otherwise scale gently while maintaining ultra-crisp legibility for grids/sudoku
  const maxDim = 1800;
  let targetW = img.naturalWidth;
  let targetH = img.naturalHeight;
  if (targetW > maxDim || targetH > maxDim) {
    const ratio = Math.min(maxDim / targetW, maxDim / targetH);
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, targetW);
  canvas.height = Math.max(1, targetH);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas image processing is unavailable in this browser.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  for (const quality of [0.92, 0.85, 0.78, 0.7]) {
    const encoded = canvas.toDataURL('image/webp', quality);
    if (encoded.length <= 880_000) {
      return {
        mimeType: 'image/webp',
        dataUrl: encoded,
        fileName: safeName,
        width: canvas.width,
        height: canvas.height,
      };
    }
  }

  const fallbackJpeg = canvas.toDataURL('image/jpeg', 0.75);
  if (fallbackJpeg.length > 900_000) {
    throw new Error('Image is too large even after optimization. Please upload an image under 2 MB.');
  }
  return {
    mimeType: 'image/jpeg',
    dataUrl: fallbackJpeg,
    fileName: safeName,
    width: canvas.width,
    height: canvas.height,
  };
}
