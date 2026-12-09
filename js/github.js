// ============================================================
//  Collegamento a GitHub dallo studio: con una chiave (token
//  "fine-grained" con permesso Contents read/write SOLO su questo
//  repo) lo studio salva e cancella file nel repo da solo.
//  La chiave resta in questo browser (localStorage).
// ============================================================
import { repoGitHub } from './ui.js';

const CHIAVE = 'caciara-gh-token';
export const REPO = () => { const r = repoGitHub(); return r?.repo ? r : { owner: 'matrico69', repo: 'giochi' }; };
export const token = () => { try { return localStorage.getItem(CHIAVE) || ''; } catch (e) { return ''; } };
export const salvaToken = t => { try { t ? localStorage.setItem(CHIAVE, t.trim()) : localStorage.removeItem(CHIAVE); } catch (e) {} };
export const URL_NUOVO_TOKEN = 'https://github.com/settings/personal-access-tokens/new';

async function api(percorso, opz = {}) {
  const { owner, repo } = REPO();
  const r = await fetch(`https://api.github.com/repos/${owner}/${repo}${percorso}`, {
    ...opz,
    cache: 'no-store',
    headers: { Accept: 'application/vnd.github+json', ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...(opz.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  if (r.status === 404) return null;
  if (!r.ok) { const e = new Error(`GitHub ${r.status}`); e.status = r.status; try { e.dettagli = (await r.json()).message; } catch (x) {} throw e; }
  return r.status === 204 ? {} : r.json();
}
// la chiave funziona e può scrivere?
export async function verifica() {
  if (!token()) return { ok: false, perche: 'nessuna chiave' };
  try {
    const r = await api('');
    if (!r) return { ok: false, perche: 'repo non trovato (la chiave non vede questo progetto)' };
    if (!r.permissions?.push) return { ok: false, perche: 'la chiave può solo leggere: serve "Contents: Read and write"' };
    return { ok: true, repo: r.full_name };
  } catch (e) { return { ok: false, perche: e.status === 401 ? 'chiave non valida o scaduta' : (e.dettagli || e.message) }; }
}
export const elenco = async dir => (await api(`/contents/${dir}`)) || [];
export async function leggiJSON(percorso) {
  const f = await api(`/contents/${percorso}`);
  if (!f) return null;
  return JSON.parse(decodeURIComponent(escape(atob(f.content.replace(/\n/g, '')))));
}
export async function leggiTesto(percorso) {
  const f = await api(`/contents/${percorso}`);
  if (!f) return null;
  return decodeURIComponent(escape(atob(f.content.replace(/\n/g, ''))));
}
export const urlFile = percorso => { const { owner, repo } = REPO(); return `https://github.com/${owner}/${repo}/blob/main/${percorso}`; };
const base64 = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = ko; r.readAsDataURL(blob); });
// se due persone salvano nello stesso istante GitHub risponde 409 (o 422): si rilegge e si riprova
async function conRiprova(fn) {
  for (let i = 0; ; i++) {
    try { return await fn(); }
    catch (e) { if (![409, 422].includes(e.status) || i >= 3) throw e; await new Promise(ok => setTimeout(ok, 700 + Math.random() * 1200 * (i + 1))); }
  }
}
export async function scrivi(percorso, contenuto, messaggio) {
  const blob = contenuto instanceof Blob ? contenuto : new Blob([typeof contenuto === 'string' ? contenuto : JSON.stringify(contenuto, null, 1)]);
  const dati = await base64(blob);
  return conRiprova(async () => {
    const prima = await api(`/contents/${percorso}`);
    return api(`/contents/${percorso}`, { method: 'PUT', body: JSON.stringify({ message: messaggio, content: dati, ...(prima?.sha ? { sha: prima.sha } : {}) }) });
  });
}
export async function cancella(percorso, messaggio) {
  return conRiprova(async () => {
    const f = await api(`/contents/${percorso}`);
    if (!f?.sha) return false;
    await api(`/contents/${percorso}`, { method: 'DELETE', body: JSON.stringify({ message: messaggio, sha: f.sha }) });
    return true;
  });
}
