const KEY = 'fg_scan_history';

export const getHistory = () => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
    catch { return []; }
};

export const clearHistory = () => {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event('historyUpdated'));
};

const blobToBase64 = (url) => {
    if (!url || !url.startsWith('blob:')) return Promise.resolve(url);
    return fetch(url)
        .then(r => r.blob())
        .then(blob => new Promise(res => {
            const reader = new FileReader();
            reader.onload  = () => res(reader.result);
            reader.onerror = () => res(null);
            reader.readAsDataURL(blob);
        }))
        .catch(() => null);
};

export const saveToHistory = async (entry) => {
    const thumb = await blobToBase64(entry.thumb);
    const list  = [{ ...entry, thumb }, ...getHistory()].slice(0, 100);
    try { localStorage.setItem(KEY, JSON.stringify(list)); }
    catch {
        // localStorage dolmuşsa thumb'sız kaydet
        const slim = [{ ...entry, thumb: null }, ...getHistory()].slice(0, 100);
        localStorage.setItem(KEY, JSON.stringify(slim));
    }
    window.dispatchEvent(new Event('historyUpdated'));
};