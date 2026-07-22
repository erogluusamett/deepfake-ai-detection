import { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { scanImage } from '../api/visionService';
import ScanResultCard from './ScanResultCard';
import ScanTable from './ScanTable';
import { saveToHistory } from '../utils/historyStore';

export default function ImageScanner() {
    const [preview,      setPreview]      = useState(null);
    const [filename,     setFilename]     = useState('');
    const [result,       setResult]       = useState(null);
    const [loading,      setLoading]      = useState(false);
    const [showGradcam,  setShowGradcam]  = useState(false);
    const [gradcamUrl,   setGradcamUrl]   = useState(null);
    const [currentFile,  setCurrentFile]  = useState(null);

    const runScan = useCallback(async (file, withGradcam) => {
        setLoading(true);
        setResult(null);
        setGradcamUrl(null);
        try {
            const { data } = await scanImage(file, withGradcam);
            setResult(data);
            if (data.gradcam) setGradcamUrl(data.gradcam);
            saveToHistory({
                type:  'image',
                name:  file.name,
                ...data,
                thumb: URL.createObjectURL(file),
                time:  Date.now(),
            });
        } catch {
            alert('Backend bağlantısı yok — python app.py çalıştır');
        } finally {
            setLoading(false);
        }
    }, []);

    const onDrop = useCallback(async ([file]) => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        setPreview(url);
        setFilename(file.name);
        setCurrentFile(file);
        setGradcamUrl(null);
        await runScan(file, showGradcam);
    }, [showGradcam, runScan]);

    const handleGradcamToggle = async () => {
        const next = !showGradcam;
        setShowGradcam(next);
        // Dosya zaten yüklüyse, Grad-CAM açılınca hemen yeniden tara
        if (currentFile && next && !gradcamUrl) {
            await runScan(currentFile, true);
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept:   { 'image/*': [] },
        multiple: false,
    });

    return (
        <div>
            {/* Drop zone */}
            <div {...getRootProps()} className={`drop-zone ${isDragActive ? 'drag' : ''}`}>
                <input {...getInputProps()} />
                <div className="drop-icon-wrap">
                    <svg viewBox="0 0 24 24">
                        <path d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"/>
                    </svg>
                </div>
                <div className="drop-title">Fotoğrafı buraya sürükle</div>
                <div className="drop-sub">ya da <span>bilgisayardan seç</span> · JPG, PNG, WEBP</div>
            </div>

            {/* Grad-CAM toggle — sadece görüntü yüklendikten sonra göster */}
            {preview && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                    <button
                        className={`btn ${showGradcam ? 'btn-purple' : ''}`}
                        onClick={handleGradcamToggle}
                        disabled={loading}
                    >
                        {loading && showGradcam
                            ? <><div className="spinner" style={{ width: 14, height: 14 }} /> Hesaplanıyor…</>
                            : `Grad-CAM ${showGradcam ? 'Açık' : 'Kapalı'}`
                        }
                    </button>
                    <span style={{ fontSize: 12, color: '#71717a' }}>
                        Modelin hangi bölgelere odaklandığını gösterir
                    </span>
                </div>
            )}

            {/* Sonuç alanı */}
            {preview && (
                <div className="two-col">
                    {/* Sol: yüklenen görüntü */}
                    <div className="card">
                        <div className="card-head">
                            <span className="card-head-label">Yüklenen görüntü</span>
                            <span className="card-head-sub">{filename}</span>
                        </div>
                        <img className="img-frame" src={preview} alt="preview" />
                    </div>

                    {/* Sağ: sonuç veya spinner */}
                    {loading
                        ? <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200 }}>
                            <div className="spinner" />
                        </div>
                        : <ScanResultCard result={result} filename={filename} />
                    }
                </div>
            )}

            {/* Yüz algılanamadı uyarısı */}
            {result && result.face_detected === false && (
                <div style={{
                    background: '#fef9c3', border: '1px solid #fde047',
                    borderRadius: 8, padding: '8px 14px',
                    fontSize: 12, color: '#854d0e', marginTop: 12,
                }}>
                    ⚠️ Görüntüde yüz algılanamadı — tüm kare analiz edildi. Sonuç daha az güvenilir olabilir.
                </div>
            )}

            {/* Grad-CAM ısı haritası */}
            {gradcamUrl && (
                <div style={{ marginTop: 16 }}>
                    <div style={{ fontSize: 11, color: '#a1a1aa', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                        Grad-CAM — Modelin odaklandığı bölgeler
                    </div>
                    <img
                        src={gradcamUrl}
                        alt="Grad-CAM ısı haritası"
                        style={{ width: '100%', maxWidth: 460, borderRadius: 10, border: '1px solid #e4e4e7', display: 'block' }}
                    />
                    <div style={{ fontSize: 11, color: '#a1a1aa', marginTop: 6 }}>
                        🔴 Kırmızı → modelin en çok dikkat ettiği alan &nbsp;·&nbsp; 🔵 Mavi → düşük önem
                    </div>
                </div>
            )}

            <ScanTable />
        </div>
    );
}