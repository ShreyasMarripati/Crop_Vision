import { useNavigate } from 'react-router-dom';
import { useLang } from '../hooks/useLang';
import { useAuth } from '../hooks/useAuth';

export default function LandingPage() {
  const { t } = useLang();
  const { farmer } = useAuth();
  const navigate = useNavigate();

  const handleStart = () => navigate(farmer ? '/predict' : '/auth');

  return (
    <div style={S.page}>
      {/* Hero */}
      <section style={S.hero}>
        <div style={S.heroInner}>
          <div style={S.heroEmoji}>🌾</div>
          <h1 style={S.heroTitle}>{t.landing.hero}</h1>
          <p style={S.heroSub}>{t.landing.heroSub}</p>
          <div style={S.heroActions}>
            <button onClick={handleStart} style={S.primaryBtn}>
              {t.landing.getStarted} →
            </button>
            {!farmer && (
              <span style={S.altText}>
                {t.landing.alreadyMember}{' '}
                <span onClick={() => navigate('/auth')} style={S.altLink}>{t.nav.login}</span>
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={S.features}>
        <div style={S.featuresGrid}>
          {t.landing.features.map((f, i) => (
            <div key={i} style={S.featureCard}>
              <div style={S.featureIcon}>{f.icon}</div>
              <div style={S.featureTitle}>{f.title}</div>
              <div style={S.featureDesc}>{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Stats banner */}
      <section style={S.statsBanner}>
        {[
          { val: '730+', label: 'Districts Covered' },
          { val: '17', label: 'Crops Supported' },
          { val: '12', label: 'Languages' },
          { val: '2025-26', label: 'MSP Data' },
        ].map((s, i) => (
          <div key={i} style={S.stat}>
            <div style={S.statVal}>{s.val}</div>
            <div style={S.statLabel}>{s.label}</div>
          </div>
        ))}
      </section>
    </div>
  );
}

const S = {
  page:        { background:'#f9f6f0', minHeight:'calc(100vh - 60px)' },
  hero:        { background:'linear-gradient(160deg, #14532d 0%, #166534 50%, #15803d 100%)', padding:'80px 24px 60px', textAlign:'center' },
  heroInner:   { maxWidth:680, margin:'0 auto' },
  heroEmoji:   { fontSize:72, marginBottom:16 },
  heroTitle:   { fontSize:42, fontWeight:800, color:'#fff', lineHeight:1.2, marginBottom:16 },
  heroSub:     { fontSize:18, color:'rgba(255,255,255,0.85)', lineHeight:1.7, marginBottom:32 },
  heroActions: { display:'flex', flexDirection:'column', alignItems:'center', gap:14 },
  primaryBtn:  { background:'#fbbf24', color:'#1c1917', border:'none', borderRadius:12, padding:'16px 36px', fontSize:17, fontWeight:800, boxShadow:'0 4px 20px rgba(251,191,36,0.4)', cursor:'pointer' },
  altText:     { color:'rgba(255,255,255,0.75)', fontSize:14 },
  altLink:     { color:'#fbbf24', cursor:'pointer', textDecoration:'underline', fontWeight:600 },
  features:    { maxWidth:1100, margin:'0 auto', padding:'60px 24px' },
  featuresGrid:{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))', gap:20 },
  featureCard: { background:'#fff', borderRadius:14, padding:'28px 24px', boxShadow:'0 2px 12px rgba(0,0,0,0.07)', border:'1px solid #e7e5e4', transition:'transform 0.15s', cursor:'default' },
  featureIcon: { fontSize:36, marginBottom:12 },
  featureTitle:{ fontSize:16, fontWeight:700, color:'#1c1917', marginBottom:6 },
  featureDesc: { fontSize:14, color:'#57534e', lineHeight:1.6 },
  statsBanner: { background:'#14532d', padding:'32px 24px', display:'flex', justifyContent:'center', gap:60, flexWrap:'wrap' },
  stat:        { textAlign:'center' },
  statVal:     { fontSize:32, fontWeight:800, color:'#fbbf24' },
  statLabel:   { fontSize:13, color:'rgba(255,255,255,0.75)', marginTop:4 },
};
