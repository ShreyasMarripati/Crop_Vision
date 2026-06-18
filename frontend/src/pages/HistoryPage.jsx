import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../hooks/useLang';
import { getHistory } from '../utils/api';

const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

export default function HistoryPage() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getHistory()
      .then(r => setHistory(r.data.history || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={S.page}>
      <div style={S.wrap}>
        <div style={S.header}>
          <h2 style={S.title}>📋 {t.history.title}</h2>
          <button onClick={() => navigate('/predict')} style={S.newBtn}>
            + New Recommendation
          </button>
        </div>

        {loading ? (
          <div style={S.empty}>{t.misc.loading}</div>
        ) : history.length === 0 ? (
          <div style={S.emptyCard}>
            <div style={S.emptyIcon}>🌾</div>
            <div style={S.emptyText}>{t.history.empty}</div>
            <button onClick={() => navigate('/predict')} style={S.emptyBtn}>
              Get First Recommendation
            </button>
          </div>
        ) : (
          <div style={S.grid}>
            {history.map((h) => (
              <div key={h._id} style={S.card}>
                <div style={S.cardTop}>
                  <div style={S.cropName}>★ {cap(h.result?.best_crop)}</div>
                  <div style={S.seasonBadge}>{cap(h.season)}</div>
                </div>
                <div style={S.cardInfo}>
                  <InfoRow icon="📍" label={t.history.district} val={h.district} />
                  <InfoRow icon="🌾" label={t.history.acres}    val={`${h.acres} ${t.misc.acres}`} />
                  <InfoRow icon="📅" label={t.history.date}     val={new Date(h.createdAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })} />
                </div>
                {h.result?.recommendations?.length > 0 && (
                  <div style={S.miniRecs}>
                    {h.result.recommendations.slice(0,4).map(r => (
                      <span key={r.crop} style={S.miniChip}>{cap(r.crop)}</span>
                    ))}
                  </div>
                )}
                <button onClick={() => navigate('/result', { state: { result: h.result } })} style={S.viewBtn}>
                  {t.history.view} →
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ icon, label, val }) {
  return (
    <div style={{ display:'flex', gap:6, alignItems:'center', fontSize:13, color:'#374151', marginBottom:4 }}>
      <span>{icon}</span>
      <span style={{ color:'#6b7280' }}>{label}:</span>
      <span style={{ fontWeight:600 }}>{val}</span>
    </div>
  );
}

const S = {
  page:      { background:'#f9f6f0', minHeight:'calc(100vh - 60px)', padding:'32px 16px' },
  wrap:      { maxWidth:1000, margin:'0 auto' },
  header:    { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 },
  title:     { fontSize:22, fontWeight:700, color:'#1c1917' },
  newBtn:    { background:'linear-gradient(135deg,#166534,#15803d)', color:'#fff', border:'none', borderRadius:8, padding:'10px 20px', fontSize:14, fontWeight:600, cursor:'pointer' },
  empty:     { textAlign:'center', padding:40, color:'#6b7280' },
  emptyCard: { background:'#fff', borderRadius:16, padding:48, textAlign:'center', boxShadow:'0 2px 12px rgba(0,0,0,0.06)' },
  emptyIcon: { fontSize:56, marginBottom:12 },
  emptyText: { fontSize:16, color:'#6b7280', marginBottom:20 },
  emptyBtn:  { background:'linear-gradient(135deg,#166534,#15803d)', color:'#fff', border:'none', borderRadius:8, padding:'12px 24px', fontSize:15, fontWeight:600, cursor:'pointer' },
  grid:      { display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:20 },
  card:      { background:'#fff', borderRadius:14, padding:'20px', boxShadow:'0 2px 12px rgba(0,0,0,0.07)', border:'1px solid #e7e5e4', display:'flex', flexDirection:'column', gap:12 },
  cardTop:   { display:'flex', justifyContent:'space-between', alignItems:'center' },
  cropName:  { fontSize:18, fontWeight:700, color:'#166534' },
  seasonBadge:{ background:'#f0fdf4', color:'#166534', border:'1px solid #bbf7d0', borderRadius:20, padding:'3px 12px', fontSize:12, fontWeight:600 },
  cardInfo:  { borderTop:'1px solid #f3f4f6', paddingTop:10 },
  miniRecs:  { display:'flex', flexWrap:'wrap', gap:6 },
  miniChip:  { background:'#f0fdf4', color:'#166534', fontSize:11, padding:'3px 8px', borderRadius:20, fontWeight:500 },
  viewBtn:   { background:'#f0fdf4', color:'#166534', border:'1px solid #bbf7d0', borderRadius:8, padding:'9px 0', fontSize:13, fontWeight:600, cursor:'pointer', marginTop:4 },
};
