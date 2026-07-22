import { useState } from 'react';
import { scanImage } from '../api/visionService';
import { saveToHistory } from '../utils/historyStore';

export default function BatchScanner() {
    const [files, setFiles]     = useState([]);
    const [results, setResults] = useState({});
    const [running, setRunning] = useState(false);

    const handleFiles = (e) => {
        setFiles(Array.from(e.target.files));
        setResults({});
    };

    const runAll = async () => {
        setRunning(true);
        for (const file of files) {
            try {
                const { data } = await scanImage(file);
                const thumb = URL.createObjectURL(file);
                setResults(prev => ({ ...prev, [file.name]: { ...data, thumb } }));
                saveToHistory({ type: 'batch', name: file.name, ...data, thumb, time: Date.now() });
            } catch {
                setResults(prev => ({ ...prev, [file.name]: { error: true } }));
            }
        }
        setRunning(false);
    };

    const done  = Object.keys(results).length;
    const reals = Object.values(results).filter(r => r.label === 'REAL').length;
    const fakes = Object.values(results).filter(r => r.label === 'FAKE').length;

    return (
        <div>
            <div className="drop-zone" style={{ position: 'relative' }}>
                <input type="file" accept="image/*" multiple onChange={handleFiles}
                       style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                />
                <div className="drop-icon-wrap">
                    <svg viewBox="0 0 24 24"><path d="M20 6h-8l-2-2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2z"/></svg>
                </div>
                <div className="drop-title">Birden fazla fotoğraf seç</div>
                <div className="drop-sub">Ctrl+A ile tümünü seçebilirsin</div>
            </div>

            {files.length > 0 && (
                <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                        <span style={{ fontSize: 13, color: '#71717a' }}>{files.length} dosya seçildi</span>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-purple" onClick={runAll} disabled={running}>
                                {running ? <><div className="spinner" style={{ width: 14, height: 14 }} /> {done}/{files.length}</> : 'Tümünü analiz et'}
                            </button>
                            <button className="btn" onClick={() => { setFiles([]); setResults({}); }}>Temizle</button>
                        </div>
                    </div>

                    {done > 0 && (
                        <div className="stats-row" style={{ marginBottom: 14 }}>
                            <div className="stat-card"><div className="val" style={{ color: '#16a34a' }}>{reals}</div><div className="lbl">Gerçek</div></div>
                            <div className="stat-card"><div className="val" style={{ color: '#dc2626' }}>{fakes}</div><div className="lbl">Sahte</div></div>
                            <div className="stat-card"><div className="val">{done}</div><div className="lbl">Tamamlandı</div></div>
                        </div>
                    )}

                    <div className="batch-grid">
                        {files.map((file, i) => {
                            const r = results[file.name];
                            return (
                                <div className="batch-card" key={i}>
                                    <img src={r?.thumb || URL.createObjectURL(file)} alt={file.name} />
                                    <div className="batch-card-foot">
                                        <span className="batch-fname">{file.name}</span>
                                        {!r && <span className="pill pending">—</span>}
                                        {r?.error && <span className="pill" style={{ background: '#fef2f2', color: '#991b1b' }}>Hata</span>}
                                        {r?.label && <span className={`pill ${r.label.toLowerCase()}`}>{r.label === 'REAL' ? 'Gerçek' : 'Sahte'}</span>}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}