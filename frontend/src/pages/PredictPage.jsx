import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../hooks/useLang';
import { useAuth } from '../hooks/useAuth';
import { getDistricts, getPrediction } from '../utils/api';

export default function PredictPage() {
  const { t } = useLang();
  const { farmer } = useAuth();
  const navigate = useNavigate();

  const [districts, setDistricts] = useState([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  const [form, setForm] = useState({
    district:  farmer?.district || '',
    season:    'kharif',
    soilType:  farmer?.soilType || 'neutral',
    acres:     farmer?.acres?.toString() || '1',
    city:      farmer?.place || '',
  });

  useEffect(() => {
    if (farmer?.state) {
      getDistricts(farmer.state).then(r => setDistricts(r.data.districts || [])).catch(() => {});
    }
  }, [farmer]);

  const set = (k) => (e) => { setForm(f => ({ ...f, [k]: e.target.value })); setError(''); };

  const handleSubmit = async () => {
    if (!form.district) { setError('Please select a district.'); return; }
    if (!form.acres || isNaN(form.acres) || +form.acres <= 0) { setError('Enter a valid number of acres.'); return; }

    setLoading(true);
    setError('');
    try {
      const res = await getPrediction({
        district:  form.district,
        season:    form.season,
        soilType:  form.soilType,
        acres:     parseFloat(form.acres),
        city:      form.city || form.district,
      });
      navigate('/result', { state: { result: res.data } });
    } catch (err) {
      setError(err.response?.data?.error || 'Prediction failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ label, children }) => (
    <div style={S.field}>
      <label style={S.label}>{label}</label>
      {children}
    </div>
  );

  return (
    <div style={S.page}>
      <div style={S.card}>
        <div style={S.header}>
          <div style={S.headerIcon}>🌾</div>
          <div>
            <h2 style={S.title}>{t.predict.title}</h2>
            {farmer && <p style={S.sub}>{t.predict.usingProfile} <b>{farmer.name}</b> | {farmer.state}</p>}
          </div>
        </div>

        {error && <div style={S.errBox}>{error}</div>}

        <div style={S.grid}>
          <Field label={t.predict.district}>
            <select value={form.district} onChange={set('district')} style={S.input}>
              <option value="">-- Select District --</option>
              {districts.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </Field>

          <Field label={t.predict.season}>
            <select value={form.season} onChange={set('season')} style={S.input}>
              {Object.entries(t.predict.seasons).map(([k,v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </Field>

          <Field label={t.predict.soilType}>
            <select value={form.soilType} onChange={set('soilType')} style={S.input}>
              {Object.entries(t.predict.soils).map(([k,v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </Field>

          <Field label={t.predict.acres}>
            <input type="number" value={form.acres} onChange={set('acres')} min="0.1" step="0.1" style={S.input} />
          </Field>

          <Field label={t.predict.city}>
            <input type="text" value={form.city} onChange={set('city')} placeholder={form.district || 'City name'} style={S.input} />
          </Field>
        </div>

        {/* Season info cards */}
        <div style={S.seasonCards}>
          {Object.entries(t.predict.seasons).map(([k, v]) => (
            <div key={k} onClick={() => setForm(f => ({ ...f, season: k }))}
              style={{ ...S.seasonCard, ...(form.season === k ? S.seasonActive : {}) }}>
              <div style={S.seasonIcon}>{k === 'kharif' ? '☔' : k === 'rabi' ? '❄️' : '☀️'}</div>
              <div style={S.seasonName}>{v}</div>
            </div>
          ))}
        </div>

        <button onClick={handleSubmit} disabled={loading} style={S.btn}>
          {loading ? (
            <span style={S.loadingSpan}>
              <span style={S.spinner} />
              {t.predict.submitting}
            </span>
          ) : (
            `🚀 ${t.predict.submit}`
          )}
        </button>
      </div>
    </div>
  );
}

const S = {
  page:         { minHeight:'calc(100vh - 60px)', background:'#f9f6f0', display:'flex', alignItems:'flex-start', justifyContent:'center', padding:'32px 16px' },
  card:         { background:'#fff', borderRadius:20, padding:'36px 32px', width:'100%', maxWidth:680, boxShadow:'0 4px 24px rgba(0,0,0,0.08)', border:'1px solid #e7e5e4' },
  header:       { display:'flex', alignItems:'center', gap:16, marginBottom:24 },
  headerIcon:   { fontSize:48 },
  title:        { fontSize:22, fontWeight:700, color:'#1c1917', marginBottom:4 },
  sub:          { fontSize:13, color:'#57534e' },
  errBox:       { background:'#fef2f2', border:'1px solid #fca5a5', borderRadius:8, padding:'10px 14px', color:'#dc2626', fontSize:14, marginBottom:16 },
  grid:         { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:14, marginBottom:20 },
  field:        { display:'flex', flexDirection:'column', gap:4 },
  label:        { fontSize:13, fontWeight:600, color:'#374151' },
  input:        { padding:'10px 12px', border:'1.5px solid #d1d5db', borderRadius:8, fontSize:14, background:'#fafafa' },
  seasonCards:  { display:'flex', gap:12, marginBottom:24 },
  seasonCard:   { flex:1, border:'2px solid #e5e7eb', borderRadius:12, padding:'12px 8px', textAlign:'center', cursor:'pointer', transition:'all 0.15s' },
  seasonActive: { border:'2px solid #16a34a', background:'#f0fdf4' },
  seasonIcon:   { fontSize:24, marginBottom:6 },
  seasonName:   { fontSize:12, fontWeight:600, color:'#374151' },
  btn:          { width:'100%', background:'linear-gradient(135deg,#166534,#15803d)', color:'#fff', border:'none', borderRadius:10, padding:'15px', fontSize:16, fontWeight:700, boxShadow:'0 4px 14px rgba(22,163,74,0.3)', cursor:'pointer' },
  loadingSpan:  { display:'flex', alignItems:'center', justifyContent:'center', gap:10 },
  spinner:      { width:18, height:18, border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'#fff', borderRadius:'50%', animation:'spin 0.7s linear infinite', display:'inline-block' },
};
