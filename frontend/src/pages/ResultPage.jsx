import { useLocation, useNavigate } from 'react-router-dom';
import { useLang } from '../hooks/useLang';
import { useAuth } from '../hooks/useAuth';

const fmt  = (n) => (n != null ? Number(n).toLocaleString('en-IN') : '—');
const cap  = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;

const MATCH_COLORS = {
  'Local + Season': '#166534',
  'Local Crop':     '#065f46',
  'Season + Soil':  '#92400e',
  'Season Match':   '#374151',
};

export default function ResultPage() {
  const { t } = useLang();
  const { farmer } = useAuth();
  const { state }  = useLocation();
  const navigate   = useNavigate();

  const data = state?.result;
  if (!data) { navigate('/predict'); return null; }

  const best = data.recommendations[0];

  return (
    <div style={S.page}>
      <div style={S.wrap}>

        {/* Top header bar */}
        <div style={S.topBar}>
          <div>
            <div style={S.greeting}>Namaste, {farmer?.name || 'Farmer'}!</div>
            <div style={S.meta}>
              📍 {data.district}, {data.state} &nbsp;|&nbsp;
              🌱 {cap(data.season)} &nbsp;|&nbsp;
              🏡 {data.acres} {t.misc.acres}
            </div>
          </div>
          <button onClick={() => navigate('/predict')} style={S.backBtn}>
            {t.result.newPrediction}
          </button>
        </div>

        {/* Best crop hero */}
        <div style={S.heroCard}>
          <div style={S.heroLabel}>{t.result.bestCrop}</div>
          <div style={S.heroName}>{cap(data.best_crop)}</div>
          <div style={S.heroStats}>
            <HeroStat label={t.result.priceQ} value={`${t.misc.rs}${fmt(best?.price_q)}`} />
            <HeroStat label={t.result.yieldQ} value={`${best?.yield_min}–${best?.yield_max} Q`} />
            <HeroStat label={t.result.profitRs} value={`${t.misc.rs}${fmt(best?.profit_avg)}`} color="#fbbf24" />
          </div>
          <div style={S.heroBadge}>{best?.match}</div>
        </div>

        {/* Weather */}
        {data.weather && <WeatherCard w={data.weather} t={t} />}

        {/* Soil */}
        <SoilCard soil={data.soil} t={t} />

        {/* Crop Table */}
        <CropTable recs={data.recommendations} best={data.best_crop} t={t} />

        {/* Fertilizer */}
        <FertCard fert={data.fertilizer} t={t} />

        {/* Crop Plan */}
        <PlanCard plan={data.crop_plan} t={t} />

        {/* Pests */}
        <PestCard pests={data.pests} weather={data.weather} t={t} />

      </div>
    </div>
  );
}

/* ── sub-components ─────────────────────────────────────────── */
function HeroStat({ label, value, color }) {
  return (
    <div style={S.heroStat}>
      <div style={{ ...S.heroStatVal, color: color || '#fff' }}>{value}</div>
      <div style={S.heroStatLabel}>{label}</div>
    </div>
  );
}

function WeatherCard({ w, t }) {
  return (
    <div style={{ ...S.card, borderColor:'#bae6fd' }}>
      <div style={S.cardTitle}>🌤 {t.result.weatherTitle} — {w.city}</div>
      <div style={S.weatherRow}>
        <img src={`https://openweathermap.org/img/wn/${w.icon}@2x.png`} alt="" style={{ width:56 }} />
        <div style={S.weatherDesc}>{w.description}</div>
        <WStat icon="🌡" label={t.weather.temp}     val={`${w.temp}°C`} />
        <WStat icon="💧" label={t.weather.humidity} val={`${w.humidity}%`} />
        <WStat icon="🌧" label={t.weather.rain}     val={`${w.rain_1h} mm`} />
        <WStat icon="💨" label={t.weather.wind}     val={`${w.wind_speed} m/s`} />
        <WStat icon="🤔" label={t.weather.feels}    val={`${w.feels_like}°C`} />
      </div>
    </div>
  );
}

function WStat({ icon, label, val }) {
  return (
    <div style={S.wStat}>
      <div style={S.wIcon}>{icon}</div>
      <div style={S.wLabel}>{label}</div>
      <div style={S.wVal}>{val}</div>
    </div>
  );
}

