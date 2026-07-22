export default function ScanResultCard({ result, filename }) {
    if (!result) return null;
    const isReal = result.label === 'REAL';

    const download = () => {
        const txt = `FaceGuard Raporu\n${'─'.repeat(28)}\nDosya   : ${filename}\nSonuç   : ${result.label}\nGüven   : ${result.confidence}%\nTarih   : ${new Date().toLocaleString('tr-TR')}`;
        const a = document.createElement('a');
        a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(txt);
        a.download = 'faceguard_rapor.txt'; a.click();
    };

    return (
        <div className="card">
            <div className="card-head">
                <span className="card-head-label">Analiz sonucu</span>
            </div>
            <div className="result-body">
                <div className="verdict-row">
                    <div className={`verdict-icon ${isReal ? 'real' : 'fake'}`}>
                        {isReal
                            ? <svg viewBox="0 0 24 24"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/></svg>
                            : <svg viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
                        }
                    </div>
                    <div>
                        <div className="verdict-name">{isReal ? 'Gerçek görüntü' : 'Sahte görüntü'}</div>
                        <div className="verdict-hint">{result.confidence > 85 ? 'Yüksek güvenilirlik' : 'Orta güvenilirlik'}</div>
                    </div>
                </div>

                <div>
                    <div className="bar-label"><span>Gerçek olasılığı</span><span>{isReal ? result.confidence : (100 - result.confidence).toFixed(1)}%</span></div>
                    <div className="bar-track"><div className="bar-fill real" style={{ width: `${isReal ? result.confidence : 100 - result.confidence}%` }} /></div>
                    <div className="bar-label"><span>Sahte olasılığı</span><span>{!isReal ? result.confidence : (100 - result.confidence).toFixed(1)}%</span></div>
                    <div className="bar-track"><div className="bar-fill fake" style={{ width: `${!isReal ? result.confidence : 100 - result.confidence}%` }} /></div>
                </div>

                <div className="chips">
                    <div className="chip"><div className="val">{result.confidence}%</div><div className="lbl">Güven</div></div>
                    <div className="chip"><div className="val">B0</div><div className="lbl">Model</div></div>
                </div>

                <button className="btn" style={{ marginTop: 14, width: '100%', justifyContent: 'center' }} onClick={download}>
                    Rapor indir
                </button>
            </div>
        </div>
    );
}