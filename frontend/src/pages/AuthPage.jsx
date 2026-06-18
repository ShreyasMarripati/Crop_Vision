import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../hooks/useLang';
import { useAuth } from '../hooks/useAuth';
import { registerFarmer, loginFarmer, getStates, getDistricts } from '../utils/api';
import { LANGUAGES } from '../i18n/translations';

export default function AuthPage() {
  const { t, lang } = useLang();
  const { login, farmer } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode]       = useState('register'); // 'register' | 'login'
  const [states, setStates]   = useState([]);
  const [districts, setDistricts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors]   = useState({});
  const [serverErr, setServerErr] = useState('');

  const [form, setForm] = useState({
    name:'', phone:'', password:'', state:'', district:'',
    place:'', acres:'', soilType:'neutral', language: lang,
  });

  useEffect(() => { if (farmer) navigate('/predict', { replace: true }); }, [farmer]);

  useEffect(() => {
    getStates().then(r => setStates(r.data.states || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (form.state) {
      getDistricts(form.state).then(r => setDistricts(r.data.districts || [])).catch(() => {});
    } else {
      setDistricts([]);
    }
  }, [form.state]);

  const set = (k) => (e) => {
    setForm(f => ({ ...f, [k]: e.target.value }));
    setErrors(er => ({ ...er, [k]: '' }));
    setServerErr('');
  };

  const validate = () => {
    const e = {};
    if (mode === 'register') {
      if (!form.name.trim())    e.name = t.errors.required;
      if (!/^[6-9]\d{9}$/.test(form.phone)) e.phone = t.errors.phone;
      if (!form.password || form.password.length < 4) e.password = t.errors.required;
      if (!form.state)    e.state    = t.errors.required;
      if (!form.district) e.district = t.errors.required;
      if (!form.place.trim()) e.place = t.errors.required;
      if (!form.acres || isNaN(form.acres) || +form.acres <= 0) e.acres = t.errors.acres;
    } else {
      if (!/^[6-9]\d{9}$/.test(form.phone)) e.phone = t.errors.phone;
      if (!form.password) e.password = t.errors.required;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    setServerErr('');
    try {
      let res;
      if (mode === 'register') {
        res = await registerFarmer({ ...form, acres: parseFloat(form.acres) });
      } else {
        res = await loginFarmer({ phone: form.phone, password: form.password });
      }
      login(res.data.token, res.data.farmer);
      navigate('/predict', { replace: true });
    } catch (err) {
      setServerErr(err.response?.data?.error || 'Something went wrong. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ fkey, label, type='text', children }) => (
    <div style={S.field}>
      <label style={S.label}>{label}</label>
      {children || (
        <input
          type={type} value={form[fkey]} onChange={set(fkey)}
          style={{ ...S.input, borderColor: errors[fkey] ? '#dc2626' : '#d1d5db' }}
        />
      )}
      {errors[fkey] && <span style={S.err}>{errors[fkey]}</span>}
    </div>
  );

  return (
    <div style={S.page}>
      <div style={S.card}>
        {/* Mode toggle */}
        <div style={S.toggle}>
          <button onClick={() => setMode('register')} style={{ ...S.toggleBtn, ...(mode === 'register' ? S.toggleActive : {}) }}>
            {t.auth.register}
          </button>
          <button onClick={() => setMode('login')} style={{ ...S.toggleBtn, ...(mode === 'login' ? S.toggleActive : {}) }}>
            {t.auth.login}
          </button>
        </div>

        <h2 style={S.title}>{mode === 'register' ? t.auth.registerTitle : t.auth.loginTitle}</h2>

        {serverErr && <div style={S.serverErr}>{serverErr}</div>}

        <div style={mode === 'register' ? S.formGrid : S.formSingle}>
          {/* Phone & Password always shown */}
          <Field fkey="phone" label={t.auth.phone} type="tel" />
          <Field fkey="password" label={t.auth.password} type="password" />

          {mode === 'register' && (
            <>
              <Field fkey="name" label={t.auth.name} />

              <Field fkey="state" label={t.auth.state}>
                <select value={form.state} onChange={set('state')} style={{ ...S.input, borderColor: errors.state ? '#dc2626' : '#d1d5db' }}>
                  <option value="">-- Select State --</option>
                  {states.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </Field>

              <Field fkey="district" label={t.auth.district}>
                <select value={form.district} onChange={set('district')} style={{ ...S.input, borderColor: errors.district ? '#dc2626' : '#d1d5db' }} disabled={!form.state}>
                  <option value="">-- Select District --</option>
                  {districts.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </Field>

              <Field fkey="place" label={t.auth.place} />
              <Field fkey="acres" label={t.auth.acres} type="number" />

              <Field fkey="soilType" label={t.auth.soilType}>
                <select value={form.soilType} onChange={set('soilType')} style={S.input}>
                  <option value="acidic">{t.predict?.soils?.acidic || 'Acidic'}</option>
                  <option value="neutral">{t.predict?.soils?.neutral || 'Neutral'}</option>
                  <option value="alkaline">{t.predict?.soils?.alkaline || 'Alkaline'}</option>
                </select>
              </Field>

              <Field fkey="language" label={t.auth.language}>
                <select value={form.language} onChange={set('language')} style={S.input}>
                  {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.native} ({l.label})</option>)}
                </select>
              </Field>
            </>
          )}
        </div>

        <button onClick={handleSubmit} disabled={loading} style={S.submitBtn}>
          {loading
            ? (mode === 'register' ? t.auth.registering : t.auth.loggingIn)
            : (mode === 'register' ? t.auth.register : t.auth.login)}
        </button>

        <p style={S.switchText}>
          {mode === 'register' ? t.auth.haveAccount : t.auth.noAccount}{' '}
          <span onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setErrors({}); setServerErr(''); }} style={S.switchLink}>
            {mode === 'register' ? t.auth.loginLink : t.auth.registerLink}
          </span>
        </p>
      </div>
    </div>
  );
}

const S = {
  page:       { minHeight:'calc(100vh - 60px)', background:'linear-gradient(160deg,#f0fdf4,#f9f6f0)', display:'flex', alignItems:'center', justifyContent:'center', padding:'32px 16px' },
  card:       { background:'#fff', borderRadius:20, padding:'36px 32px', width:'100%', maxWidth:700, boxShadow:'0 8px 40px rgba(0,0,0,0.1)', border:'1px solid #e7e5e4' },
  toggle:     { display:'flex', background:'#f3f4f6', borderRadius:10, padding:4, marginBottom:24 },
  toggleBtn:  { flex:1, padding:'9px', border:'none', background:'transparent', borderRadius:8, fontSize:14, fontWeight:600, color:'#6b7280', cursor:'pointer', transition:'all 0.2s' },
  toggleActive:{ background:'#fff', color:'#166534', boxShadow:'0 1px 4px rgba(0,0,0,0.12)' },
  title:      { fontSize:22, fontWeight:700, color:'#1c1917', marginBottom:20 },
  serverErr:  { background:'#fef2f2', border:'1px solid #fca5a5', borderRadius:8, padding:'10px 14px', color:'#dc2626', fontSize:14, marginBottom:16 },
  formGrid:   { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(240px,1fr))', gap:14 },
  formSingle: { display:'flex', flexDirection:'column', gap:14 },
  field:      { display:'flex', flexDirection:'column', gap:4 },
  label:      { fontSize:13, fontWeight:600, color:'#374151' },
  input:      { padding:'10px 12px', border:'1.5px solid #d1d5db', borderRadius:8, fontSize:14, background:'#fafafa', transition:'border-color 0.2s' },
  err:        { color:'#dc2626', fontSize:12 },
  submitBtn:  { marginTop:20, width:'100%', background:'linear-gradient(135deg,#166534,#15803d)', color:'#fff', border:'none', borderRadius:10, padding:'14px', fontSize:16, fontWeight:700, boxShadow:'0 4px 14px rgba(22,163,74,0.3)', cursor:'pointer' },
  switchText: { textAlign:'center', marginTop:16, fontSize:14, color:'#6b7280' },
  switchLink: { color:'#166534', cursor:'pointer', fontWeight:600, textDecoration:'underline' },
};