function SoilCard({ soil, t }) {
  const bar = (score, label) => {
    const col = score < 30 ? '#dc2626' : score < 60 ? '#d97706' : '#16a34a';
    return (
      <div style={S.barRow}>
        <span style={S.barLabel}>{label}</span>
        <div style={S.barBg}>
          <div style={{ ...S.barFill, width:`${Math.min(score,100)}%`, background:col }} />
        </div>
        <span style={{ ...S.barVal, color:col }}>{score}/100</span>
      </div>
    );
  };
  return (
    <div style={{ ...S.card, borderColor:'#fef08a' }}>
      <div style={S.cardTitle}>🧪 {t.result.soilTitle}</div>
      <div style={S.soilMeta}>
        <span>{t.result.soilType}: <b>{cap(soil.type)}</b></span>
        <span>{t.result.ph}: <b>{soil.ph}</b></span>
      </div>
      {bar(soil.N, `Nitrogen (${t.soil[soil.N_status] || soil.N_status})`)}
      {bar(soil.P, `Phosphorus (${t.soil[soil.P_status] || soil.P_status})`)}
      {bar(soil.K, `Potassium (${t.soil[soil.K_status] || soil.K_status})`)}
    </div>
  );
}

function CropTable({ recs, best, t }) {
  return (
    <div style={{ ...S.card, padding:0, overflow:'hidden', borderColor:'#d1d5db' }}>
      <div style={{ ...S.cardTitle, padding:'16px 20px', borderBottom:'1px solid #f3f4f6' }}>
        🌾 {t.result.title}
      </div>
      <div style={{ overflowX:'auto' }}>
        <table style={S.table}>
          <thead>
            <tr style={S.thead}>
              <th style={S.th}>#</th>
              <th style={S.th}>{t.result.cropNo}</th>
              <th style={S.th}>{t.result.match}</th>
              <th style={S.th}>{t.result.priceQ}</th>
              <th style={S.th}>{t.result.yieldQ}</th>
              <th style={S.th}>{t.result.costRs}</th>
              <th style={S.th}>{t.result.profitRs}</th>
            </tr>
          </thead>
          <tbody>
            {recs.map((r, i) => (
              <tr key={r.crop} style={{ background: r.crop === best ? '#f0fdf4' : i%2===0 ? '#fafaf9' : '#fff' }}>
                <td style={S.td}>{i+1}</td>
                <td style={{ ...S.td, fontWeight: r.crop === best ? 700 : 400 }}>
                  {r.crop === best && '★ '}{cap(r.crop)}
                </td>
                <td style={S.td}>
                  <span style={{ ...S.badge, background: MATCH_COLORS[r.match] || '#374151', color:'#fff' }}>
                    {r.match}
                  </span>
                </td>
                <td style={S.td}>₹{fmt(r.price_q)}</td>
                <td style={S.td}>{r.yield_min}–{r.yield_max}</td>
                <td style={S.td}>₹{fmt(r.input_cost)}</td>
                <td style={{ ...S.td, color: r.profit_avg >= 0 ? '#15803d' : '#dc2626', fontWeight:600 }}>
                  {r.profit_avg >= 0 ? '+' : ''}₹{fmt(r.profit_avg)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FertCard({ fert, t }) {
  const col = (s) => ({ 'Adequate':'#16a34a','Slightly Low':'#d97706','Moderately Deficient':'#ea580c','Severely Deficient':'#dc2626' }[s] || '#374151');
  return (
    <div style={{ ...S.card, borderColor:'#bbf7d0' }}>
      <div style={S.cardTitle}>🌱 {t.result.fertTitle} — {cap(fert.crop)} ({fert.note})</div>
      <div style={S.fertWrap}>
        {/* Status table */}
        <div style={S.fertStatus}>
          <div style={S.fertRow}>
            <span style={S.fertNutrient}>Nitrogen</span>
            <span style={S.fertScore}>{fert.rec_N} kg/ha recommended</span>
            <span style={{ ...S.fertStat, color: col(fert.N_status) }}>{t.fert[fert.N_status] || fert.N_status}</span>
          </div>
          <div style={S.fertRow}>
            <span style={S.fertNutrient}>Phosphorus</span>
            <span style={S.fertScore}>{fert.rec_P} kg/ha recommended</span>
            <span style={{ ...S.fertStat, color: col(fert.P_status) }}>{t.fert[fert.P_status] || fert.P_status}</span>
          </div>
          <div style={S.fertRow}>
            <span style={S.fertNutrient}>Potassium</span>
            <span style={S.fertScore}>{fert.rec_K} kg/ha recommended</span>
            <span style={{ ...S.fertStat, color: col(fert.K_status) }}>{t.fert[fert.K_status] || fert.K_status}</span>
          </div>
        </div>
        {/* Amounts */}
        <div style={S.fertAmounts}>
          <FertAmt label={t.result.urea} kg={fert.urea_kg} toApply={t.result.toApply} />
          <FertAmt label={t.result.dap}  kg={fert.dap_kg}  toApply={t.result.toApply} />
          <FertAmt label={t.result.mop}  kg={fert.mop_kg}  toApply={t.result.toApply} />
        </div>
      </div>
    </div>
  );
}

function FertAmt({ label, kg, toApply }) {
  const bg  = kg > 0 ? '#fef3c7' : '#f0fdf4';
  const col = kg > 0 ? '#92400e' : '#166534';
  return (
    <div style={{ ...S.fertAmt, background: bg }}>
      <div style={S.fertAmtLabel}>{label}</div>
      <div style={{ ...S.fertAmtVal, color: col }}>{kg} kg</div>
      <div style={S.fertAmtSub}>{toApply}</div>
    </div>
  );
}

function PlanCard({ plan, t }) {
  return (
    <div style={{ ...S.card, borderColor:'#c7d2fe' }}>
      <div style={S.cardTitle}>📅 {t.result.planTitle} — {cap(plan.crop)}</div>
      <div style={S.planMeta}>
        <span>🌱 {t.result.sowing}: <b>{plan.sowing}</b></span>
        <span>🌾 {t.result.harvest}: <b>{plan.harvest}</b></span>
        <span>💧 {t.result.water}: <b>{plan.water}</b></span>
      </div>
      <div style={{ overflowX:'auto' }}>
        <table style={S.table}>
          <thead>
            <tr style={S.thead}>
              <th style={S.th}>{t.result.phase}</th>
              <th style={S.th}>{t.result.stage}</th>
              <th style={S.th}>{t.result.action2}</th>
            </tr>
          </thead>
          <tbody>
            {plan.phases.map((ph, i) => (
              <tr key={i} style={{ background: i%2===0 ? '#fafaf9' : '#fff' }}>
                <td style={{ ...S.td, fontWeight:600, color:'#166534', whiteSpace:'nowrap' }}>{ph.days}</td>
                <td style={{ ...S.td, fontWeight:500 }}>{ph.stage}</td>
                <td style={S.td}>{ph.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PestCard({ pests, weather, t }) {
  const risk = weather && (weather.rain_1h > 5 || weather.humidity > 80);
  return (
    <div style={{ ...S.card, borderColor:'#fecaca', marginBottom:0 }}>
      <div style={S.cardTitle}>🐛 {t.result.pestTitle}</div>
      {risk && (
        <div style={S.riskAlert}>
          ⚠ {weather.rain_1h > 5
            ? 'Post-rain alert: High fungal disease risk — inspect leaves immediately'
            : 'High humidity alert: Elevated mildew and blight pressure — monitor closely'}
        </div>
      )}
      {!pests || pests.length === 0 ? (
        <div style={S.noPest}>{t.result.noPest}</div>
      ) : (
        <div style={{ overflowX:'auto' }}>
          <table style={S.table}>
            <thead>
              <tr style={S.thead}>
                <th style={S.th}>{t.result.pest}</th>
                <th style={S.th}>{t.result.symptom}</th>
                <th style={S.th}>{t.result.remedy}</th>
              </tr>
            </thead>
            <tbody>
              {pests.map((p, i) => (
                <tr key={i} style={{ background: i%2===0 ? '#fafaf9' : '#fff' }}>
                  <td style={{ ...S.td, fontWeight:600 }}>{p.name}</td>
                  <td style={S.td}>{p.symptom}</td>
                  <td style={{ ...S.td, color:'#166534', fontWeight:500 }}>{p.remedy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ── styles ─────────────────────────────────────────────────── */
const S = {
  page:         { background:'#f9f6f0', minHeight:'calc(100vh - 60px)', padding:'24px 16px' },
  wrap:         { maxWidth:1000, margin:'0 auto', display:'flex', flexDirection:'column', gap:20 },
  topBar:       { background:'linear-gradient(135deg,#14532d,#166534)', borderRadius:14, padding:'20px 24px', display:'flex', justifyContent:'space-between', alignItems:'flex-start', color:'#fff' },
  greeting:     { fontSize:20, fontWeight:700, marginBottom:4 },
  meta:         { fontSize:14, opacity:0.85 },
  backBtn:      { background:'rgba(255,255,255,0.15)', color:'#fff', border:'1px solid rgba(255,255,255,0.3)', borderRadius:8, padding:'8px 16px', fontSize:13, cursor:'pointer', whiteSpace:'nowrap' },
  heroCard:     { background:'linear-gradient(135deg,#14532d,#166534)', borderRadius:14, padding:'32px', textAlign:'center', color:'#fff' },
  heroLabel:    { fontSize:12, opacity:0.7, letterSpacing:1, textTransform:'uppercase', marginBottom:8 },
  heroName:     { fontSize:38, fontWeight:800, marginBottom:20 },
  heroStats:    { display:'flex', gap:32, justifyContent:'center', flexWrap:'wrap', marginBottom:16 },
  heroStat:     { textAlign:'center' },
  heroStatVal:  { fontSize:22, fontWeight:700 },
  heroStatLabel:{ fontSize:12, opacity:0.7, marginTop:2 },
  heroBadge:    { display:'inline-block', background:'rgba(255,255,255,0.2)', borderRadius:20, padding:'4px 14px', fontSize:13, fontWeight:600 },
  card:         { background:'#fff', borderRadius:14, padding:20, boxShadow:'0 2px 12px rgba(0,0,0,0.06)', border:'1px solid transparent' },
  cardTitle:    { fontSize:16, fontWeight:700, color:'#166534', marginBottom:14 },
  weatherRow:   { display:'flex', alignItems:'center', gap:16, flexWrap:'wrap' },
  weatherDesc:  { fontSize:14, color:'#374151', minWidth:100 },
  wStat:        { textAlign:'center', minWidth:72 },
  wIcon:        { fontSize:18 },
  wLabel:       { fontSize:11, color:'#6b7280', marginTop:2 },
  wVal:         { fontSize:15, fontWeight:700, color:'#0369a1' },
  soilMeta:     { display:'flex', gap:24, fontSize:14, color:'#374151', marginBottom:14, flexWrap:'wrap' },
  barRow:       { display:'flex', alignItems:'center', gap:10, marginBottom:10 },
  barLabel:     { width:180, fontSize:13, color:'#374151', flexShrink:0 },
  barBg:        { flex:1, height:10, background:'#e5e7eb', borderRadius:99, overflow:'hidden' },
  barFill:      { height:'100%', borderRadius:99, transition:'width 0.5s ease' },
  barVal:       { width:60, fontSize:13, fontWeight:700, textAlign:'right', flexShrink:0 },
  table:        { width:'100%', borderCollapse:'collapse', fontSize:13 },
  thead:        { background:'#14532d', color:'#fff' },
  th:           { padding:'10px 12px', textAlign:'left', fontWeight:600, whiteSpace:'nowrap' },
  td:           { padding:'9px 12px', verticalAlign:'top', borderBottom:'1px solid #f3f4f6' },
  badge:        { display:'inline-block', padding:'3px 8px', borderRadius:12, fontSize:11, fontWeight:600, whiteSpace:'nowrap' },
  fertWrap:     { display:'flex', gap:20, flexWrap:'wrap' },
  fertStatus:   { flex:1, minWidth:200 },
  fertRow:      { display:'flex', alignItems:'center', gap:10, padding:'8px 0', borderBottom:'1px solid #f3f4f6', flexWrap:'wrap' },
  fertNutrient: { fontWeight:600, minWidth:100, fontSize:14 },
  fertScore:    { color:'#6b7280', fontSize:13, flex:1 },
  fertStat:     { fontWeight:700, fontSize:13 },
  fertAmounts:  { display:'flex', gap:12, flexWrap:'wrap' },
  fertAmt:      { borderRadius:12, padding:'16px 20px', textAlign:'center', minWidth:110 },
  fertAmtLabel: { fontSize:12, color:'#57534e', marginBottom:4 },
  fertAmtVal:   { fontSize:24, fontWeight:800 },
  fertAmtSub:   { fontSize:11, color:'#78716c', marginTop:2 },
  planMeta:     { display:'flex', gap:20, fontSize:13, color:'#374151', marginBottom:14, flexWrap:'wrap' },
  riskAlert:    { background:'#fef3c7', border:'1px solid #fbbf24', borderRadius:8, padding:'10px 14px', fontSize:13, color:'#92400e', marginBottom:12 },
  noPest:       { color:'#16a34a', fontSize:14, padding:'8px 0' },
};
