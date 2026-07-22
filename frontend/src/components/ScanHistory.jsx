import { useState, useEffect } from 'react';
import { getHistory, clearHistory } from '../utils/historyStore';

export default function ScanHistory({ statsOnly }) {
    const [history, setHistory] = useState([]);
    const [filter, setFilter]   = useState('all');

    useEffect(() => {
        const load = () => setHistory(getHistory());
        load();
        window.addEventListener('historyUpdated', load);
        return () => window.removeEventListener('historyUpdated', load);
    }, []);

    const reals    = history.filter(h => h.label === 'REAL').length;
    const fakes    = history.filter(h => h.label === 'FAKE').length;
    const filtered = filter === 'all' ? history : history.filter(h => h.label === filter);

    const typeLabel = (t) => t === 'image' ? 'Fotoğraf' : t === 'video-frame' ? 'Video karesi' : 'Toplu';

    return (
        <div>
            <div className="stats-row">
                <div className="stat-card"><div className="val">{history.length}</div><div className="lbl">Toplam tarama</div></div>
                <div className="stat-card"><div className="val" style={{ color: '#16a34a' }}>{reals}</div><div className="lbl">Gerçek</div></div>
                <div className="stat-card"><div className="val" style={{ color: '#dc2626' }}>{fakes}</div><div className="lbl">Sahte</div></div>
            </div>

            {!statsOnly && (
                <>
                    <div className="filter-row">
                        <div style={{ display: 'flex', gap: 6 }}>
                            {[['all','Tümü'],['REAL','Gerçek'],['FAKE','Sahte']].map(([v, l]) => (
                                <button key={v} className={`filter-btn ${filter === v ? 'active' : ''}`} onClick={() => setFilter(v)}>{l}</button>
                            ))}
                        </div>
                        <button className="btn btn-red" style={{ fontSize: 12, padding: '5px 12px' }}
                                onClick={() => { if (window.confirm('Geçmiş silinsin mi?')) clearHistory(); }}>
                            Temizle
                        </button>
                    </div>

                    {filtered.length === 0
                        ? <div className="empty-state">Henüz kayıt yok</div>
                        : filtered.map((h, i) => (
                            <div key={i} className="hist-item">
                                <img className="hist-thumb" src={h.thumb} alt="" onError={e => e.target.style.display = 'none'} />
                                <div className="hist-info">
                                    <div className="hist-name">{h.name}</div>
                                    <div className="hist-meta">{typeLabel(h.type)} · {new Date(h.time).toLocaleString('tr-TR')}</div>
                                </div>
                                <span className={`pill ${h.label?.toLowerCase() || 'pending'}`}>
                  {h.label === 'REAL' ? 'Gerçek' : h.label === 'FAKE' ? 'Sahte' : '—'}
                                    {h.confidence ? ` ${h.confidence}%` : ''}
                </span>
                            </div>
                        ))
                    }
                </>
            )}
        </div>
    );
}