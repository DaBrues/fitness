// Spotify-Anbindung (Anmeldung mit PKCE, ohne Geheimschlüssel). Alles bleibt auf diesem Gerät.
(function () {
const KEY = 'fitness-spotify';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const write = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = () => b64(crypto.getRandomValues(new Uint8Array(48)));
const redirectUri = () => location.origin + location.pathname.replace(/index\.html$/, '');

function playlistId(text) {
  const m = String(text || '').match(/playlist[/:]([A-Za-z0-9]+)/);
  return m ? m[1] : '';
}
async function login(clientId) {
  const verifier = rand(), state = rand().slice(0, 16);
  write({ clientId, verifier, state });
  const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  location.assign('https://accounts.spotify.com/authorize?' + new URLSearchParams({
    response_type: 'code', client_id: clientId, redirect_uri: redirectUri(), state,
    code_challenge_method: 'S256', code_challenge: challenge,
    scope: 'playlist-read-private playlist-read-collaborative user-read-playback-state user-modify-playback-state'
  }));
}
async function tokenRequest(params) {
  const res = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params) });
  const data = await res.json();
  if (!res.ok) {
    // Spotify lässt die Anmeldung nach 6 Monaten ablaufen
    if (data.error === 'invalid_grant' && params.grant_type === 'refresh_token') { write({}); throw new Error('Die Spotify-Anmeldung ist abgelaufen. Unter „Einstellungen“ neu verbinden.'); }
    throw new Error(data.error_description || data.error || 'Anmeldung fehlgeschlagen');
  }
  const s = read();
  s.access = data.access_token; s.refresh = data.refresh_token || s.refresh; s.expires = Date.now() + (data.expires_in - 60) * 1000;
  delete s.verifier; delete s.state;
  write(s);
}
// Nach der Rückkehr von Spotify aufrufen
async function handleRedirect() {
  const q = new URLSearchParams(location.search), s = read();
  if (!q.has('code') && !q.has('error')) return null;
  history.replaceState(null, '', location.pathname);
  if (q.get('error')) return 'Anmeldung bei Spotify abgebrochen.';
  if (q.get('state') !== s.state) return 'Anmeldung bitte noch einmal starten.';
  try { await tokenRequest({ grant_type: 'authorization_code', code: q.get('code'), redirect_uri: redirectUri(), client_id: s.clientId, code_verifier: s.verifier }); return 'Spotify ist verbunden.'; }
  catch (e) { return 'Spotify: ' + e.message; }
}
const connected = () => !!read().refresh;
const logout = () => write({});
async function api(path, options) {
  let s = read();
  if (Date.now() > s.expires) { await tokenRequest({ grant_type: 'refresh_token', refresh_token: s.refresh, client_id: s.clientId }); s = read(); }
  const res = await fetch('https://api.spotify.com/v1' + path, Object.assign({ headers: { Authorization: 'Bearer ' + s.access, 'Content-Type': 'application/json' } }, options));
  if (!res.ok) { const err = new Error(res.status === 403 ? 'Zugriff verweigert. Premium, Eintrag im Spotify-Dashboard und Sichtbarkeit der Playlist prüfen.' : 'Spotify antwortet mit Fehler ' + res.status + '.'); err.status = res.status; throw err; }
  const text = await res.text();
  try { return text ? JSON.parse(text) : null; } catch (e) { return null; }
}
async function tracks(id) {
  const out = [];
  for (let offset = 0; offset < 500; offset += 50) {
    const page = await api(`/playlists/${id}/items?limit=50&offset=${offset}`);
    (page.items || []).forEach(entry => { const t = entry.item || entry.track; if (t && t.uri) out.push({ uri: t.uri, id: t.id, name: t.name, artist: (t.artists || []).map(a => a.name).join(', ') }); });
    if (!page.next) break;
  }
  return out;
}
async function play(uri) {
  const body = JSON.stringify({ uris: [uri] });
  try { await api('/me/player/play', { method: 'PUT', body }); }
  catch (e) {
    if (e.status !== 404) throw e;
    const d = await api('/me/player/devices');
    const dev = (d.devices || []).find(x => x.type === 'Smartphone') || (d.devices || [])[0];
    if (!dev) throw new Error('Kein Spotify-Gerät gefunden. Spotify-App kurz öffnen, dann noch einmal tippen.');
    await api('/me/player/play?device_id=' + encodeURIComponent(dev.id), { method: 'PUT', body });
  }
}
const pause = () => api('/me/player/pause', { method: 'PUT' }).catch(() => {});
const resume = () => api('/me/player/play', { method: 'PUT' }).catch(() => {});
// Ganze Playlist im Zufallsmodus, Start bei einem zufälligen Titel
async function playShuffled(id) {
  const list = ((await api('/me/player/devices')) || {}).devices || [];
  const dev = list.find(x => x.is_active) || list.find(x => x.type === 'Smartphone') || list[0];
  if (!dev) throw new Error('Kein Spotify-Gerät gefunden. Spotify-App kurz öffnen, dann noch einmal tippen.');
  const q = 'device_id=' + encodeURIComponent(dev.id), body = { context_uri: 'spotify:playlist:' + id };
  await api('/me/player/shuffle?state=true&' + q, { method: 'PUT' }).catch(() => {});
  try { const p = await api(`/playlists/${id}/items?limit=1`); if (p && p.total > 1) body.offset = { position: Math.floor(Math.random() * p.total) }; } catch (e) {}
  const start = () => api('/me/player/play?' + q, { method: 'PUT', body: JSON.stringify(body) });
  try { await start(); } catch (e) { if (!body.offset) throw e; delete body.offset; await start(); }
}
const next = () => api('/me/player/next', { method: 'POST' });
const previous = () => api('/me/player/previous', { method: 'POST' });
const setPaused = p => api(p ? '/me/player/pause' : '/me/player/play', { method: 'PUT' });
const state = () => api('/me/player');
window.SPOTIFY = { login, logout, connected, handleRedirect, tracks, play, playShuffled, pause, resume, next, previous, setPaused, state, playlistId, redirectUri };
})();
