import { useState } from 'react';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import ImageScanner from './components/ImageScanner';
import VideoScanner from './components/VideoScanner';
import BatchScanner from './components/BatchScanner';
import ScanHistory from './components/ScanHistory';
import './App.css';

export default function App() {
    const [page, setPage] = useState('image');

    const pages = {
        image:   { title: 'Fotoğraf tara',   sub: 'Görüntüyü yükle, model saniyeler içinde analiz eder' },
        video:   { title: 'Video analizi',   sub: 'Videonu yükle, kare kare veya otomatik tara' },
        batch:   { title: 'Toplu tarama',    sub: 'Birden fazla fotoğrafı aynı anda analiz et' },
        history: { title: 'Geçmiş',          sub: 'Tüm tarama sonuçlarını görüntüle' },
        stats:   { title: 'İstatistikler',   sub: 'Analiz özeti ve dağılımlar' },
    };

    return (
        <div className="shell">
            <Sidebar active={page} onNav={setPage} />
            <div className="main-area">
                <Topbar title={pages[page]?.title} sub={pages[page]?.sub} />
                <div className="content">
                    {page === 'image'   && <ImageScanner />}
                    {page === 'video'   && <VideoScanner />}
                    {page === 'batch'   && <BatchScanner />}
                    {page === 'history' && <ScanHistory />}
                    {page === 'stats'   && <ScanHistory statsOnly />}
                </div>
            </div>
        </div>
    );
}