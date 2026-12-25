// Kayıtları bu tarayıcıda saklar. Sunucu yoktur, hiçbir kayıt dışarı gitmez.
{
  const ON = 'santiye/', dinle = {}; let ls = null; try { ls = localStorage; ls.setItem(ON + '-', '1'); ls.removeItem(ON + '-'); } catch { ls = null; }
  const anlik = g => { const docs = []; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (k.startsWith(ON + g + '/')) { try { const o = JSON.parse(ls.getItem(k)); docs.push({ id: k.slice((ON + g + '/').length), data: () => o }); } catch {} } } return { docs, metadata: { fromCache: false } }; };
  const db = { collection: g => ({ onSnapshot(f) { (dinle[g] ||= []).push(f); queueMicrotask(() => f(anlik(g))); } }), doc: y => ({ set: async o => ls.setItem(ON + y, JSON.stringify(o)), delete: async () => ls.removeItem(ON + y) }) };
  let z; addEventListener('storage', e => { if (e.key && !e.key.startsWith(ON)) return; clearTimeout(z); z = setTimeout(() => { for (const g in dinle) dinle[g].forEach(f => f(anlik(g))); }, 100); });
  const downloads = { async save({ filename, data }) { const u = URL.createObjectURL(data), a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); } };
  window.claude = { use: async ad => ad === 'downloads' ? downloads : ad === 'db' && ls ? db : null };
}
