import { useEffect, useState } from 'react';
import { pingServer } from '../api/visionService';

const NAV = [
    { id: 'image',   label: 'Fotoğraf tara' },
    { id: 'video',   label: 'Video analizi' },
    { id: 'batch',   label: 'Toplu tarama', badge: 'Yeni' },
    { id: 'history', label: 'Geçmiş' },
    { id: 'stats',   label: 'İstatistikler' },
];

export default function Sidebar({ active, onNav }) {
    const [online, setOnline] = useState(null);

    useEffect(() => {
        const check = async () => {
            try { await pingServer(); setOnline(true); }
            catch { setOnline(false); }
        };
        check();
        const t = setInterval(check, 10000);
        return () => clearInterval(t);
    }, []);

    return (
        <div className="sidebar">
            <div className="brand">
                <div className="brand-icon">
                    <svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>
                </div>
                <h2>FaceGuard</h2>
                <p>Deepfake analiz sistemi</p>
            </div>

            <div className="nav-section">
                <div className="nav-label">Analiz</div>
                {NAV.map(n => (
                    <div key={n.id} className={`nav-item ${active === n.id ? 'active' : ''}`} onClick={() => onNav(n.id)}>
                        <span className="nav-dot" />
                        {n.label}
                        {n.badge && <span className="nav-badge">{n.badge}</span>}
                    </div>
                ))}
            </div>

            <div className="sidebar-footer">
                <div className="server-pill">
                    <span className={`server-dot ${online === false ? 'off' : ''}`} />
                    <span className="server-text">
            {online === null ? 'Kontrol ediliyor...' : online ? 'Model aktif · ~%89' : 'Backend kapalı'}
          </span>
                </div>
            </div>
        </div>
    );
}