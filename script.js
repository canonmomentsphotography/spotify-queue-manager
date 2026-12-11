let searchAbort;
const API = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  let data = null;
  try { data = await response.json(); } catch {}
  if (!response.ok) {
    const error = new Error(data?.error || 'Operation failed.');
    error.status = response.status;
    error.retryAfter = data?.retryAfter;
    throw error;
  }
  return data;
}

function canAddTrack() { return true; }
function saveTrackAddition() {}
window.canAddTrack = canAddTrack;
window.saveTrackAddition = saveTrackAddition;

async function addToQueue(trackUri) {
  if (!/^spotify:track:[A-Za-z0-9]{22}$/.test(trackUri || '')) return false;
  try {
    await request('/add', { method: 'POST', body: JSON.stringify({ uri: trackUri }) });
    window.UIBridge?.showToast?.('Added! Your track will be played shortly!');
    return true;
  } catch (error) {
    const message = error.status === 429 && error.retryAfter
      ? `Rate limit reached. Try again in ${Math.ceil(error.retryAfter / 60)} minutes.`
      : error.message;
    window.UIBridge?.showToast?.(message);
    return false;
  }
}
window.addToQueue = addToQueue;

async function doSearch(query, limit = 10, offset = 0) {
  const q = (query || '').trim();
  if (q.length < 2) {
    window.UIBridge?.showToast?.('Please enter at least 2 characters.');
    return;
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 50);
  const safeOffset = Math.max(Number(offset) || 0, 0);

  try {
    searchAbort?.abort();
    searchAbort = new AbortController();
    window.UIBridge?.showLoading?.();

    const params = new URLSearchParams({
      q,
      limit: String(safeLimit),
      ...(safeOffset > 0 ? { offset: String(safeOffset) } : {}),
    });

    const response = await fetch(`${API}/search?${params.toString()}`, {
      signal: searchAbort.signal,
      headers: { Accept: 'application/json' },
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data?.error || 'Search unavailable.');

    const items = (data.items || []).map(track => ({
      image: track.albumCover || '',
      title: track.track || 'Unknown track',
      subtitle: track.artists || 'Unknown artist',
      uri: track.uri || '',
      // Support both normalized `preview` and raw Spotify `preview_url` so local Audio plays without opening the Spotify embed iframe
      preview: track.preview || track.preview_url || null,
    }));

    window.UIBridge?.renderItems?.(items, q);
  } catch (error) {
    if (error.name !== 'AbortError') {
      console.error('search:', error);
      window.UIBridge?.showError?.(error.message);
    }
  }
}

document.addEventListener('ui:search', e => {
  doSearch(e?.detail?.query || '', e?.detail?.limit || 10, e?.detail?.offset || 0);
});
