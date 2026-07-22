import { useState, useRef, useEffect } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { scanVideoFrame } from '../api/visionService';
import { saveToHistory } from '../utils/historyStore';

const ffmpeg = new FFmpeg();
let ffmpegLoaded = false;

const loadFFmpeg = async () => {
    if (ffmpegLoaded) return;
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
    await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`,   'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    ffmpegLoaded = true;
};

const UNSUPPORTED_EXTS = ['mov', 'avi', 'mkv', 'wmv', 'flv', 'hevc', 'm4v', '3gp'];

// Uzantıdan bağımsız — gerçekten oynanabilir mi diye test eder
const needsReencode = (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (UNSUPPORTED_EXTS.includes(ext)) return Promise.resolve(true);

    return new Promise((resolve) => {
        const testVid = document.createElement('video');
        const testUrl = URL.createObjectURL(file);
        const cleanup = () => URL.revokeObjectURL(testUrl);
        testVid.onloadedmetadata = () => { cleanup(); resolve(false); };
        testVid.onerror          = () => { cleanup(); resolve(true);  };
        testVid.src = testUrl;
    });
};

export default function VideoScanner() {
    const videoRef = useRef();
    const srcRef   = useRef(null);
    const autoRef  = useRef(null);

    const [srcUrl,      setSrcUrl]      = useState(null);
    const [frameResult, setFrameResult] = useState(null);
    const [timeline,    setTimeline]    = useState([]);
    const [autoRunning, setAutoRunning] = useState(false);
    const [videoReady,  setVideoReady]  = useState(false);
    const [duration,    setDuration]    = useState(1);
    const [converting,  setConverting]  = useState(false);

    const fmt = (s) => {
        if (!s || isNaN(s)) return '0:00';
        return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    };

    useEffect(() => {
        return () => {
            if (srcRef.current) URL.revokeObjectURL(srcRef.current);
            clearInterval(autoRef.current);
        };
    }, []);

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (srcRef.current) {
            URL.revokeObjectURL(srcRef.current);
            srcRef.current = null;
        }

        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.removeAttribute('src');
            videoRef.current.load();
        }

        setSrcUrl(null);
        setVideoReady(false);
        setFrameResult(null);
        setTimeline([]);
        setDuration(1);

        const ext = file.name.split('.').pop().toLowerCase();
        let finalFile = file;

        // Uzantıya değil, gerçek oynanabilirliğe göre karar ver
        if (await needsReencode(file)) {
            try {
                setConverting(true);
                await loadFFmpeg();
                await ffmpeg.writeFile(`input.${ext}`, await fetchFile(file));
                await ffmpeg.exec([
                    '-i', `input.${ext}`,
                    '-c:v', 'libx264',
                    '-preset', 'fast',
                    '-c:a', 'aac',
                    '-movflags', 'faststart',
                    'output.mp4'
                ]);
                const data = await ffmpeg.readFile('output.mp4');
                finalFile = new File([data.buffer], 'converted.mp4', { type: 'video/mp4' });
            } catch (err) {
                console.error('Dönüştürme hatası:', err);
                alert('Dönüştürme başarısız. Lütfen farklı bir video deneyin.');
                setConverting(false);
                return;
            } finally {
                setConverting(false);
            }
        }

        const url = URL.createObjectURL(finalFile);
        srcRef.current = url;
        setSrcUrl(url);

        requestAnimationFrame(() => {
            if (videoRef.current) {
                videoRef.current.src = url;
                videoRef.current.load();
            }
        });
    };

    const captureFrame = () => {
        const vid = videoRef.current;
        if (!vid || !vid.videoWidth) return null;
        const canvas = document.createElement('canvas');
        canvas.width  = vid.videoWidth;
        canvas.height = vid.videoHeight;
        canvas.getContext('2d').drawImage(vid, 0, 0);
        return canvas.toDataURL('image/jpeg', 0.8);
    };

    const analyzeFrame = async () => {
        const vid = videoRef.current;
        if (!vid || !srcUrl) return;
        vid.pause();
        const dataURL = captureFrame();
        if (!dataURL) return;
        try {
            const { data } = await scanVideoFrame(dataURL);
            const entry = { ...data, time: vid.currentTime };
            setFrameResult(entry);
            setTimeline(prev => [...prev, entry]);
            saveToHistory({
                type:  'video-frame',
                name:  `Video ${fmt(vid.currentTime)}`,
                ...data,
                thumb: dataURL,
                time:  Date.now(),
            });
        } catch {
            alert('Backend bağlantısı yok!');
        }
    };

    const stopAuto = () => {
        clearInterval(autoRef.current);
        autoRef.current = null;
        setAutoRunning(false);
        videoRef.current?.pause();
    };

    const startAuto = async () => {
        const vid = videoRef.current;
        if (!vid || !srcUrl) return;
        setAutoRunning(true);

        try { await vid.play(); } catch (err) {
            console.warn('Oynatma başlatılamadı:', err);
            setAutoRunning(false);
            return;
        }

        let lastTime = -3;
        autoRef.current = setInterval(async () => {
            const v = videoRef.current;
            if (!v || v.ended) { stopAuto(); return; }
            if (!v.paused && Math.abs(v.currentTime - lastTime) >= 3) {
                lastTime = v.currentTime;
                const dataURL = captureFrame();
                if (!dataURL) return;
                try {
                    const { data } = await scanVideoFrame(dataURL);
                    const entry = { ...data, time: v.currentTime };
                    setFrameResult(entry);
                    setTimeline(prev => [...prev, entry]);
                } catch {
                    // sessizce geç
                }
            }
        }, 500);
    };

    const handleReset = () => {
        stopAuto();

        if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.removeAttribute('src');
            videoRef.current.load();
        }

        if (srcRef.current) {
            URL.revokeObjectURL(srcRef.current);
            srcRef.current = null;
        }

        setSrcUrl(null);
        setVideoReady(false);
        setFrameResult(null);
        setTimeline([]);
        setDuration(1);
    };

    return (
        <div>
            {converting && (
                <div style={{
                    textAlign: 'center', padding: '24px 16px',
                    color: '#a1a1aa', fontSize: 13, background: '#18181b',
                    borderRadius: 8, marginBottom: 12
                }}>
                    <div style={{ fontSize: 22, marginBottom: 8 }}>⏳</div>
                    Video dönüştürülüyor, lütfen bekleyin…
                    <div style={{ fontSize: 11, marginTop: 4, opacity: .6 }}>
                        (H.265/HEVC → H.264 dönüşümü birkaç dakika sürebilir)
                    </div>
                </div>
            )}

            <div style={{ display: srcUrl && !converting ? 'block' : 'none' }}>
                <div className="video-wrap">
                    <video
                        ref={videoRef}
                        controls
                        playsInline
                        preload="auto"
                        style={{ width: '100%', display: 'block', maxHeight: 360, background: '#000' }}
                        onLoadedMetadata={() => {
                            if (videoRef.current) setDuration(videoRef.current.duration || 1);
                        }}
                        onLoadedData={() => setVideoReady(true)}
                        onError={(e) => {
                            const vid = e.target;
                            if (!vid.src || vid.src === window.location.href) return;
                            const err = vid.error;
                            console.error('Video yüklenemedi — kod:', err?.code, 'mesaj:', err?.message);
                        }}
                    />
                </div>

                {videoReady && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '12px 0 8px' }}>
                        <button className="btn" onClick={analyzeFrame}>Kareyi analiz et</button>
                        {!autoRunning
                            ? <button className="btn btn-purple" onClick={startAuto}>Otomatik tara</button>
                            : <button className="btn btn-red"    onClick={stopAuto}>Durdur</button>
                        }
                        <button className="btn" onClick={handleReset}>Sıfırla</button>
                    </div>
                )}

                {frameResult && (
                    <div className={`frame-result-box ${frameResult.label?.toLowerCase()}`}>
                        <strong>{frameResult.label === 'REAL' ? 'Gerçek' : 'Sahte'}</strong>
                        <span style={{ float: 'right', fontSize: 11, opacity: .7 }}>
                            {fmt(frameResult.time)} · Güven: {frameResult.confidence}%
                        </span>
                    </div>
                )}

                {timeline.length > 0 && (
                    <div style={{ marginTop: 16 }}>
                        <div style={{ fontSize: 11, color: '#a1a1aa', marginBottom: 6 }}>
                            TİMELİNE — {timeline.length} kare analiz edildi
                        </div>
                        <div className="timeline-bar">
                            {timeline.map((f, i) => (
                                <div
                                    key={i}
                                    className="tick"
                                    style={{
                                        left:       `${(f.time / duration) * 100}%`,
                                        background: f.label === 'FAKE' ? '#dc2626' : '#16a34a',
                                    }}
                                    title={`${fmt(f.time)}: ${f.label} (${f.confidence}%)`}
                                />
                            ))}
                        </div>
                        <div style={{ display: 'flex', gap: 14, fontSize: 11, color: '#a1a1aa', marginTop: 6 }}>
                            <span style={{ color: '#16a34a' }}>Gerçek: {timeline.filter(f => f.label === 'REAL').length}</span>
                            <span style={{ color: '#dc2626' }}>Sahte:  {timeline.filter(f => f.label === 'FAKE').length}</span>
                        </div>
                    </div>
                )}
            </div>

            {!srcUrl && !converting && (
                <div className="drop-zone" style={{ position: 'relative' }}>
                    <input
                        type="file"
                        accept="video/mp4,video/webm,video/ogg,video/mov,video/avi,video/*"
                        onChange={handleFileChange}
                        style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer', width: '100%', height: '100%' }}
                    />
                    <div className="drop-icon-wrap">
                        <svg viewBox="0 0 24 24">
                            <path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/>
                        </svg>
                    </div>
                    <div className="drop-title">Video seç</div>
                    <div className="drop-sub">MP4, WEBM, MOV, AVI, HEVC desteklenir</div>
                </div>
            )}
        </div>
    );
}