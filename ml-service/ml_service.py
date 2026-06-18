"""
Smart Agri ML Service  –  port 5001
Flask micro-service. Trains RandomForest on startup.
Called by Node.js backend at /predict, /states, /districts, /weather.

PUT BOTH CSV FILES INSIDE:  ml-service/data/
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import pandas as pd, numpy as np, math, os
import requests as req
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split

app  = Flask(__name__)
CORS(app)

BASE        = os.path.dirname(os.path.abspath(__file__))
CROP_CSV    = os.path.join(BASE, "data", "CropDataset-Enhanced.csv")
PRICE_CSV   = os.path.join(BASE, "data",
              "Season_Price_Arrival_02-03-2026_10-13-11_AM.csv")
WEATHER_KEY = "cddf2a349084f19c4451ae5e9ed2429f"

_crop_df = None
_model   = None
_le      = LabelEncoder()
_sc      = StandardScaler()
_trained = False

# ── Season / soil knowledge ──────────────────────────────────
SEASON_CROPS = {
    "kharif": {"paddy","rice","cotton","bajra","jowar","maize","soybean",
               "groundnut","turmeric","sugarcane","red gram","moong","sesame",
               "sunflower","ragi","chillies","millets","arhar"},
    "rabi":   {"wheat","barley","gram","mustard","potato","onion","safflower",
               "toria","masur","urad","moong","red gram","pulses","bengal gram",
               "sunflower"},
    "zaid":   {"watermelon","muskmelon","cucumber","moong","urad","maize","sunflower"},
}
SOIL_CROPS = {
    "acidic":   {"paddy","potato","maize","ragi","sugarcane","turmeric","millets"},
    "neutral":  {"wheat","maize","pulses","red gram","gram","mustard","soybean",
                 "groundnut","sunflower","onion","chillies","turmeric","cotton",
                 "jowar","bajra","sugarcane","millets","paddy","sesame","moong",
                 "urad","arhar"},
    "alkaline": {"cotton","barley","jowar","bajra","sugarcane","wheat","mustard",
                 "safflower","millets"},
}
SKIP_WORDS = {
    "urban","minimal","flowers","fruits","greens","banana","coconut","mango",
    "cashew","grapes","pomegranate","orange","chikoo","sapota","tobacco",
    "vegetables","tapioca","litchi","coffee","pepper","arecanut","cardamom",
    "sericulture","mulberry","linseed",
}
ALIAS_MAP = {
    "rice":"paddy","tur":"red gram","arhar":"red gram","pigeon pea":"red gram",
    "sorghum":"jowar","pearl millet":"bajra","finger millet":"ragi",
    "soyabean":"soybean","soya":"soybean","dal":"pulses","chilli":"chillies",
    "tur (pigeon pea)":"red gram","bajra (pearl millet)":"bajra",
    "jowar (sorghum)":"jowar","ragi (finger millet)":"ragi",
}

# ── Prices (from Season CSV 2025-26) ─────────────────────────
PK = {  # kharif
    "paddy":2493.89,"bajra":2425.69,"jowar":4247.88,"maize":1648.22,
    "ragi":4188.19,"cotton":7350.65,"groundnut":5983.70,"sesame":10159.18,
    "soybean":4392.72,"sunflower":5595.35,"sugarcane":351.38,
    "red gram":7300.81,"turmeric":16000,"chillies":10000,"millets":4000,
    "arhar":7300.81,"niger":9244.98,
}
PR = {  # rabi
    "wheat":2497.13,"barley":2124.20,"mustard":6092.04,"gram":5727.15,
    "bengal gram":5727.15,"urad":6793.40,"moong":6925.59,"masur":6613.23,
    "safflower":6801.04,"sunflower":6038.13,"toria":5839.83,"pulses":5727.15,
}
MSP_TAB = {
    "paddy":2369,"bajra":2775,"jowar":3699,"maize":2400,"ragi":4886,
    "wheat":2425,"barley":1980,"cotton":7710,"groundnut":7263,
    "mustard":5950,"sesame":9846,"soybean":5328,"sunflower":7721,
    "sugarcane":285,"red gram":8000,"gram":5650,"urad":7800,
    "moong":8768,"masur":6700,"niger":9537,"safflower":5940,
}

def get_price(crop, season):
    if season == "kharif" and crop in PK: return PK[crop]
    if season == "rabi"   and crop in PR: return PR[crop]
    return float(MSP_TAB.get(crop, 2000))

# ── Crop knowledge base ──────────────────────────────────────
KB = {
    "paddy":     {"npk":(100,50,50),"cost":15000,"ymin":18,"ymax":28,
                  "sowing":"June-July (nursery; transplant after 25-30 days)",
                  "harvest":"October-November | 120-150 days","water":"High",
                  "phases":[{"days":"0-30","stage":"Nursery","action":"Apply 1/3 N basal, weed-free nursery"},
                             {"days":"30-60","stage":"Vegetative","action":"Apply 1/3 N at tillering, watch BLB"},
                             {"days":"60-90","stage":"Reproductive","action":"Apply 1/3 N at panicle, check stem borer"},
                             {"days":"90-120","stage":"Ripening","action":"Drain field 10 days before harvest"}],
                  "pests":[{"name":"Stem Borer","symptom":"Dead heart or white ear","remedy":"Chlorpyrifos 2.5 ml/L"},
                            {"name":"Leaf Blast","symptom":"Diamond-shaped lesions","remedy":"Tricyclazole 1 g/L"},
                            {"name":"BLB","symptom":"Yellow margins on leaves","remedy":"Copper oxychloride 3 g/L"}]},
    "cotton":    {"npk":(120,60,60),"cost":20000,"ymin":8,"ymax":15,
                  "sowing":"May-June","harvest":"October-February | 150-180 days","water":"Low-moderate",
                  "phases":[{"days":"0-30","stage":"Germination","action":"Apply basal NPK, ensure good drainage"},
                             {"days":"30-60","stage":"Vegetative","action":"1st N split, check aphids and jassids"},
                             {"days":"60-90","stage":"Flowering","action":"Critical irrigation, monitor bollworm"},
                             {"days":"90-150","stage":"Boll Dev","action":"2nd N split, spray pink bollworm if needed"}],
                  "pests":[{"name":"Pink Bollworm","symptom":"Rosette flower, damaged boll","remedy":"Profenofos 2 ml/L"},
                            {"name":"Jassid","symptom":"Leaf curl and yellowing","remedy":"Imidacloprid 0.5 ml/L"},
                            {"name":"Aphid","symptom":"Sticky honeydew on leaves","remedy":"Dimethoate 2 ml/L"}]},
    "maize":     {"npk":(120,60,40),"cost":10000,"ymin":20,"ymax":35,
                  "sowing":"June-July","harvest":"September-October | 90-110 days","water":"Moderate",
                  "phases":[{"days":"0-20","stage":"Germination","action":"Seed treatment, basal P+K"},
                             {"days":"20-40","stage":"Vegetative","action":"Apply half N, thin to 1 plant per hill"},
                             {"days":"40-65","stage":"Tasseling","action":"Apply remaining N, watch for Fall Armyworm"},
                             {"days":"65-100","stage":"Grain Fill","action":"Harvest at 30% grain moisture"}],
                  "pests":[{"name":"Fall Armyworm","symptom":"Ragged leaf with frass","remedy":"Spinetoram 0.5 ml/L"},
                            {"name":"Stem Borer","symptom":"Dead heart in seedling","remedy":"Chlorpyrifos 2.5 ml/L"}]},
    "soybean":   {"npk":(30,60,40),"cost":9000,"ymin":8,"ymax":14,
                  "sowing":"June-July","harvest":"September-October | 95-110 days","water":"Moderate",
                  "phases":[{"days":"0-14","stage":"Germination","action":"Rhizobium seed treatment, basal P+K"},
                             {"days":"14-35","stage":"Vegetative","action":"Watch girdle beetle, no excess N"},
                             {"days":"35-70","stage":"Flowering","action":"Boron spray 0.2%, check stem fly"},
                             {"days":"70-100","stage":"Maturity","action":"Stop irrigation, watch pod borer"}],
                  "pests":[{"name":"Pod Borer","symptom":"Damaged pods","remedy":"Quinalphos 2 ml/L"},
                            {"name":"Stem Fly","symptom":"Wilting seedlings, stem tunnel","remedy":"Triazophos 2 ml/L"}]},
    "turmeric":  {"npk":(60,50,120),"cost":25000,"ymin":80,"ymax":120,
                  "sowing":"April-May (rhizomes)","harvest":"January-March | 270-300 days","water":"Moderate-high",
                  "phases":[{"days":"0-45","stage":"Sprouting","action":"Treat rhizomes Dithane M45, FYM 20 t/ha"},
                             {"days":"45-120","stage":"Vegetative","action":"Apply N+K split, earthing up 60 days"},
                             {"days":"120-210","stage":"Rhizome Dev","action":"Mulch, check leaf blotch"},
                             {"days":"210-300","stage":"Maturity","action":"Harvest when leaves turn yellow"}],
                  "pests":[{"name":"Rhizome Rot","symptom":"Yellowing and collapse","remedy":"Carbendazim 1 g/L drench"},
                            {"name":"Leaf Blotch","symptom":"Brown spots yellow halo","remedy":"Mancozeb 2.5 g/L"}]},
    "red gram":  {"npk":(20,40,20),"cost":8000,"ymin":5,"ymax":10,
                  "sowing":"June-July","harvest":"January-March | 160-200 days","water":"Low, drought tolerant",
                  "phases":[{"days":"0-20","stage":"Germination","action":"Rhizobium inoculation, basal P+K"},
                             {"days":"20-60","stage":"Vegetative","action":"Watch pod fly, minimal N"},
                             {"days":"60-130","stage":"Flowering","action":"Monitor pod borer, foliar MgSO4"},
                             {"days":"130-200","stage":"Maturity","action":"Harvest when 80% pods brown"}],
                  "pests":[{"name":"Pod Borer","symptom":"Entry hole in pod","remedy":"Quinalphos 2 ml/L"},
                            {"name":"Fusarium Wilt","symptom":"Sudden wilting of plant","remedy":"Trichoderma seed treatment"}]},
    "groundnut": {"npk":(25,50,75),"cost":12000,"ymin":8,"ymax":14,
                  "sowing":"June-July","harvest":"October-November | 110-130 days","water":"Moderate",
                  "phases":[{"days":"0-20","stage":"Germination","action":"Thiram seed treatment, gypsum at pegging"},
                             {"days":"20-45","stage":"Vegetative","action":"Earth up 30 days, watch tikka disease"},
                             {"days":"45-80","stage":"Pegging","action":"Critical moisture, foliar gypsum"},
                             {"days":"80-120","stage":"Maturity","action":"Harvest at leaf yellowing"}],
                  "pests":[{"name":"Tikka","symptom":"Brown spots on leaves","remedy":"Mancozeb 2.5 g/L"},
                            {"name":"Thrips","symptom":"Silvery curled leaves","remedy":"Imidacloprid 0.3 ml/L"}]},
    "chillies":  {"npk":(100,60,60),"cost":18000,"ymin":20,"ymax":35,
                  "sowing":"June-July (transplant after 4-5 weeks)","harvest":"October-January | 120-150 days","water":"Moderate",
                  "phases":[{"days":"0-30","stage":"Nursery","action":"Raised beds, drip irrigation if possible"},
                             {"days":"30-60","stage":"Transplanting","action":"Apply basal NPK at transplanting"},
                             {"days":"60-90","stage":"Flowering","action":"Apply K, watch for thrips and mites"},
                             {"days":"90-150","stage":"Harvesting","action":"Harvest every 7-10 days, apply Ca-B"}],
                  "pests":[{"name":"Thrips","symptom":"Silvery discolouration","remedy":"Fipronil 2 ml/L"},
                            {"name":"Mites","symptom":"Leaf curl and bronze sheen","remedy":"Abamectin 1 ml/L"},
                            {"name":"Anthracnose","symptom":"Sunken dark spots on fruit","remedy":"Carbendazim 1 g/L"}]},
    "jowar":     {"npk":(80,40,40),"cost":7000,"ymin":8,"ymax":14,
                  "sowing":"June-July","harvest":"September-October | 100-120 days","water":"Low",
                  "phases":[{"days":"0-20","stage":"Germination","action":"Thin to 15 cm spacing, basal NPK"},
                             {"days":"20-50","stage":"Vegetative","action":"Top-dress N, check shoot fly"},
                             {"days":"50-90","stage":"Earhead","action":"Watch earhead midge, apply K"},
                             {"days":"90-120","stage":"Grain Fill","action":"Harvest at physiological maturity"}],
                  "pests":[{"name":"Shoot Fly","symptom":"Dead heart in seedling","remedy":"Imidacloprid 5 g/kg seed"},
                            {"name":"Midge","symptom":"Chalky pinhead grains","remedy":"Malathion 2 ml/L"}]},
    "bajra":     {"npk":(80,40,40),"cost":7000,"ymin":8,"ymax":15,
                  "sowing":"June-July","harvest":"September-October | 75-90 days","water":"Low-moderate",
                  "phases":[{"days":"0-15","stage":"Germination","action":"Thin at 15 days, seed rate 4 kg/ha"},
                             {"days":"15-40","stage":"Vegetative","action":"Top-dress N at 3-4 leaf stage"},
                             {"days":"40-65","stage":"Earhead","action":"Watch downy mildew, apply K"},
                             {"days":"65-85","stage":"Grain Fill","action":"Harvest at hard dough stage"}],
                  "pests":[{"name":"Downy Mildew","symptom":"Green ear, stunted plant","remedy":"Metalaxyl 1 g/L"},
                            {"name":"Shoot Fly","symptom":"Dead heart in seedling","remedy":"Carbofuran 3G in soil"}]},
    "sugarcane": {"npk":(250,60,120),"cost":35000,"ymin":300,"ymax":500,
                  "sowing":"February-March (ratoon: Oct-Nov)","harvest":"10-12 months","water":"Very high",
                  "phases":[{"days":"0-35","stage":"Germination","action":"Plant sets 25 cm deep, FYM 20 t/ha"},
                             {"days":"35-120","stage":"Tillering","action":"Earthing up 45 days, N split"},
                             {"days":"120-240","stage":"Grand Growth","action":"Monthly irrigation, off-barring"},
                             {"days":"240-360","stage":"Ripening","action":"Stop N 60 days before harvest"}],
                  "pests":[{"name":"Pyrilla","symptom":"Hoppers on leaves","remedy":"Malathion 2 ml/L"},
                            {"name":"Top Borer","symptom":"Dead heart or deadening","remedy":"Chlorpyrifos 5 ml/L"}]},
    "millets":   {"npk":(60,30,30),"cost":6000,"ymin":8,"ymax":14,
                  "sowing":"June-July","harvest":"September-October | 90-110 days","water":"Low",
                  "phases":[{"days":"0-15","stage":"Germination","action":"Thin at 2-3 leaf stage"},
                             {"days":"15-45","stage":"Vegetative","action":"Apply N at tillering, weed control"},
                             {"days":"45-75","stage":"Earhead","action":"Blast-susceptible stage, apply fungicide"},
                             {"days":"75-100","stage":"Grain Fill","action":"Harvest at physiological maturity"}],
                  "pests":[{"name":"Blast","symptom":"Grey diamond lesions","remedy":"Tricyclazole 1 g/L"},
                            {"name":"Aphid","symptom":"Colony on stem and leaves","remedy":"Dimethoate 2 ml/L"}]},
    "ragi":      {"npk":(60,30,30),"cost":6000,"ymin":8,"ymax":14,
                  "sowing":"June-July","harvest":"September-October | 90-110 days","water":"Low",
                  "phases":[{"days":"0-15","stage":"Germination","action":"Nursery bed, thin after 15 days"},
                             {"days":"15-45","stage":"Vegetative","action":"Apply N at tillering, weed control"},
                             {"days":"45-75","stage":"Earhead","action":"Watch for blast, apply fungicide"},
                             {"days":"75-100","stage":"Grain Fill","action":"Harvest at physiological maturity"}],
                  "pests":[{"name":"Blast","symptom":"Grey lesions on leaves","remedy":"Tricyclazole 1 g/L"},
                            {"name":"Aphid","symptom":"Colony on leaves","remedy":"Dimethoate 2 ml/L"}]},
    "wheat":     {"npk":(120,60,40),"cost":12000,"ymin":15,"ymax":25,
                  "sowing":"October-November","harvest":"March-April | 105-120 days","water":"Moderate",
                  "phases":[{"days":"0-21","stage":"Germination","action":"First irrigation at 21 days (CRI stage)"},
                             {"days":"21-45","stage":"Tillering","action":"Apply N top-dress, check yellow rust"},
                             {"days":"45-75","stage":"Jointing","action":"Apply K, monitor aphids"},
                             {"days":"75-120","stage":"Grain Fill","action":"Foliar urea 2%, harvest at wax maturity"}],
                  "pests":[{"name":"Yellow Rust","symptom":"Yellow stripes on leaves","remedy":"Propiconazole 1 ml/L"},
                            {"name":"Aphid","symptom":"Colony on ear and leaves","remedy":"Dimethoate 2 ml/L"},
                            {"name":"Loose Smut","symptom":"Black powder ear head","remedy":"Carboxin 2 g/kg seed"}]},
    "mustard":   {"npk":(80,40,40),"cost":8000,"ymin":6,"ymax":10,
                  "sowing":"October-November","harvest":"February-March | 110-130 days","water":"Low",
                  "phases":[{"days":"0-20","stage":"Germination","action":"Thin at 20 days, basal S as gypsum"},
                             {"days":"20-45","stage":"Rosette","action":"Top-dress N, watch aphids"},
                             {"days":"45-80","stage":"Flowering","action":"Critical irrigation, spray B 0.2%"},
                             {"days":"80-120","stage":"Maturity","action":"Harvest when 75% pods turn yellow"}],
                  "pests":[{"name":"Aphid","symptom":"Colony on flower and pod","remedy":"Imidacloprid 0.3 ml/L"},
                            {"name":"White Rust","symptom":"White pustules on leaves","remedy":"Metalaxyl 1 g/L"}]},
    "gram":      {"npk":(20,40,20),"cost":7000,"ymin":6,"ymax":12,
                  "sowing":"October-November","harvest":"February-March | 100-120 days","water":"Low",
                  "phases":[{"days":"0-20","stage":"Germination","action":"Rhizobium inoculation, basal P"},
                             {"days":"20-50","stage":"Vegetative","action":"Weed control, minimal N"},
                             {"days":"50-90","stage":"Flowering","action":"Irrigation at flowering, pod borer watch"},
                             {"days":"90-120","stage":"Maturity","action":"Harvest when leaves dry"}],
                  "pests":[{"name":"Pod Borer","symptom":"Larvae inside pod","remedy":"Quinalphos 2 ml/L"},
                            {"name":"Wilt","symptom":"Plant wilts without yellowing","remedy":"Trichoderma soil treatment"}]},
    "barley":    {"npk":(60,30,20),"cost":8000,"ymin":12,"ymax":22,
                  "sowing":"October-November","harvest":"March-April | 100-120 days","water":"Low",
                  "phases":[{"days":"0-25","stage":"Germination","action":"Seed treat with Thiram, basal NPK"},
                             {"days":"25-55","stage":"Tillering","action":"Top-dress N, irrigate at CRI"},
                             {"days":"55-90","stage":"Ear Emergence","action":"Watch loose smut, monitor aphids"},
                             {"days":"90-120","stage":"Grain Fill","action":"Harvest at wax maturity"}],
                  "pests":[{"name":"Powdery Mildew","symptom":"White powder on leaves","remedy":"Carbendazim 1 g/L"},
                            {"name":"Loose Smut","symptom":"Black earhead","remedy":"Carboxin 2 g/kg seed"}]},
    "pulses":    {"npk":(20,40,20),"cost":7000,"ymin":5,"ymax":10,
                  "sowing":"October-November","harvest":"February-March | 100-120 days","water":"Low",
                  "phases":[{"days":"0-20","stage":"Germination","action":"Rhizobium seed treatment, basal P+K"},
                             {"days":"20-50","stage":"Vegetative","action":"Weed control, watch aphids"},
                             {"days":"50-90","stage":"Flowering","action":"Pod borer watch, apply K"},
                             {"days":"90-120","stage":"Maturity","action":"Harvest when 75% pods brown"}],
                  "pests":[{"name":"Pod Borer","symptom":"Boreholes in pod","remedy":"Quinalphos 2 ml/L"},
                            {"name":"Aphid","symptom":"Colony on shoot tips","remedy":"Imidacloprid 0.3 ml/L"}]},
    "sunflower": {"npk":(90,60,60),"cost":9000,"ymin":5,"ymax":9,
                  "sowing":"June-July (also Rabi: Oct-Nov)","harvest":"90-100 days","water":"Moderate",
                  "phases":[{"days":"0-15","stage":"Germination","action":"Seed treatment, basal NPK"},
                             {"days":"15-40","stage":"Vegetative","action":"Apply N split, thin to 60x30 cm"},
                             {"days":"40-70","stage":"Flowering","action":"Critical irrigation, B+S foliar spray"},
                             {"days":"70-95","stage":"Seed Fill","action":"Watch head rot, harvest at 80% dry"}],
                  "pests":[{"name":"Head Borer","symptom":"Larvae in head","remedy":"Quinalphos 2 ml/L"},
                            {"name":"Alternaria","symptom":"Brown spots on leaves","remedy":"Mancozeb 2.5 g/L"}]},
    "moong":     {"npk":(20,40,20),"cost":7000,"ymin":4,"ymax":8,
                  "sowing":"October-November (also Zaid: March)","harvest":"January-February | 60-75 days","water":"Low",
                  "phases":[{"days":"0-10","stage":"Germination","action":"Rhizobium treatment, basal P+K"},
                             {"days":"10-30","stage":"Vegetative","action":"Watch aphids, weed control"},
                             {"days":"30-55","stage":"Flowering","action":"Pod borer watch, minimal irrigation"},
                             {"days":"55-75","stage":"Maturity","action":"Harvest in stages as pods mature"}],
                  "pests":[{"name":"Pod Borer","symptom":"Entry holes in pods","remedy":"Quinalphos 2 ml/L"},
                            {"name":"Yellow Mosaic","symptom":"Yellow patches on leaves","remedy":"Control whitefly with Imidacloprid"}]},
    "urad":      {"npk":(20,40,20),"cost":7000,"ymin":4,"ymax":7,
                  "sowing":"October-November","harvest":"January-February | 65-75 days","water":"Low",
                  "phases":[{"days":"0-10","stage":"Germination","action":"Rhizobium treatment, basal P+K"},
                             {"days":"10-30","stage":"Vegetative","action":"Weed control, watch aphids"},
                             {"days":"30-55","stage":"Flowering","action":"Pod borer monitoring"},
                             {"days":"55-75","stage":"Maturity","action":"Harvest when 80% pods mature"}],
                  "pests":[{"name":"Pod Borer","symptom":"Holes in pods","remedy":"Quinalphos 2 ml/L"},
                            {"name":"Yellow Mosaic","symptom":"Yellow patches","remedy":"Control whitefly Imidacloprid"}]},
}
DEFAULT_KB = {
    "npk":(80,40,40),"cost":10000,"ymin":8,"ymax":15,
    "sowing":"Season based","harvest":"90-120 days","water":"Moderate",
    "phases":[{"days":"0-30","stage":"Establishment","action":"Apply basal NPK, ensure good germination"},
              {"days":"30-60","stage":"Vegetative","action":"Top-dress N, monitor for pests"},
              {"days":"60-90","stage":"Reproductive","action":"Ensure adequate K, reduce irrigation"},
              {"days":"90-120","stage":"Maturity","action":"Harvest at physiological maturity"}],
    "pests":[],
}

# ── Data loading + ML training ───────────────────────────────
def _pct(v):
    try: return float(str(v).replace('%','').strip())
    except: return 0.0

def _norm(raw):
    c = raw.split('(')[0].strip().lower()
    return ALIAS_MAP.get(c, c)

def _soil(ph):
    if ph < 6.5: return "acidic"
    if ph > 7.5: return "alkaline"
    return "neutral"

def _ns(s):
    if s < 30: return "Low"
    if s < 60: return "Medium"
    return "High"

def _fs(avail, rec):
    pct = (avail/rec*100) if rec else 100
    if pct < 40: return "Severely Deficient"
    if pct < 70: return "Moderately Deficient"
    if pct < 100: return "Slightly Low"
    return "Adequate"

def load_and_train():
    global _crop_df, _model, _trained
    df = pd.read_csv(CROP_CSV)
    for c in ['Nitrogen - High','Nitrogen - Medium','Nitrogen - Low',
              'Phosphorous - High','Phosphorous - Medium','Phosphorous - Low',
              'Potassium - High','Potassium - Medium','Potassium - Low',
              'pH - Acidic','pH - Neutral','pH - Alkaline']:
        df[c] = df[c].apply(_pct)

    df['N']  = df['Nitrogen - High']*0.80 + df['Nitrogen - Medium']*0.50 + df['Nitrogen - Low']*0.20
    df['P']  = df['Phosphorous - High']*0.80 + df['Phosphorous - Medium']*0.50 + df['Phosphorous - Low']*0.20
    df['K']  = df['Potassium - High']*0.80 + df['Potassium - Medium']*0.50 + df['Potassium - Low']*0.20
    df['ph'] = df['pH - Acidic']/100*5.5 + df['pH - Neutral']/100*7.0 + df['pH - Alkaline']/100*8.5
    df[['N','P','K','ph']] = df[['N','P','K','ph']].fillna(df[['N','P','K','ph']].mean())
    df['District']   = df['Address'].apply(lambda x: str(x).split(',')[0].strip().lower())
    df['State']      = df['Region'].fillna('').str.strip()
    df['crops_list'] = df['Crop'].apply(
        lambda x: [c.strip().lower() for c in str(x).split(',') if c.strip()])
    _crop_df = df

    records = []
    for _, row in df.iterrows():
        for raw in row['crops_list']:
            c = _norm(raw)
            if not any(w in c for w in SKIP_WORDS):
                records.append({'N':row['N'],'P':row['P'],'K':row['K'],'ph':row['ph'],'crop':c})

    tdf = pd.DataFrame(records).dropna()
    vc  = tdf['crop'].value_counts()
    tdf = tdf[tdf['crop'].isin(vc[vc >= 2].index)]

    X = _sc.fit_transform(tdf[['N','P','K','ph']].values)
    y = _le.fit_transform(tdf['crop'].values)
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=42)
    _model = RandomForestClassifier(n_estimators=500, random_state=42, n_jobs=-1)
    _model.fit(X_tr, y_tr)
    _trained = True
    print(f"[ML] trained | acc={_model.score(X_te,y_te):.1%} | classes={len(_le.classes_)}")

# ── Predict ──────────────────────────────────────────────────
def predict_crops(district, season, soil_override, acres):
    if not _trained:
        return {"error": "Model not ready"}

    rows = _crop_df[_crop_df['District'].str.lower().str.contains(
        district.strip().lower(), na=False)]
    if rows.empty:
        return {"error": f"District '{district}' not found in dataset"}

    loc = rows.iloc[0]
    N, P, K, ph = float(loc['N']), float(loc['P']), float(loc['K']), float(loc['ph'])
    soil = (soil_override.lower()
            if soil_override in ('acidic','neutral','alkaline') else _soil(ph))

    local = {_norm(r) for r in loc['crops_list']
             if not any(w in _norm(r) for w in SKIP_WORDS)}

    probs  = _model.predict_proba(_sc.transform([[N,P,K,ph]]))[0]
    ml_map = {_le.inverse_transform([i])[0]: float(p) for i,p in enumerate(probs)}

    season_set = SEASON_CROPS.get(season, set())
    soil_set   = SOIL_CROPS.get(soil, set())

    results = []
    for crop in (local | set(ml_map.keys())):
        if any(w in crop for w in SKIP_WORDS) or crop not in season_set:
            continue
        in_local = crop in local
        in_soil  = crop in soil_set
        priority = int(in_local)*4 + int(in_soil)*2 + ml_map.get(crop,0)*10
        price    = get_price(crop, season)
        kb       = KB.get(crop, DEFAULT_KB)
        y_min    = kb['ymin'] * acres
        y_max    = kb['ymax'] * acres
        cost     = kb['cost'] * acres
        profit   = int((y_min + y_max) / 2 * price - cost)
        results.append({
            "crop":        crop,
            "match":       ("Local + Season" if in_local else
                            "Season + Soil"  if in_soil  else "Season Match"),
            "in_local":    in_local, "in_season": True, "in_soil": in_soil,
            "priority":    round(priority,4),
            "price_q":     round(price,2), "price_src": "MSP / Market 2025-26",
            "yield_min":   round(y_min,1), "yield_max": round(y_max,1),
            "revenue_min": int(y_min*price), "revenue_max": int(y_max*price),
            "input_cost":  int(cost), "profit_avg": profit,
        })

    results.sort(key=lambda x: x['priority'], reverse=True)
    top = results[:8]
    if not top:
        return {"error": "No suitable crops found for this location and season"}

    best = top[0]['crop']
    kb   = KB.get(best, DEFAULT_KB)
    rn, rp, rk = kb['npk']
    ha   = acres * 0.4047
    an, ap, ak = N*0.80, P*0.40, K*0.60

    return {
        "district": loc['Address'].split(',')[0].strip(), "state": loc['State'],
        "season": season, "acres": acres,
        "soil": {"type":soil,"ph":round(ph,2),
                 "N":round(N,1),"N_status":_ns(N),
                 "P":round(P,1),"P_status":_ns(P),
                 "K":round(K,1),"K_status":_ns(K)},
        "recommendations": top, "best_crop": best,
        "fertilizer": {
            "crop": best, "rec_N": rn, "rec_P": rp, "rec_K": rk,
            "N_status": _fs(an,rn), "P_status": _fs(ap,rp), "K_status": _fs(ak,rk),
            "urea_kg": round(max(0,rn-an)*ha/0.46,1),
            "dap_kg":  round(max(0,rp-ap)*ha/0.46,1),
            "mop_kg":  round(max(0,rk-ak)*ha/0.60,1),
            "note": f"For {acres} acre(s) / {round(ha,2)} ha",
        },
        "crop_plan": {"crop":best,"sowing":kb['sowing'],"harvest":kb['harvest'],
                      "water":kb['water'],"phases":kb['phases']},
        "pests": kb.get('pests',[]),
    }

# ── Flask routes ─────────────────────────────────────────────
@app.route('/health')
def health():
    return jsonify({"status":"ok","trained":_trained})

@app.route('/states')
def states():
    if _crop_df is None: return jsonify({"states":[]})
    return jsonify({"states": sorted(_crop_df['State'].dropna().unique().tolist())})

@app.route('/districts')
def districts():
    if _crop_df is None: return jsonify({"districts":[]})
    state = request.args.get('state','')
    df = _crop_df if not state else _crop_df[_crop_df['State'].str.lower()==state.lower()]
    return jsonify({"districts": sorted(df['District'].str.title().unique().tolist())})

@app.route('/predict', methods=['POST'])
def predict_route():
    body     = request.get_json(force=True)
    district = body.get('district','').strip()
    season   = body.get('season','kharif').strip().lower()
    soil     = body.get('soilType','neutral').strip()
    acres    = float(body.get('acres', 1.0))
    if not district:
        return jsonify({"error":"district is required"}), 400
    if season not in ('kharif','rabi','zaid'):
        return jsonify({"error":"season must be kharif, rabi, or zaid"}), 400
    result = predict_crops(district, season, soil, acres)
    return (jsonify(result), 404) if 'error' in result else jsonify(result)

@app.route('/weather')
def weather():
    city = request.args.get('city','Hyderabad')
    try:
        r = req.get(
            f"http://api.openweathermap.org/data/2.5/weather"
            f"?q={city},IN&appid={WEATHER_KEY}&units=metric", timeout=5).json()
        if r.get('cod') != 200: raise ValueError(r.get('message'))
        return jsonify({"temp":round(r['main']['temp'],1),"humidity":r['main']['humidity'],
                        "rain_1h":r.get('rain',{}).get('1h',0.0),
                        "description":r['weather'][0]['description'].title(),
                        "icon":r['weather'][0]['icon'],"city":r['name'],
                        "feels_like":round(r['main']['feels_like'],1),
                        "wind_speed":r.get('wind',{}).get('speed',0)})
    except Exception:
        return jsonify({"temp":30,"humidity":65,"rain_1h":0,"description":"Data unavailable",
                        "icon":"01d","city":city,"feels_like":30,"wind_speed":0})

# ── Boot ─────────────────────────────────────────────────────
load_and_train()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=False)
