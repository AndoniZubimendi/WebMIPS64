import { unzlibSync, zlibSync } from 'fflate';
import { DEFAULT_PROGRAM } from './defaultProgram';
import { type Language, translate } from './i18n';

export const FILE_STORAGE_KEY = 'webmips.file.v1';

export interface FileSession {
  name: string | null;
  source: string;
}

export interface InitialProgram {
  source: string;
  name: string | null;
  shared: boolean;
}

export interface PickedProgram {
  name: string;
  text: string;
}

export type OpenPickerResult =
  | { kind: 'file'; name: string; text: string }
  | { kind: 'cancelled' }
  | { kind: 'unsupported' }
  | { kind: 'error'; message: string };

export type SaveResult = 'saved' | 'downloaded' | 'cancelled';

interface FileSystemAccessWindow extends Window {
  showOpenFilePicker?: (options?: unknown) => Promise<
    Array<{
      getFile: () => Promise<File>;
    }>
  >;
  showSaveFilePicker?: (options?: unknown) => Promise<{
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
}

function fileTypes(language: Language) {
  return [
    {
      description: translate(language, 'file.typeDescription'),
      accept: { 'text/plain': ['.s', '.asm'] },
    },
  ];
}

function fileSystemWindow(): FileSystemAccessWindow {
  return window as FileSystemAccessWindow;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(value: string): Uint8Array {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function encodeProgramToHash(source: string): string {
  const compressed = zlibSync(new TextEncoder().encode(source), { level: 9 });
  return `#p=${bytesToBase64Url(compressed)}`;
}

export function decodeProgramFromHash(hash: string): string | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  const encoded = new URLSearchParams(raw).get('p');
  if (!encoded) return null;
  try {
    return new TextDecoder().decode(unzlibSync(base64UrlToBytes(encoded)));
  } catch {
    return null;
  }
}

export function buildShareUrl(source: string, href: string): string {
  const url = new URL(href);
  url.hash = encodeProgramToHash(source).slice(1);
  return url.toString();
}

export function suggestedFileName(
  name: string | null | undefined,
  fallback = 'programa.s',
): string {
  const trimmed = name?.trim();
  if (!trimmed) return fallback;
  return /\.(s|asm)$/i.test(trimmed) ? trimmed : `${trimmed}.s`;
}

export function readFileSession(): FileSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(FILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<FileSession>;
    if (typeof parsed.source !== 'string') return null;
    return {
      name: typeof parsed.name === 'string' ? parsed.name : null,
      source: parsed.source,
    };
  } catch {
    return null;
  }
}

export function writeFileSession(session: FileSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FILE_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignorar fallos de persistencia.
  }
}

export function readInitialProgram(): InitialProgram {
  if (typeof window !== 'undefined') {
    const shared = decodeProgramFromHash(window.location.hash);
    if (shared !== null) {
      return { source: shared, name: null, shared: true };
    }
    const session = readFileSession();
    if (session) {
      return { source: session.source, name: session.name, shared: false };
    }
  }
  return { source: DEFAULT_PROGRAM, name: null, shared: false };
}

export function supportsFileSystemAccess(): boolean {
  if (typeof window === 'undefined') return false;
  const target = fileSystemWindow();
  return (
    typeof target.showOpenFilePicker === 'function' &&
    typeof target.showSaveFilePicker === 'function'
  );
}

export async function openProgramWithPicker(language: Language = 'es'): Promise<OpenPickerResult> {
  if (typeof window === 'undefined' || !supportsFileSystemAccess()) {
    return { kind: 'unsupported' };
  }
  try {
    const [handle] =
      (await fileSystemWindow().showOpenFilePicker?.({ types: fileTypes(language) })) ?? [];
    if (!handle) return { kind: 'cancelled' };
    const file = await handle.getFile();
    return { kind: 'file', name: file.name, text: await file.text() };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { kind: 'cancelled' };
    }
    return { kind: 'error', message: error instanceof Error ? error.message : String(error) };
  }
}

export function downloadProgram(source: string, fileName: string): void {
  const blob = new Blob([source], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

export async function saveProgramFile(
  source: string,
  fileName: string,
  language: Language = 'es',
): Promise<SaveResult> {
  if (typeof window !== 'undefined' && supportsFileSystemAccess()) {
    try {
      const handle = await fileSystemWindow().showSaveFilePicker?.({
        suggestedName: fileName,
        types: fileTypes(language),
      });
      if (!handle) return 'cancelled';
      const writable = await handle.createWritable();
      await writable.write(source);
      await writable.close();
      return 'saved';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
      // Si el picker falla, usar descarga como fallback.
    }
  }
  downloadProgram(source, fileName);
  return 'downloaded';
}

export type ShareResult = { kind: 'shared' | 'copied' | 'generated'; url: string };

export async function shareProgram(source: string): Promise<ShareResult> {
  const url = buildShareUrl(source, window.location.href);
  window.history.replaceState(null, '', url);
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ title: 'WebMIPS64', url });
      return { kind: 'shared', url };
    }
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return { kind: 'copied', url };
    }
  } catch {
    // Si share/clipboard fallan, el hash ya está en la URL.
  }
  return { kind: 'generated', url };
}
