import { useEffect, useState } from 'react';
import { getHistory } from '../utils/historyStore';

export default function ScanTable() {
    const [rows, setRows] = useState([]);

    useEffect(() => {
        const refresh = () => setRows(getHistory().slice(0, 10));
        refresh();
        window.addEventListener('historyUpdated', refresh);
        return () => window.removeEventListener('historyUpdated', refresh);
    }, []);

    if (!rows.length) return null;

    const fmt = (ts) => new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

    return (
        <div className="scan-table">
            <div className="tbl-head">
                <span>Dosya adı</span>
                <span>Sonuç</span>
                <span>Güven</span>
                <span>Saat</span>
            </div>
            {rows.map((r, i) => (
                <div className="tbl-row" key={i}>
                    <div className="tbl-name">
                        <img className="tbl-thumb" src={r.thumb} alt="" onError={e => e.target.style.display = 'none'} />
                        <span className="tbl-fname">{r.name}</span>
                    </div>
                    <span className={`pill ${r.label?.toLowerCase() || 'pending'}`}>
            {r.label === 'REAL' ? 'Gerçek' : r.label === 'FAKE' ? 'Sahte' : '—'}
          </span>
                    <span className="conf-txt">{r.confidence ? r.confidence + '%' : '—'}</span>
                    <span className="time-txt">{fmt(r.time)}</span>
                </div>
            ))}
        </div>
    );
}