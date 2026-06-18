import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLang } from '../hooks/useLang';
import { LANGUAGES } from '../i18n/translations';

export default function Navbar() {
  const { farmer, logout } = useAuth();
  const { t, lang, setLang } = useLang();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => { logout(); navigate('/'); };
  const active = (path) => location.pathname === path;

  return (
    <nav style={S.nav}>
      <Link to="/" style={S.brand}>
        <span style={S.logo}>🌾</span>
        <span style={S.brandName}>{t.appName}</span>
      </Link>

      <div style={S.links}>
        {farmer && (
          <>
            <Link to="/predict" style={{ ...S.link, ...(active('/predict') ? S.linkActive : {}) }}>
              {t.nav.predict}
            </Link>
            <Link to="/history" style={{ ...S.link, ...(active('/history') ? S.linkActive : {}) }}>
              {t.nav.history}
            </Link>
          </>
        )}
      </div>

      <div style={S.right}>
        {/* Language selector */}
        <select value={lang} onChange={e => setLang(e.target.value)} style={S.langSelect}>
          {LANGUAGES.map(l => (
            <option key={l.code} value={l.code}>{l.native}</option>
          ))}
        </select>

        {farmer ? (
          <div style={S.farmerInfo}>
            <span style={S.farmerName}>👤 {farmer.name}</span>
            <button onClick={handleLogout} style={S.logoutBtn}>{t.nav.logout}</button>
          </div>
        ) : (
          <div style={S.authLinks}>
            <Link to="/auth" style={S.loginBtn}>{t.nav.login}</Link>
          </div>
        )}
      </div>
    </nav>
  );
}

const S = {
  nav: {
    position: 'sticky', top: 0, zIndex: 100,
    background: 'linear-gradient(135deg, #14532d 0%, #166534 100%)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '0 24px', height: 60,
    boxShadow: '0 2px 12px rgba(0,0,0,0.2)',
  },
  brand:     { display:'flex', alignItems:'center', gap:10, textDecoration:'none' },
  logo:      { fontSize:26 },
  brandName: { color:'#fff', fontWeight:800, fontSize:20, letterSpacing:0.5 },
  links:     { display:'flex', gap:4 },
  link:      { color:'rgba(255,255,255,0.8)', textDecoration:'none', padding:'6px 14px', borderRadius:8, fontSize:14, fontWeight:500, transition:'all 0.15s' },
  linkActive:{ color:'#fff', background:'rgba(255,255,255,0.15)', fontWeight:600 },
  right:     { display:'flex', alignItems:'center', gap:12 },
  langSelect:{ background:'rgba(255,255,255,0.12)', color:'#fff', border:'1px solid rgba(255,255,255,0.25)', borderRadius:8, padding:'5px 10px', fontSize:13, cursor:'pointer', outline:'none' },
  farmerInfo:{ display:'flex', alignItems:'center', gap:10 },
  farmerName:{ color:'rgba(255,255,255,0.9)', fontSize:14, fontWeight:500 },
  logoutBtn: { background:'rgba(255,255,255,0.15)', color:'#fff', border:'1px solid rgba(255,255,255,0.3)', borderRadius:8, padding:'6px 14px', fontSize:13, cursor:'pointer' },
  authLinks: { display:'flex', gap:8 },
  loginBtn:  { background:'#fbbf24', color:'#1c1917', textDecoration:'none', borderRadius:8, padding:'7px 16px', fontSize:13, fontWeight:700 },
};
