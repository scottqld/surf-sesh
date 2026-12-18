const CACHE_TTL = 1800; // 30 minutes in seconds

// ─── BREAKS (mirrors index.html — keep in sync) ───────────────────────────────
const BREAKS = [
  {
    name: 'The Groyne', region: 'Noosa National Park', exposure: 0.50, maxScore: 9, sizeCap: 8, bankPenalty: 0,
    tide: { ideal: 'mid-high', avoid: 'low' },
    ideal:      { swellDirs: ['NE','ENE','E'],       windDirs: ['S','SSW','SW','WSW'],           periodMin: 8  },
    acceptable: { swellDirs: ['NNE','ESE','SE'],     windDirs: ['W','SSE','SE','WNW'],                 periodMin: 6  },
    avoid:      { swellDirs: ['N','NW','S'],         windDirs: ['NNW','N','NNE','NE','ENE','E','ESE','NW'], windPenalty: 2 },
  },
  {
    name: 'First Point', region: 'Noosa National Park', exposure: 0.55, pointBreak: true,
    tide: { ideal: 'low-mid', avoid: 'high' },
    ideal:      { swellDirs: ['ENE','E','NE'],       windDirs: ['S','SSW','SW'],                 periodMin: 10 },
    acceptable: { swellDirs: ['ESE','NNE','SE'],     windDirs: ['SSE','SE','WSW','W','WNW'],           periodMin: 8  },
    avoid:      { swellDirs: ['N','NW','S'],         windDirs: ['NNW','N','NNE','NE','ENE','E','ESE','NW'], windPenalty: 3 },
  },
  {
    name: 'Nationals', region: 'Noosa National Park', exposure: 0.58, pointBreak: true,
    tide: { ideal: 'low-mid', avoid: 'high' },
    ideal:      { swellDirs: ['ENE','E','NE'],       windDirs: ['SE','SSE','S'],                 periodMin: 10 },
    acceptable: { swellDirs: ['ESE','NNE','SE'],     windDirs: ['SSW','SW','ESE','WSW'],               periodMin: 8  },
    avoid:      { swellDirs: ['N','NW','S'],         windDirs: ['NNW','N','NNE','NE','ENE','E','W','WNW','NW'], windPenalty: 2 },
  },
  {
    name: 'Tea Tree', region: 'Noosa National Park', exposure: 0.55, pointBreak: true,
    tide: { ideal: 'low-mid', avoid: 'high' },
    ideal:      { swellDirs: ['ENE','E','NE'],       windDirs: ['SE','SSE','S'],                 periodMin: 10 },
    acceptable: { swellDirs: ['ESE','NNE','SE'],     windDirs: ['SSW','SW','ESE','WSW'],               periodMin: 8  },
    avoid:      { swellDirs: ['N','NW','S'],         windDirs: ['NNW','N','NNE','NE','ENE','E','W','WNW','NW'], windPenalty: 2 },
  },
  {
    name: 'Granite Bay', region: 'Noosa National Park', exposure: 0.65, pointBreak: true,
    tide: { ideal: 'low-mid', avoid: 'high' },
    ideal:      { swellDirs: ['ENE','E','NE','NNE'], windDirs: ['S','SSE','SE','SSW'],           periodMin: 9  },
    acceptable: { swellDirs: ['ESE','N','NNW','SE'], windDirs: ['SW','W','ESE','WSW','WNW'],                 periodMin: 7  },
    avoid:      { swellDirs: ['S','NW'],             windDirs: ['NNW','N','NNE','NE','ENE','E','NW'],       windPenalty: 2 },
  },
  {
    name: 'Sunshine Beach', region: 'Sunshine Beach', exposure: 0.90, sizeCap: 9, benefitsFromPeriod: true,
    tide: { ideal: 'mid-high', avoid: 'low' },
    ideal:      { swellDirs: ['E','ESE','ENE'],      windDirs: ['W','WSW','WNW','SW'],           periodMin: 8  },
    acceptable: { swellDirs: ['SE','NE'],            windDirs: ['NW','SSW'],                     periodMin: 6  },
    avoid:      { swellDirs: ['N','NW','S','SW'],   windDirs: ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','NNW'], windPenalty: 3 },
  },
  {
    name: 'Castaways Beach', region: 'Castaways Beach', exposure: 0.88, sizeCap: 9, benefitsFromPeriod: true,
    tide: { ideal: 'mid-high', avoid: 'low' },
    ideal:      { swellDirs: ['E','ESE','ENE'],      windDirs: ['W','WSW','WNW','SW'],           periodMin: 8  },
    acceptable: { swellDirs: ['SE','NE'],            windDirs: ['NW','SSW'],                     periodMin: 6  },
    avoid:      { swellDirs: ['N','NW','S','SW'],   windDirs: ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','NNW'], windPenalty: 3 },
  },
  {
    name: 'Double Island', region: 'Double Island', exposure: 0.42, pointBreak: true,
    tide: { ideal: 'low-mid', avoid: 'high' },
    ideal:      { swellDirs: ['ENE','E','NE'],       windDirs: ['W','WSW','SW','SSW'],           periodMin: 10 },
    acceptable: { swellDirs: ['ESE','NNE','SE'],     windDirs: ['NW','WNW','S','SSE'],                 periodMin: 8  },
    avoid:      { swellDirs: ['N','NW','S'],         windDirs: ['N','NNE','NE','ENE','E','ESE','SE','NNW'], windPenalty: 2 },
  },
];

// ─── SCORING (mirrors index.html) ────────────────────────────────────────────
const COMPASS = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
// 16-point → 8-point sector, for the wind-direction alert criterion
const DIR8 = { N:'N',NNE:'NE',NE:'NE',ENE:'E',E:'E',ESE:'E',SE:'SE',SSE:'SE',S:'S',SSW:'SW',SW:'SW',WSW:'W',W:'W',WNW:'W',NW:'NW',NNW:'N' };
function degToCompass(deg) { return COMPASS[Math.round(deg / 22.5) % 16] ?? null; }
function dirDistance(a, b) {
  const ia = COMPASS.indexOf(a), ib = COMPASS.indexOf(b);
  if (ia < 0 || ib < 0) return 99;
  const d = Math.abs(ia - ib);
  return Math.min(d, COMPASS.length - d);
}
function scoreFactor(dir, ideal, acceptable, avoid, pts) {
  if (!dir) return Math.round(pts * 0.5);
  if (ideal.includes(dir)) return pts;
  if (acceptable.includes(dir)) return Math.round(pts * 0.5);
  if (avoid.length && avoid.includes(dir)) return 0;
  const dist = Math.min(...ideal.map(d => dirDistance(dir, d)));
  return dist <= 1 ? Math.round(pts * 0.75) : Math.round(pts * 0.25);
}
function scoreTide(tide, breakTide) {
  if (!tide || !breakTide || breakTide.ideal === 'all') return 0;
  const h = tide.current, isLow = h < 0.5, isMid = h >= 0.5 && h < 1.2, isHigh = h >= 1.2;
  if (breakTide.ideal === 'low-mid') return (isLow || isMid) ? 1 : (breakTide.avoid === 'high' && isHigh) ? -1 : 0;
  if (breakTide.ideal === 'mid-high') return (isMid || isHigh) ? 1 : (breakTide.avoid === 'low' && isLow) ? -1 : 0;
  return 0;
}
function shortDir(text) {
  const map = {
    'north-northeasterly':'NNE','north-northwesterly':'NNW','south-southeasterly':'SSE','south-southwesterly':'SSW',
    'east-northeasterly':'ENE','east-southeasterly':'ESE','west-northwesterly':'WNW','west-southwesterly':'WSW',
    'northeasterly':'NE','northwesterly':'NW','southeasterly':'SE','southwesterly':'SW',
    'northerly':'N','southerly':'S','easterly':'E','westerly':'W',
    'north-northeast':'NNE','north-northwest':'NNW','south-southeast':'SSE','south-southwest':'SSW',
    'northeast':'NE','northwest':'NW','southeast':'SE','southwest':'SW',
    'north':'N','south':'S','east':'E','west':'W',
  };
  text = (text||'').replace(/\bmetres\b/gi,'m')
    .replace(/(\d+)\s*to\s*(\d+)\s*knots?/gi, (_,a,b) => `${Math.round(a*1.852)}-${Math.round(b*1.852)} km/h`)
    .replace(/(\d+)\s*knots?/gi, (_,k) => `${Math.round(k*1.852)} km/h`);
  return text.replace(/\b(north-northeasterly|north-northwesterly|south-southeasterly|south-southwesterly|east-northeasterly|east-southeasterly|west-northwesterly|west-southwesterly|northeasterly|northwesterly|southeasterly|southwesterly|northerly|southerly|easterly|westerly|north-northeast|north-northwest|south-southeast|south-southwest|northeast|northwest|southeast|southwest|north|south|east|west)\b/gi,
    m => map[m.toLowerCase()] || m);
}
function extractDir(text) {
  const dirs = ['NNE','NNW','SSE','SSW','ENE','ESE','WNW','WSW','NE','NW','SE','SW','N','S','E','W'];
  const s = shortDir(text);
  for (const d of dirs) if (s.startsWith(d+' ')||s.includes(' '+d+' ')||s===d) return d;
  return null;
}
function extractHeight(text) {
  if (!text) return null;
  const t = text.replace(/(?:with|and)\s+(?:moderate\s+)?cross[\s-]?swell[^.]*\.?/gi,'');
  const m = t.match(/(\d+\.?\d*)\s*(?:to|-)\s*(\d+\.?\d*)\s*m/i)||t.match(/around\s+(\d+\.?\d*)\s*m/i)||t.match(/(\d+\.?\d*)\s*m/i);
  if (!m) return null;
  return m[2] !== undefined ? (parseFloat(m[1])+parseFloat(m[2]))/2 : parseFloat(m[1]);
}
function extractWindSpeedKts(text) {
  const s = shortDir(text);
  const r = s.match(/(\d+)[–-](\d+)\s*km\/h/);
  if (r) return ((parseInt(r[1])+parseInt(r[2]))/2)/1.852;
  const s2 = s.match(/(\d+)\s*km\/h/);
  if (s2) return parseInt(s2[1])/1.852;
  return null;
}
function scoreBreak(br, fc, offset = 0) {
  if (!fc?.forecasts?.length) return 0;
  const cur = fc.forecasts[0];
  const swellText = shortDir(cur.swell||''), windText = shortDir(cur.winds||'');
  const swellDir = fc._swellDir ?? extractDir(swellText);
  const swellH   = extractHeight(swellText);
  let windDir  = extractDir(windText);
  const period   = fc._period ?? null;
  const tide     = fc._tide   ?? null;
  let windKts  = extractWindSpeedKts(cur.winds||'');
  // Prefer the live coastal AWS observation over BOM's all-day forecast text
  // (mirrors index.html scoreBreak isCurrent behaviour — keep in sync)
  if (fc._obsWindDir) {
    windDir = fc._obsWindDir;
    if (fc._obsWindKmh != null) windKts = fc._obsWindKmh / 1.852;
  }

  let scoringH = swellH;
  if (swellH !== null && br.exposure) {
    let dm = 1.0;
    if (swellDir) {
      if (br.ideal.swellDirs.includes(swellDir)) dm = 1.0;
      else if (br.acceptable.swellDirs.includes(swellDir)) dm = 0.8;
      else { const md = Math.min(...br.ideal.swellDirs.map(d => dirDistance(swellDir,d))); dm = md<=2?0.6:0.4; }
    }
    scoringH = swellH * br.exposure * dm;
  }

  const swellPts = scoreFactor(swellDir, br.ideal.swellDirs, br.acceptable.swellDirs, br.avoid.swellDirs||[], 3);
  const windPts  = scoreFactor(windDir,  br.ideal.windDirs,  br.acceptable.windDirs,  br.avoid.windDirs||[],  3);
  let windPenalty = (windDir && (br.avoid.windDirs||[]).includes(windDir) && br.avoid.windPenalty) ? br.avoid.windPenalty : 0;
  // Light onshore barely hurts surface quality — scale the penalty by speed (mirrors index.html)
  if (windPenalty > 0 && windKts !== null) {
    const kmh = windKts * 1.852;
    if (kmh < 8) windPenalty = 0;
    else if (kmh < 12) windPenalty = Math.ceil(windPenalty / 2);
  }
  const windIsIdeal = windDir && br.ideal.windDirs.includes(windDir);
  let windSpeedPenalty = 0;
  if (!windIsIdeal && windKts !== null) windSpeedPenalty = windKts > 30 ? 2 : windKts > 20 ? 1 : 0;
  const crossPenalty = /cross.?swell|moderate cross|secondary swell|confused/i.test(cur.swell||'') ? 1 : 0;
  let periodPts = 0;
  if (period !== null) periodPts = period >= br.ideal.periodMin ? 1 : period >= (br.acceptable.periodMin||0) ? 0.5 : 0;
  const tidePts = scoreTide(tide, br.tide);
  const raw = swellPts + windPts + periodPts + tidePts - windPenalty - windSpeedPenalty - crossPenalty - (br.bankPenalty||0);

  let sizeCap = 10;
  if (scoringH !== null) {
    if (scoringH < 0.3) sizeCap=2; else if (scoringH < 0.45) sizeCap=4; else if (scoringH < 0.6) sizeCap=5;
    else if (scoringH < 0.75) sizeCap=6; else if (scoringH < 0.9) sizeCap=7; else if (scoringH < 1.2) sizeCap=8;
    else if (scoringH < 1.6) sizeCap=9;
  }
  if (br.sizeCap !== undefined) sizeCap = Math.min(sizeCap, br.sizeCap);
  // offset = per-subscriber calibration from their logged sessions (bounded upstream)
  return Math.min(Math.max(0, Math.round(raw + offset)), sizeCap, br.maxScore ?? 10);
}

// Clamp + sanitise a client-supplied calibration map { breakName: offset }.
// Offsets are learned from logged sessions; bound them so bad data can't run away.
const CALIB_MAX_OFFSET = 1.5;
function sanitizeCalibration(cal) {
  if (!cal || typeof cal !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(cal)) {
    const n = Number(v);
    if (Number.isFinite(n) && n !== 0) out[k] = Math.max(-CALIB_MAX_OFFSET, Math.min(CALIB_MAX_OFFSET, n));
  }
  return out;
}
function calOffset(rec, name) {
  const v = rec?.calibration?.[name];
  return Number.isFinite(v) ? v : 0;
}

// ─── SWEEP PREDICTOR (mirrors index.html predictSweep) ───────────────────────
// Scores a forecast against a break's synced training (array of {h,p,d,sev})
// by distance-weighting past sessions in swell height / period / direction.
const COMPASS_DEG = Object.fromEntries(COMPASS.map((c, i) => [c, i * 22.5]));
function angDiff(a, b) { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; }
const SWEEP_MIN_TRAIN = 4;
function predictSweepW(train, cond) {
  if (!Array.isArray(train) || train.length < SWEEP_MIN_TRAIN || !cond) return null;
  const fh = cond.swellHeight, fp = cond.period;
  const fd = cond.swellDir != null ? COMPASS_DEG[cond.swellDir] : null;
  let wsum = 0, pw = 0, sw = 0;
  for (const t of train) {
    let d = 0, used = 0;
    if (fh != null && t.h != null) { d += ((fh - t.h) / 0.5) ** 2; used++; }
    if (fp != null && t.p != null) { d += ((fp - t.p) / 3)   ** 2; used++; }
    if (fd != null && t.d != null && COMPASS_DEG[t.d] != null) { d += (angDiff(fd, COMPASS_DEG[t.d]) / 45) ** 2; used++; }
    if (!used) continue;
    const w = 1 / (1 + d);
    wsum += w; pw += w * (t.sev > 0 ? 1 : 0); sw += w * t.sev;
  }
  if (wsum === 0) return null;
  return { prob: pw / wsum, sevExp: sw / wsum };
}

// Bound a client-supplied sweep model so bad/huge data can't be stored/run.
function sanitizeSweepModel(m) {
  if (!m || typeof m !== 'object') return {};
  const out = {};
  for (const [name, arr] of Object.entries(m)) {
    if (!Array.isArray(arr)) continue;
    const clean = arr.slice(0, 60).map(e => ({
      h:   typeof e.h === 'number' && isFinite(e.h) ? e.h : null,
      p:   typeof e.p === 'number' && isFinite(e.p) ? e.p : null,
      d:   typeof e.d === 'string' ? e.d.slice(0, 3) : null,
      sev: e.sev === 2 ? 2 : e.sev === 1 ? 1 : 0,
    }));
    if (clean.length >= SWEEP_MIN_TRAIN) out[String(name).slice(0, 48)] = clean;
  }
  return out;
}
function sanitizeSweepAlert(a) {
  if (!a || typeof a !== 'object') return null;
  const hour = Math.max(0, Math.min(23, Math.round(Number(a.hour))));
  return {
    enabled: !!a.enabled,
    hour: Number.isFinite(hour) ? hour : 18,
    minProb: Math.max(0.3, Math.min(0.95, Number(a.minProb) || 0.6)),
  };
}

// ─── FORECAST ENRICHMENT FOR SCORING ─────────────────────────────────────────
function getBrisbaneDate(offsetHours = 0) {
  return new Date(Date.now() + (10 + offsetHours) * 3600000);
}
function enrichForecast(allData) {
  const fc = allData.forecast;
  if (!fc) return fc;

  // Open-Meteo swell data — prefer buoy when available
  if (allData.swell?.hourly) {
    const times = allData.swell.hourly.time;
    const now = getBrisbaneDate();
    const hourStr = `${now.getUTCFullYear()}-${String(now.getUTCMonth()+1).padStart(2,'0')}-${String(now.getUTCDate()).padStart(2,'0')}T${String(now.getUTCHours()).padStart(2,'0')}`;
    const idx = times.findIndex(t => t.startsWith(hourStr));
    const perArr  = allData.swell.hourly.swell_wave_period || allData.swell.hourly.wave_period || null;
    const dirArr  = allData.swell.hourly.swell_wave_direction || null;
    const hArr    = allData.swell.hourly.swell_wave_height || allData.swell.hourly.wave_height || null;
    fc._period   = perArr && idx > -1 ? perArr[idx] : null;
    fc._swellDir = dirArr && idx > -1 ? degToCompass(dirArr[idx]) : null;
    fc._swellH   = hArr   && idx > -1 ? hArr[idx]   : null;
  }

  // Buoy overrides Open-Meteo
  const buoy = allData.buoy;
  if (buoy && !buoy.error && buoy.Hsig > 0) {
    fc._swellH = buoy.Hsig;
    if (buoy.Tp > 0) fc._period = buoy.Tp;
    if (buoy.Direction >= 0) fc._swellDir = degToCompass(buoy.Direction);
  }

  // Live observed wind (coastal AWS: Sunshine Coast Airport) — used by scoreBreak instead of BOM text
  const obs = allData.wind;
  if (obs && !obs.error && obs.wind_dir) {
    fc._obsWindDir = obs.wind_dir;
    fc._obsWindKmh = obs.wind_kmh ?? null;
  }

  // Tide interpolation
  fc._tide = getTideNow(allData.tides?.noosa);
  return fc;
}

// ─── BEST WINDOW (mirrors index.html computeBestWindow) ──────────────────────
function estimateSurfHeight(offshoreH, exposure, swellDir, br, period) {
  if (offshoreH === null || offshoreH === undefined || !exposure) return null;
  let dm = 1.0;
  if (swellDir && br) {
    const ideal = br.ideal?.swellDirs || [];
    const acceptable = br.acceptable?.swellDirs || [];
    if (ideal.includes(swellDir)) dm = 1.0;
    else if (acceptable.includes(swellDir)) dm = 0.8;
    else { const md = Math.min(...ideal.map(d => dirDistance(swellDir, d))); dm = md <= 2 ? 0.6 : 0.4; }
  }
  let pm = 1.0;
  if (period !== null && period !== undefined && (br?.pointBreak || br?.benefitsFromPeriod)) {
    if (period >= 14) pm = 1.15; else if (period >= 11) pm = 1.05; else if (period <= 8) pm = 0.85;
  }
  return Math.round(offshoreH * exposure * dm * pm * 10) / 10;
}

function bestWindowForBreak(swellHourly, br, dayOffset = 0) {
  if (!swellHourly || !br?.exposure) return null;
  const times = swellHourly.time;
  const waveH = swellHourly.wave_height || swellHourly.swell_wave_height || null;
  const waveP = swellHourly.swell_wave_period || swellHourly.wave_period || null;
  const waveD = swellHourly.wave_direction || swellHourly.swell_wave_direction || null;
  const d = getBrisbaneDate(dayOffset * 24);
  const dayStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  const hourScores = [];
  (times || []).forEach((t, i) => {
    if (!t.startsWith(dayStr)) return;
    const hr = parseInt(t.split('T')[1]);
    if (hr < 5 || hr > 17) return;
    const h = waveH ? waveH[i] : null;
    const p = waveP ? waveP[i] : null;
    const dir = waveD ? degToCompass(waveD[i]) : null;
    const sH = h !== null ? estimateSurfHeight(h, br.exposure, dir, br, p) : null;
    if (sH === null) return;
    const pBonus = p !== null ? (p >= 14 ? 1.3 : p >= 10 ? 1.1 : 1.0) : 1.0;
    hourScores.push({ hr, score: sH * pBonus });
  });
  if (hourScores.length < 3) return null;
  let bestSum = -1, bestStart = null;
  for (let i = 0; i < hourScores.length - 2; i++) {
    const s = hourScores[i].score + hourScores[i+1].score + hourScores[i+2].score;
    if (s > bestSum) { bestSum = s; bestStart = hourScores[i].hr; }
  }
  return bestStart !== null ? { start: bestStart, end: bestStart + 3 } : null;
}

function fmtHour(h) { return h === 12 ? '12pm' : h > 12 ? (h - 12) + 'pm' : h + 'am'; }

// Swell snapshot at a specific future day/hour (Brisbane wall-clock) from Open-Meteo hourly
function swellAt(swellHourly, dayOffset, hour) {
  if (!swellHourly?.time) return null;
  const d = getBrisbaneDate(dayOffset * 24);
  const dayStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  const target = `${dayStr}T${String(hour).padStart(2,'0')}`;
  const idx = swellHourly.time.findIndex(t => t.startsWith(target));
  if (idx < 0) return null;
  const hArr = swellHourly.swell_wave_height || swellHourly.wave_height || null;
  const pArr = swellHourly.swell_wave_period || swellHourly.wave_period || null;
  const dArr = swellHourly.swell_wave_direction || swellHourly.wave_direction || null;
  return {
    h:   hArr ? hArr[idx] : null,
    p:   pArr ? pArr[idx] : null,
    dir: dArr ? degToCompass(dArr[idx]) : null,
  };
}

// Interpolated tide at a specific future day/hour (Brisbane wall-clock)
function getTideAtMorning(tidesData, dayOffset, hour) {
  if (!tidesData?.tides?.length) return null;
  const bne = getBrisbaneDate(dayOffset * 24);
  const dayStr = `${String(bne.getUTCDate()).padStart(2,'0')}/${String(bne.getUTCMonth()+1).padStart(2,'0')}/${bne.getUTCFullYear()}`;
  const targetMin = hour * 60;
  const dayTides = tidesData.tides
    .filter(t => t.date === dayStr)
    .map(t => { const [h,m] = t.time.split(':').map(Number); return { ...t, min: h*60 + m }; })
    .sort((a,b) => a.min - b.min);
  if (!dayTides.length) return null;
  let prev = null, next = null;
  for (const t of dayTides) { if (t.min <= targetMin) prev = t; else { next = t; break; } }
  if (!prev && next) return { current: parseFloat(next.height), rising: next.type === 'High' };
  if (prev && !next) return { current: parseFloat(prev.height), rising: prev.type !== 'High' };
  const f = (targetMin - prev.min) / (next.min - prev.min);
  return { current: parseFloat(prev.height) + (parseFloat(next.height) - parseFloat(prev.height)) * f, rising: next.type === 'High' };
}

// Score a break for a future morning (default tomorrow ~8am) using BOM's day
// forecast text for swell height + wind, Open-Meteo for refined dir/period, and
// the interpolated morning tide. Mirrors enrichForecast's today behaviour.
const MORNING_HOUR = 8;
function scoreMorning(br, allData, dayOffset = 1, offset = 0) {
  const fcArr = allData.forecast?.forecasts || [];
  const bomDay = fcArr[dayOffset] || fcArr[0] || {};
  const sw = swellAt(allData.swell?.hourly, dayOffset, MORNING_HOUR);
  const fc = {
    forecasts: [{ swell: bomDay.swell || '', winds: bomDay.winds || '' }],
    _swellDir: sw?.dir ?? null,
    _period:   sw?.p ?? null,
    _tide:     getTideAtMorning(allData.tides?.noosa, dayOffset, MORNING_HOUR),
  };
  return { score: scoreBreak(br, fc, offset), sw, bomDay };
}

function getTideNow(tidesData) {
  if (!tidesData?.tides?.length) return null;
  // MSQ tide times are Brisbane wall-clock; compare in Brisbane time (this runs
  // in UTC) and look across midnight so it still works overnight.
  const now = getBrisbaneDate().getTime();
  const withDates = tidesData.tides.map(t => {
    const [dd, mm, yyyy] = t.date.split('/').map(Number);
    const [h, m] = t.time.split(':').map(Number);
    return { ...t, d: Date.UTC(yyyy, mm - 1, dd, h, m) };
  }).sort((a, b) => a.d - b.d);
  const prev = withDates.filter(t => t.d <= now).pop();
  const next = withDates.find(t => t.d > now);
  if (!prev || !next) return null;
  const elapsed = (now - prev.d) / (next.d - prev.d);
  return { current: parseFloat(prev.height) + (parseFloat(next.height) - parseFloat(prev.height)) * elapsed, rising: next.type === 'High' };
}

// ─── WEB PUSH ─────────────────────────────────────────────────────────────────
function b64u(buf) {
  return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
}
function b64uDec(s) {
  const b = s.replace(/-/g,'+').replace(/_/g,'/');
  const raw = atob(b + '='.repeat((4 - b.length % 4) % 4));
  return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
}
async function hkdf(salt, ikm, info, len) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name:'HKDF', hash:'SHA-256', salt, info }, key, len * 8);
  return new Uint8Array(bits);
}
async function buildVapidJwt(audience, env) {
  const header  = b64u(new TextEncoder().encode(JSON.stringify({typ:'JWT',alg:'ES256'})));
  const payload = b64u(new TextEncoder().encode(JSON.stringify({
    aud: audience, exp: Math.floor(Date.now()/1000) + 43200, sub: 'mailto:sallyscott@gmail.com',
  })));
  const msg = `${header}.${payload}`;
  const jwk = JSON.parse(env.VAPID_PRIVATE_KEY_JWK);
  const key = await crypto.subtle.importKey('jwk', jwk, {name:'ECDSA',namedCurve:'P-256'}, false, ['sign']);
  const sig = await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'}, key, new TextEncoder().encode(msg));
  return `${msg}.${b64u(sig)}`;
}
async function encryptPushPayload(subscription, data) {
  const p256dh = b64uDec(subscription.keys.p256dh);
  const auth   = b64uDec(subscription.keys.auth);
  const plain  = new TextEncoder().encode(JSON.stringify(data));

  const eph    = await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'}, true, ['deriveBits']);
  const ephPub = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const bKey   = await crypto.subtle.importKey('raw', p256dh, {name:'ECDH',namedCurve:'P-256'}, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({name:'ECDH',public:bKey}, eph.privateKey, 256));

  // RFC 8291: IKM
  const keyInfo = new Uint8Array([...new TextEncoder().encode('WebPush: info\0'), ...p256dh, ...ephPub]);
  const ikm = await hkdf(auth, shared, keyInfo, 32);

  // RFC 8188: AES128GCM record
  const salt  = crypto.getRandomValues(new Uint8Array(16));
  const cek   = await hkdf(salt, ikm, new Uint8Array([...new TextEncoder().encode('Content-Encoding: aes128gcm'), 0]), 16);
  const nonce = await hkdf(salt, ikm, new Uint8Array([...new TextEncoder().encode('Content-Encoding: nonce'), 0]), 12);

  const cekKey     = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv:nonce}, cekKey, new Uint8Array([...plain, 2])));

  const body = new Uint8Array(86 + ciphertext.length);
  body.set(salt, 0); body.set([0,0,16,0], 16); body.set([65], 20); body.set(ephPub, 21); body.set(ciphertext, 86);
  return body;
}
async function sendPush(subscription, payload, env) {
  const endpoint = subscription.endpoint;
  const jwt  = await buildVapidJwt(new URL(endpoint).origin, env);
  const body = await encryptPushPayload(subscription, payload);
  const res  = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `vapid t=${jwt},k=${env.VAPID_PUBLIC_KEY}`,
      'Content-Encoding': 'aes128gcm',
      'Content-Type': 'application/octet-stream',
      TTL: '43200',
    },
    body,
  });
  // 201 = Created, 200 = OK — both are success. 410/404 = expired subscription.
  if (res.status === 410 || res.status === 404) throw new Error('subscription_expired');
  if (!res.ok && res.status !== 201) throw new Error(`push_failed:${res.status}`);
}

// ─── KV HELPERS ──────────────────────────────────────────────────────────────
async function subKey(endpoint) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(hash)).slice(0,8).map(b => b.toString(16).padStart(2,'0')).join('');
}
// Merge-update so the daily report (preferredHour) and swell alerts (alerts)
// can be set independently without wiping each other.
async function storeSubscription(env, subscription, fields = {}) {
  const key = await subKey(subscription.endpoint);
  const existing = await env.PUSH_SUBSCRIPTIONS.get(key, 'json') || {};
  await env.PUSH_SUBSCRIPTIONS.put(key, JSON.stringify({ ...existing, subscription, ...fields }));
}
async function deleteSubscription(env, endpoint) {
  const key = await subKey(endpoint);
  await env.PUSH_SUBSCRIPTIONS.delete(key);
}

// Group code — now only an *invite* required to register a new account (reads
// stay open; writes are gated per-user by a signed token, below). If
// GROUP_PASSCODE is unset the check passes (fail-open) so a missing secret can't
// block registration entirely.
function passValid(env, provided) {
  const expected = env.GROUP_PASSCODE;
  if (!expected) return true;
  return typeof provided === 'string' && provided === expected;
}

// ─── PER-USER ACCOUNTS (name + PIN) ──────────────────────────────────────────
// Each user has an account stored under `usr:<normalised name>` holding a
// PBKDF2 hash of their PIN (never the PIN itself). On login/register the Worker
// issues an HMAC-signed token; session writes must carry it, and the Worker
// stamps each record's author from the token so nobody can log as someone else.
const USER_PREFIX = 'usr:';
function normName(n) { return String(n || '').trim().toLowerCase(); }
function toHex(u8) { return Array.from(u8).map(b => b.toString(16).padStart(2, '0')).join(''); }
function fromHex(h) { const a = new Uint8Array(h.length / 2); for (let i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
// Constant-time string compare (same length hex digests).
function timingEq(a, b) { if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }

async function pbkdf2(pin, saltBytes, iterations = 100000) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations }, key, 256);
  return new Uint8Array(bits);
}
async function hashPin(pin, saltHex) {
  const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(String(pin), salt);
  return { saltHex: toHex(salt), hashHex: toHex(hash) };
}

async function hmacSign(msg, secret) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg));
  return b64u(sig);
}
async function makeToken(name, secret) {
  const payload = b64u(new TextEncoder().encode(JSON.stringify({ name, iat: Date.now() })));
  return `${payload}.${await hmacSign(payload, secret)}`;
}
async function verifyToken(token, secret) {
  if (!token || !secret) return null;
  const [payload, sig] = String(token).split('.');
  if (!payload || !sig) return null;
  if (!timingEq(sig, await hmacSign(payload, secret))) return null;
  try { return JSON.parse(new TextDecoder().decode(b64uDec(payload)))?.name || null; } catch { return null; }
}

async function getUser(env, name) { return env.PUSH_SUBSCRIPTIONS.get(USER_PREFIX + normName(name), 'json'); }
async function putUser(env, rec) { await env.PUSH_SUBSCRIPTIONS.put(USER_PREFIX + normName(rec.name), JSON.stringify(rec)); }

// ─── SESSION LOG (central, shared across all users + devices) ────────────────
// Stored in the same KV namespace under a `sess:` prefix, one record per key.
// Records carry `updatedAt` for last-write-wins; deletes arrive as tombstones
// ({ id, deleted:true }) and are retained so they propagate to every device.
const SESS_PREFIX = 'sess:';

async function listSessions(env) {
  const out = [];
  let cursor;
  do {
    const page = await env.PUSH_SUBSCRIPTIONS.list({ prefix: SESS_PREFIX, cursor });
    const recs = await Promise.all(page.keys.map(k => env.PUSH_SUBSCRIPTIONS.get(k.name, 'json')));
    for (const r of recs) if (r) out.push(r);
    cursor = page.list_complete ? null : page.cursor;
  } while (cursor);
  return out;
}

// Upsert a batch; skip any record older than what's already stored (stale device).
async function upsertSessions(env, sessions) {
  let count = 0;
  for (const s of sessions) {
    if (!s || s.id == null) continue;
    const key = SESS_PREFIX + String(s.id);
    const existing = await env.PUSH_SUBSCRIPTIONS.get(key, 'json');
    if (existing && (Number(existing.updatedAt) || 0) > (Number(s.updatedAt) || 0)) continue;
    await env.PUSH_SUBSCRIPTIONS.put(key, JSON.stringify(s));
    count++;
  }
  return count;
}

// ─── CRON: best break scoring + push send ────────────────────────────────────
async function buildAll() {
  const [forecast, tidesNoosa, tidesMooloolaba, swell, buoy, wind] = await Promise.all([
    fetchBOM(),
    fetchTides(MSQ_NOOSA_URL, 'noosa'),
    fetchTides(MSQ_MOOLOOLABA_URL, 'mooloolaba'),
    fetchSwell(),
    fetchWaveBuoy().catch(e => ({ error: e.message })),
    fetchWindObs().catch(e => ({ error: e.message })),
  ]);
  return { forecast, tides: { noosa: tidesNoosa, mooloolaba: tidesMooloolaba }, swell, buoy, wind };
}

const ALERT_COOLDOWN_MS = 6 * 60 * 60 * 1000; // one alert per break per 6h per device
const APP_URL = 'https://scottqld.github.io/surf-sesh/';
const ICON = '/surf-sesh/icon-192.png';

async function handleCron(env) {
  const brisbaneHour = getBrisbaneDate().getUTCHours();

  // List all subscriptions
  const list = await env.PUSH_SUBSCRIPTIONS.list();
  const subs = [];
  for (const kv of list.keys) {
    if (kv.name.startsWith(SESS_PREFIX) || kv.name.startsWith(USER_PREFIX)) continue; // session + user records, not push subs
    const rec = await env.PUSH_SUBSCRIPTIONS.get(kv.name, 'json');
    if (rec) subs.push({ key: kv.name, ...rec });
  }

  const morningDue = subs.filter(r => r.preferredHour === brisbaneHour);
  const nightlyDue = subs.filter(r => r.nightlyHour === brisbaneHour);
  // Swell alerts fire within each device's chosen window (default 5am–5pm),
  // always clamped to daylight surf hours.
  const alertSubs = subs.filter(r => {
    if (!r.alerts?.threshold) return false;
    const a = r.alerts;
    // New model selects whole regions; fall back to the legacy per-break map.
    const enabled = a.regions
      ? Object.values(a.regions).some(v => v !== false)
      : (a.breaks ? Object.values(a.breaks).some(v => v !== false) : true);
    if (!enabled) return false;
    const from = Math.max(5,  a.fromHour ?? 5);
    const to   = Math.min(17, a.toHour   ?? 17);
    return brisbaneHour >= from && brisbaneHour <= to;
  });
  // Sweep alerts fire once, at each device's chosen evening hour (default 6pm).
  const sweepDue = subs.filter(r =>
    r.sweepAlert?.enabled && r.sweepModel && Object.keys(r.sweepModel).length &&
    brisbaneHour === (r.sweepAlert.hour ?? 18));
  if (!morningDue.length && !nightlyDue.length && !alertSubs.length && !sweepDue.length) return;

  // Fetch + enrich surf data once for everyone
  const allData = await buildAll();
  const fc = enrichForecast(allData);

  const swellDir = (fc._swellDir && fc._swellDir !== 'unknown') ? fc._swellDir : '';
  const period   = fc._period   ? `${Math.round(fc._period)}s` : '';
  const swellH   = fc._swellH   ? `${fc._swellH.toFixed(1)}m`  : (extractHeight(fc.forecasts?.[0]?.swell||'') ? `${extractHeight(fc.forecasts[0].swell).toFixed(1)}m` : '');
  const windShort = shortDir(fc.forecasts?.[0]?.winds||'').split(' ').slice(0, 3).join(' ');

  // Clean one-line conditions summary, e.g. "1.2m ENE @ 10s · wind S 9 km/h"
  // (each part omitted when missing, so no "unknown"/empty fragments).
  const condSummary = [
    [swellH, swellDir].filter(Boolean).join(' '),
    period ? `@ ${period}` : '',
  ].filter(Boolean).join(' ') + (windShort ? ` · wind ${windShort}` : '');

  const windowLabel = (br) => {
    const win = bestWindowForBreak(allData.swell?.hourly, br);
    return win && brisbaneHour < win.end ? `Best window ${fmtHour(win.start)}–${fmtHour(win.end)}` : '';
  };

  // ── Daily morning report ──
  // Scored + built per subscriber so each person's logged-session calibration
  // applies. Cache by calibration key so the AI line runs once per distinct map
  // (a user's multiple devices share one calibration → one API call).
  if (morningDue.length) {
    const cache = new Map();
    const buildMorning = (rec) => {
      const key = JSON.stringify(rec.calibration || {});
      if (!cache.has(key)) cache.set(key, (async () => {
        const scoredRec = BREAKS.map(br => ({ br, score: scoreBreak(br, fc, calOffset(rec, br.name)) }));
        const best = scoredRec.reduce((a, b) => b.score > a.score ? b : a);
        let line1 = condSummary || 'Conditions unavailable';
        if (env.ANTHROPIC_API_KEY) {
          try {
            const aiRes = await fetch('https://api.anthropic.com/v1/messages', {
              method: 'POST',
              headers: { 'Content-Type':'application/json', 'x-api-key':env.ANTHROPIC_API_KEY, 'anthropic-version':'2023-06-01' },
              body: JSON.stringify({
                model: 'claude-haiku-4-5',
                max_tokens: 60,
                messages: [{ role:'user', content:`Write one casual sentence (max 12 words) describing today's surf for a push notification. Conditions at ${best.br.name}, Noosa: ${condSummary || 'small/unknown'}, rated ${best.score}/10. Do NOT repeat the break name or the score. No hashtags, no emoji. If ${best.score} is 3 or less, say plainly it's not worth a surf.` }],
              }),
            });
            const aiJson = await aiRes.json();
            const text = aiJson?.content?.[0]?.text?.trim();
            if (text) line1 = text;
          } catch { /* fallback to condSummary */ }
        }
        const win = windowLabel(best.br);
        return {
          title: `🏄 Best today: ${best.br.name} ${best.score}/10`,
          body: win ? `${line1}\n⏱ ${win}` : line1,
          icon: ICON,
          badge: ICON,
          url: APP_URL,
        };
      })());
      return cache.get(key);
    };

    await Promise.allSettled(morningDue.map(async rec => {
      try {
        const payload = await buildMorning(rec);
        await sendPush(rec.subscription, payload, env);
      } catch (e) {
        if (e.message === 'subscription_expired') await env.PUSH_SUBSCRIPTIONS.delete(rec.key);
      }
    }));
  }

  // ── Nightly report: suggestions for tomorrow morning (dawn patrol) ──
  if (nightlyDue.length) {
    const cache = new Map();
    const buildNightly = (rec) => {
      const key = JSON.stringify(rec.calibration || {});
      if (!cache.has(key)) cache.set(key, (async () => {
        const scoredTmrw = BREAKS.map(br => { const r = scoreMorning(br, allData, 1, calOffset(rec, br.name)); return { br, ...r }; });
        const best = scoredTmrw.reduce((a, b) => b.score > a.score ? b : a);

        // Tomorrow-morning conditions summary from the same inputs scoreMorning used
        const tSwellDir = best.sw?.dir || extractDir(shortDir(best.bomDay.swell || '')) || '';
        const tHeight   = (best.sw?.h != null ? best.sw.h : extractHeight(shortDir(best.bomDay.swell || '')));
        const tSwellH   = tHeight != null ? `${tHeight.toFixed(1)}m` : '';
        const tPeriod   = best.sw?.p != null ? `${Math.round(best.sw.p)}s` : '';
        const tWind     = shortDir(best.bomDay.winds || '').split(' ').slice(0, 3).join(' ');
        const tSummary  = ([[tSwellH, tSwellDir].filter(Boolean).join(' '), tPeriod ? `@ ${tPeriod}` : '']
          .filter(Boolean).join(' ') + (tWind ? ` · wind ${tWind}` : '')).trim();

        // Runners-up worth a mention (score within 1 of the best, excluding the top pick)
        const others = scoredTmrw
          .filter(s => s !== best && s.score >= Math.max(3, best.score - 1))
          .sort((a, b) => b.score - a.score)
          .slice(0, 2)
          .map(s => `${s.br.name} ${s.score}/10`)
          .join(', ');

        let line1 = tSummary || 'Forecast unavailable';
        if (env.ANTHROPIC_API_KEY) {
          try {
            const aiRes = await fetch('https://api.anthropic.com/v1/messages', {
              method: 'POST',
              headers: { 'Content-Type':'application/json', 'x-api-key':env.ANTHROPIC_API_KEY, 'anthropic-version':'2023-06-01' },
              body: JSON.stringify({
                model: 'claude-haiku-4-5',
                max_tokens: 60,
                messages: [{ role:'user', content:`Write one casual sentence (max 14 words) advising whether to surf tomorrow morning. Best bet is ${best.br.name}, Noosa: ${tSummary || 'small/unknown'}, rated ${best.score}/10 for dawn. Do NOT repeat the break name or the score. No hashtags, no emoji. If ${best.score} is 3 or less, say plainly it's not worth a dawn patrol.` }],
              }),
            });
            const aiJson = await aiRes.json();
            const text = aiJson?.content?.[0]?.text?.trim();
            if (text) line1 = text;
          } catch { /* fallback to tSummary */ }
        }

        const win  = (() => { const w = bestWindowForBreak(allData.swell?.hourly, best.br, 1); return w ? `Best window ${fmtHour(w.start)}–${fmtHour(w.end)}` : ''; })();
        const line2 = [win ? `⏱ ${win}` : '', others ? `Also worth it: ${others}` : ''].filter(Boolean).join(' · ');
        return {
          title: `🌅 Tomorrow’s pick: ${best.br.name} ${best.score}/10`,
          body: [line1, line2].filter(Boolean).join('\n'),
          icon: ICON,
          badge: ICON,
          url: APP_URL,
        };
      })());
      return cache.get(key);
    };

    await Promise.allSettled(nightlyDue.map(async rec => {
      try {
        const payload = await buildNightly(rec);
        await sendPush(rec.subscription, payload, env);
      } catch (e) {
        if (e.message === 'subscription_expired') await env.PUSH_SUBSCRIPTIONS.delete(rec.key);
      }
    }));
  }

  // ── Swell alerts: one per enabled region when its best break hits threshold ──
  for (const rec of alertSubs) {
    const sent = rec.alertsSent || {};   // keyed by region; cooldown is per-region
    const now  = Date.now();
    const a    = rec.alerts;
    const regionEnabled = (region) => a.regions
      ? a.regions[region] !== false
      : BREAKS.some(b => (b.region || 'Other') === region && a.breaks?.[b.name] !== false);

    // Wind-direction criterion (region-wide — one wind for the area). Empty/all = any.
    if (a.windDirs && a.windDirs.length && a.windDirs.length < 8) {
      const wd = fc._obsWindDir || extractDir(shortDir(fc.forecasts?.[0]?.winds || ''));
      // Unknown wind doesn't block; a known wind must fall in an allowed sector.
      if (wd && !a.windDirs.includes(DIR8[wd] || wd)) continue;
    }

    // Minimum-surf criterion (per break, in feet — mirrors the app's face estimate)
    const swellHForGate = fc._swellH ?? extractHeight(shortDir(fc.forecasts?.[0]?.swell || ''));
    const surfFt = (br) => {
      const m = estimateSurfHeight(swellHForGate, br.exposure, fc._swellDir, br, fc._period);
      return m != null ? m * 3.281 : null;
    };

    // Best qualifying break per enabled region, respecting the per-region cooldown.
    // Scored with this subscriber's own logged-session calibration.
    const scoredRec = BREAKS.map(br => ({ br, score: scoreBreak(br, fc, calOffset(rec, br.name)) }));
    const regionHits = {};
    for (const { br, score } of scoredRec) {
      if (score < a.threshold) continue;
      if (a.minSurfFt) { const ft = surfFt(br); if (ft == null || ft < a.minSurfFt) continue; }
      const region = br.region || 'Other';
      if (!regionEnabled(region)) continue;
      if (now - (sent[region] || 0) < ALERT_COOLDOWN_MS) continue;
      if (!regionHits[region] || score > regionHits[region].score) regionHits[region] = { br, score };
    }
    const hits = Object.values(regionHits);
    if (!hits.length) continue;

    const top    = hits.reduce((x, y) => y.score > x.score ? y : x);
    const others = hits.filter(h => h !== top).map(h => `${h.br.name} ${h.score}/10`).join(', ');
    const win    = windowLabel(top.br);
    const line2  = [win ? `⏱ ${win}` : '', others ? `Also firing: ${others}` : ''].filter(Boolean).join(' · ');
    const payload = {
      title: `🔔 ${top.br.name} is firing — ${top.score}/10`,
      body: [condSummary, line2].filter(Boolean).join('\n'),
      icon: ICON,
      badge: ICON,
      url: APP_URL,
    };

    try {
      await sendPush(rec.subscription, payload, env);
      hits.forEach(h => { sent[h.br.region || 'Other'] = now; });
      const { key, ...stored } = rec;
      await env.PUSH_SUBSCRIPTIONS.put(key, JSON.stringify({ ...stored, alertsSent: sent }));
    } catch (e) {
      if (e.message === 'subscription_expired') await env.PUSH_SUBSCRIPTIONS.delete(rec.key);
    }
  }

  // ── Sweep warning: evening heads-up when a logged break is likely sweepy tomorrow ──
  const SWEEP_COOLDOWN_MS = 20 * 60 * 60 * 1000; // at most one per ~day
  const tmrwSw = swellAt(allData.swell?.hourly, 1, MORNING_HOUR);
  for (const rec of sweepDue) {
    if (!tmrwSw) break; // no tomorrow swell data → nothing to score for anyone
    const now = Date.now();
    if (now - (rec.sweepAlertSent || 0) < SWEEP_COOLDOWN_MS) continue;
    const minProb = rec.sweepAlert.minProb ?? 0.6;
    const cond = { swellHeight: tmrwSw.h, period: tmrwSw.p, swellDir: tmrwSw.dir };
    const hits = [];
    for (const [name, train] of Object.entries(rec.sweepModel)) {
      const p = predictSweepW(train, cond);
      if (p && p.prob >= minProb) hits.push({ name, prob: p.prob, strong: p.sevExp >= 1.3 });
    }
    if (!hits.length) continue;
    hits.sort((x, y) => y.prob - x.prob);
    const top   = hits[0];
    const label = top.strong ? 'Strong sweep likely' : 'Sweep likely';
    const tSummary = [
      tmrwSw.h != null ? `${tmrwSw.h.toFixed(1)}m` : '', tmrwSw.dir || '',
      tmrwSw.p != null ? `@ ${Math.round(tmrwSw.p)}s` : '',
    ].filter(Boolean).join(' ');
    const line1 = hits.length > 1
      ? `Sweepy: ${hits.map(h => `${h.name} ${Math.round(h.prob * 100)}%`).join(', ')}`
      : `${Math.round(top.prob * 100)}% from your logged sessions here`;
    const payload = {
      title: `🌀 ${label} tomorrow — ${top.name}`,
      body: [line1, tSummary ? `Tomorrow: ${tSummary}` : ''].filter(Boolean).join('\n'),
      icon: ICON, badge: ICON, url: APP_URL,
    };
    try {
      await sendPush(rec.subscription, payload, env);
      const { key, ...stored } = rec;
      await env.PUSH_SUBSCRIPTIONS.put(key, JSON.stringify({ ...stored, sweepAlertSent: now }));
    } catch (e) {
      if (e.message === 'subscription_expired') await env.PUSH_SUBSCRIPTIONS.delete(rec.key);
    }
  }
}

const OPEN_METEO_URL = 'https://marine-api.open-meteo.com/v1/marine' +
  '?latitude=-26.4&longitude=153.1' +
  '&hourly=wave_height,wave_direction,wave_period,sea_surface_temperature' +
  '&models=ecmwf_wam025' +
  '&forecast_days=7&timezone=Australia%2FBrisbane';

const QLD_WAVE_URL = 'https://apps.des.qld.gov.au/data-sets/waves/wave-7dayopdata.csv';
// Sunshine Coast Airport AWS (Marcoola) — coastal, beach-level (3 m), same longitude
// as Noosa ~23 km south; updates every 10 min. Chosen over the closer Tewantin AWS
// (94570), which sits inland up the river and channels valley winds that misread the
// surf coast in light/early conditions, and over Double Island Point (94584), whose
// 95 m headland siting roughly doubles the wind speed.
const BOM_OBS_URL = 'https://www.bom.gov.au/fwo/IDQ60801/IDQ60801.94569.json';

const BOM_URL = 'https://www.bom.gov.au/qld/forecasts/sunshine-coast-waters.shtml';
const MSQ_NOOSA_URL = 'https://www.data.qld.gov.au/dataset/noosa-head-tide-gauge-predicted-high-low-data/resource/1977d083-3119-41aa-8758-3980f3eb8a3f/download/q048003a_noosa-head-storm-surge_2026_hilo.csv';
const MSQ_MOOLOOLABA_URL = 'https://www.data.qld.gov.au/dataset/fa4f1aca-3294-444a-ae7f-2a3fbfaf29ef/resource/58920636-0eb3-419f-bc28-68e1d0b88c82/download/q011008a_mooloolaba-storm-surge_2026_hilo.csv';

// Gauge coords for the Open-Meteo tide FALLBACK (used when the QLD MSQ CSV source
// is unavailable — e.g. the data.qld.gov.au portal is down / redirects to a
// "site down" page, which it did in Dec 2026).
const TIDE_COORDS = {
  noosa:      { lat: -26.39, lon: 153.09 },
  mooloolaba: { lat: -26.68, lon: 153.12 },
};
// Open-Meteo's sea_level_height_msl is an anomaly about mean sea level; the QLD
// gauge reports height above the LAT datum. Shift the fallback up by roughly the
// Noosa MSL-above-LAT so the app's low/mid/high thresholds still read sensibly.
// Approximate — fallback tides are flagged degraded so the app can say so.
const TIDE_DATUM_OFFSET_M = 0.98;

async function fetchWithCache(cache, cacheKey, fetchFn) {
  const cached = await cache.match(cacheKey);
  if (cached) {
    const data = await cached.json();
    return data;
  }
  const data = await fetchFn();
  const response = new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': `public, max-age=${CACHE_TTL}`,
    },
  });
  await cache.put(cacheKey, response);
  return data;
}

async function fetchBOM() {
  const res = await fetch(BOM_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0 (personal surf app)' }
  });
  const html = await res.text();

  // Extract weather situation synopsis
  const synopsisMatch = html.match(/<div class="synopsis">[\s\S]*?<p>([\s\S]*?)<\/p>/);
  const synopsis = synopsisMatch ? synopsisMatch[1].trim() : '';

  // Extract warning if present
  const warningMatch = html.match(/<strong class="warning"[^>]*>([\s\S]*?)<\/strong>/);
  const warning = warningMatch ? warningMatch[1].replace(/<[^>]+>/g, ' ').trim() : null;


  // Extract issue time
  const issuedMatch = html.match(/<p class="date">([\s\S]*?)<\/p>/);
  const issuedAt = issuedMatch ? issuedMatch[1].trim() : '';

  // Extract each day forecast
  const forecasts = [];
  const dayPattern = /<div class="day">([\s\S]*?)<\/div>(?=\s*<div class="day">|\s*<div id=|\s*<\/div>|\s*$)/g;
  let dayMatch;

  while ((dayMatch = dayPattern.exec(html)) !== null) {
    const block = dayMatch[1];

    const titleMatch = block.match(/<h2>([\s\S]*?)<\/h2>/);
    const title = titleMatch ? titleMatch[1].trim() : '';

    const getField = (label) => {
      const pattern = new RegExp(`<dt>${label}<\/dt>\\s*<dd[^>]*>\\s*<span>([\\s\\S]*?)<\/span>`, 'i');
      const m = block.match(pattern);
      return m ? m[1].trim() : '';
    };

    forecasts.push({
      day: title,
      winds: getField('Winds'),
      seas: getField('Seas'),
      swell: getField('Swell'),
      weather: getField('Weather'),
    });
  }

  return { issuedAt, synopsis, warning, forecasts, source: 'BOM', fetchedAt: new Date().toISOString() };
}

// Window helper: [today 00:00, today+7) in local terms.
function _tideWindow() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const sevenDays = new Date(today);
  sevenDays.setDate(today.getDate() + 7);
  return { today, sevenDays };
}

// Parse the QLD MSQ high/low CSV. Returns [] (never guesses) when the response
// isn't a real CSV — an HTML "site down" page, a redirect body, or a file with
// no recognisable header. Requiring the Date/Reading header is what stops the
// old code silently parsing an HTML error page into zero/garbage rows.
function parseMsqTideCsv(text) {
  const tides = [];
  if (!text) return tides;
  // Hard reject HTML (portal-down page, login wall, etc.)
  if (/<!doctype html|<html[\s>]/i.test(text.slice(0, 1000))) return tides;

  const lines = text.trim().split('\n');
  let dataStartIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('Date') && lines[i].includes('Reading')) {
      dataStartIndex = i + 1;
      break;
    }
  }
  if (dataStartIndex === -1) return tides; // no valid header → not a real CSV

  const { today, sevenDays } = _tideWindow();
  for (let i = dataStartIndex; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim());
    if (cols.length < 4) continue;
    const dateParts = cols[0].split('/');
    if (dateParts.length !== 3) continue;
    const date = new Date(dateParts[2], dateParts[1] - 1, dateParts[0]);
    if (isNaN(date.getTime()) || date < today || date >= sevenDays) continue;
    const ind = parseInt(cols[2], 10);
    const height = parseFloat(cols[3]);
    if (isNaN(ind) || isNaN(height)) continue;
    tides.push({
      date: cols[0],
      time: cols[1],
      type: ind === 1 ? 'High' : 'Low',
      height: height.toFixed(2),
    });
  }
  return tides;
}

// FALLBACK tide source: derive high/low events from Open-Meteo's hourly
// sea_level_height_msl curve (free, no key). Heights are approximate (shifted
// toward the gauge datum); timings are good. Used only when the MSQ CSV fails.
async function fetchTidesFallback(location, lat, lon) {
  const url = `https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}` +
              `&hourly=sea_level_height_msl&timezone=Australia%2FBrisbane&forecast_days=8`;
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (personal surf app)' } });
  if (!res.ok) return [];
  const j = await res.json();
  const times = j?.hourly?.time;
  const vals  = j?.hourly?.sea_level_height_msl;
  if (!Array.isArray(times) || !Array.isArray(vals) || times.length < 3) return [];

  const { today, sevenDays } = _tideWindow();
  const tides = [];
  // Local extrema on the hourly curve = tide turning points (high/low).
  for (let i = 1; i < vals.length - 1; i++) {
    const p = vals[i - 1], c = vals[i], n = vals[i + 1];
    if (p == null || c == null || n == null) continue;
    const isHigh = c >= p && c > n; // local max
    const isLow  = c <= p && c < n; // local min
    if (!isHigh && !isLow) continue;
    const [datePart, timePart] = String(times[i]).split('T');
    if (!datePart || !timePart) continue;
    const [Y, M, D] = datePart.split('-').map(Number);
    const dayDate = new Date(Y, M - 1, D);
    if (isNaN(dayDate.getTime()) || dayDate < today || dayDate >= sevenDays) continue;
    const height = Math.max(0, c + TIDE_DATUM_OFFSET_M);
    tides.push({
      date: `${String(D).padStart(2, '0')}/${String(M).padStart(2, '0')}/${Y}`,
      time: timePart.slice(0, 5),
      type: isHigh ? 'High' : 'Low',
      height: height.toFixed(2),
    });
  }
  return tides;
}

// Fetch tides with a clear source flag + resilient fallback. The returned object
// always carries `source`:
//   'qld-msq'    — official QLD MSQ predictions (normal)
//   'open-meteo' — approximate fallback (MSQ unavailable); `degraded: true`
//   'none'       — both failed; tides: [], `degraded: true`, `error` set
async function fetchTides(url, location) {
  const coords = TIDE_COORDS[location];
  const FALLBACK_NOTE = 'Official QLD tide source unavailable — showing approximate tides.';

  const tryFallback = async () => {
    if (!coords) return null;
    try {
      const fb = await fetchTidesFallback(location, coords.lat, coords.lon);
      return (fb && fb.length) ? fb : null;
    } catch { return null; }
  };

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (personal surf app)' },
      redirect: 'follow',
    });
    const text = res.ok ? await res.text() : '';
    const parsed = parseMsqTideCsv(text);
    if (parsed.length) {
      return { location, tides: parsed, source: 'qld-msq', degraded: false, fetchedAt: new Date().toISOString() };
    }
    // MSQ unusable (portal down, redirect, HTML, or empty window) — fall back.
    const fb = await tryFallback();
    if (fb) {
      return { location, tides: fb, source: 'open-meteo', degraded: true, note: FALLBACK_NOTE, fetchedAt: new Date().toISOString() };
    }
    return { location, tides: [], source: 'none', degraded: true,
             error: res.ok ? 'MSQ CSV unavailable or empty, and fallback failed' : `MSQ HTTP ${res.status}, and fallback failed`,
             fetchedAt: new Date().toISOString() };
  } catch (e) {
    const fb = await tryFallback();
    if (fb) {
      return { location, tides: fb, source: 'open-meteo', degraded: true, note: FALLBACK_NOTE, fetchedAt: new Date().toISOString() };
    }
    return { location, tides: [], source: 'none', degraded: true, error: e.message, fetchedAt: new Date().toISOString() };
  }
}
async function fetchWindObs() {
  const res = await fetch(BOM_OBS_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0 (personal surf app)' }
  });
  const json = await res.json();
  const obs = json?.observations?.data?.[0];
  if (!obs) throw new Error('No BOM observation data');
  return {
    station:    obs.name,
    time:       obs.local_date_time_full,
    wind_dir:   obs.wind_dir   ?? null,
    wind_kmh:   obs.wind_spd_kmh ?? null,
    gust_kmh:   obs.gust_kmh   ?? null,
    fetchedAt:  new Date().toISOString(),
  };
}

async function fetchWaveBuoy() {
  const res = await fetch(QLD_WAVE_URL, {
    headers: { 'User-Agent': 'Mozilla/5.0 (personal surf app)' }
  });
  const text = await res.text();
  const lines = text.trim().split('\n');
  // First line is a metadata string — find the actual CSV header row
  const headerIdx = lines.findIndex(l => l.includes('Site') && l.includes('Hsig'));
  if (headerIdx === -1) throw new Error(`CSV header not found. First line: ${lines[0]?.substring(0, 80)}`);
  const header = lines[headerIdx].split(',').map(h => h.trim());
  const col = name => header.indexOf(name);

  const SITES = ['Mooloolaba', 'Caloundra']; // prefer closest to Noosa
  const latest = {};

  for (const line of lines.slice(headerIdx + 1)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const matchedSite = SITES.find(s => trimmed.startsWith(s + ','));
    if (!matchedSite) continue;
    // Later rows overwrite earlier ones — CSV is time-ascending
    latest[matchedSite] = trimmed.split(',').map(s => s.trim());
  }

  const row = latest['Mooloolaba'] || latest['Caloundra'];
  if (!row) throw new Error(`No buoy match. headerIdx=${headerIdx} lines=${lines.length} header="${lines[headerIdx]?.substring(0, 60)}"`);

  const Hsig      = parseFloat(row[col('Hsig')]);
  const Tp        = parseFloat(row[col('Tp')]);
  const Direction = parseFloat(row[col('Direction')]);
  const SST       = parseFloat(row[col('SST')]);
  const dateTime  = row[col('DateTime')];
  const site      = row[col('Site')];

  if (!Hsig || Hsig < 0) throw new Error(`Invalid buoy Hsig: ${Hsig}`);

  return {
    site,
    dateTime,
    Hsig,
    Tp:        Tp > 0 ? Tp : null,
    Direction: Direction >= 0 ? Direction : null,
    SST:       SST > 0 ? SST : null,
    fetchedAt: new Date().toISOString(),
  };
}

async function fetchSwell() {
  const res = await fetch(OPEN_METEO_URL);
  const data = await res.json();
  // Don't return error responses — Open-Meteo sometimes returns transient errors
  if (data.reason || data.error || !data.hourly) {
    throw new Error(`Open-Meteo error: ${data.reason || data.error || 'no hourly data'}`);
  }
  return { ...data, fetchedAt: new Date().toISOString() };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cache = caches.default;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, x-surfsesh-token',
      'Content-Type': 'application/json',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const path = url.pathname;
    const noCache = url.searchParams.has('nocache');

    try {
      let data;

      if (path === '/forecast') {
        const cacheKey = new Request('https://cache.surf/forecast');
        data = noCache ? await fetchBOM() : await fetchWithCache(cache, cacheKey, fetchBOM);

      } else if (path === '/tides') {
        const station = url.searchParams.get('station') || 'noosa';
        const cacheKey = new Request(`https://cache.surf/tides/${station}`);
        const tideUrl = station === 'mooloolaba' ? MSQ_MOOLOOLABA_URL : MSQ_NOOSA_URL;
        data = noCache ? await fetchTides(tideUrl, station) : await fetchWithCache(cache, cacheKey, () => fetchTides(tideUrl, station));

      } else if (path === '/swell') {
        const cacheKey = new Request('https://cache.surf/swell');
        data = await fetchWithCache(cache, cacheKey, fetchSwell);

      } else if (path === '/all') {
        const cacheKey = new Request('https://cache.surf/all');
        data = noCache ? await buildAll() : await fetchWithCache(cache, cacheKey, buildAll);

      } else if (path === '/ai' && request.method === 'POST') {
        if (!env.ANTHROPIC_API_KEY) {
          return new Response(JSON.stringify({ error: 'AI not configured' }), { status: 503, headers: corsHeaders });
        }
        const body = await request.json();
        const aiRes = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': env.ANTHROPIC_API_KEY,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify(body),
        });
        const aiData = await aiRes.json();
        return new Response(JSON.stringify(aiData), { headers: corsHeaders });

      } else if (path === '/subscribe' && request.method === 'POST') {
        if (!env.PUSH_SUBSCRIPTIONS) {
          return new Response(JSON.stringify({ error: 'Push not configured' }), { status: 503, headers: corsHeaders });
        }
        const { subscription, preferredHour, nightlyHour, alerts, calibration, sweepModel, sweepAlert } = await request.json();
        const fields = {};
        if (preferredHour !== undefined) fields.preferredHour = preferredHour; // null = morning report off
        if (nightlyHour  !== undefined) fields.nightlyHour  = nightlyHour;  // null = nightly report off
        if (alerts !== undefined) fields.alerts = alerts; // { threshold, breaks: { name: bool } }
        if (calibration !== undefined) fields.calibration = sanitizeCalibration(calibration); // { breakName: offset } from logged sessions
        if (sweepModel !== undefined) fields.sweepModel = sanitizeSweepModel(sweepModel); // { breakName: [{h,p,d,sev}] } from logged sessions
        if (sweepAlert !== undefined) fields.sweepAlert = sanitizeSweepAlert(sweepAlert); // { enabled, hour, minProb }
        await storeSubscription(env, subscription, fields);
        return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });

      } else if (path === '/subscribe' && request.method === 'DELETE') {
        if (!env.PUSH_SUBSCRIPTIONS) {
          return new Response(JSON.stringify({ error: 'Push not configured' }), { status: 503, headers: corsHeaders });
        }
        const { endpoint } = await request.json();
        await deleteSubscription(env, endpoint);
        return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });

      } else if (path === '/auth/check' && request.method === 'POST') {
        const { passcode } = await request.json().catch(() => ({}));
        const ok = passValid(env, passcode);
        return new Response(JSON.stringify({ ok }), { status: ok ? 200 : 401, headers: corsHeaders });

      } else if (path === '/auth/register' && request.method === 'POST') {
        // New account: group code (invite) + unique name + chosen PIN → token.
        const { code, name, pin } = await request.json().catch(() => ({}));
        if (!passValid(env, code)) return new Response(JSON.stringify({ error: 'bad_code' }), { status: 401, headers: corsHeaders });
        const nm = String(name || '').trim();
        if (nm.length < 2 || nm.length > 24) return new Response(JSON.stringify({ error: 'bad_name' }), { status: 400, headers: corsHeaders });
        if (!/^\d{4,8}$/.test(String(pin || ''))) return new Response(JSON.stringify({ error: 'bad_pin' }), { status: 400, headers: corsHeaders });
        if (await getUser(env, nm)) return new Response(JSON.stringify({ error: 'name_taken' }), { status: 409, headers: corsHeaders });
        const { saltHex, hashHex } = await hashPin(pin);
        await putUser(env, { name: nm, salt: saltHex, pinHash: hashHex, createdAt: Date.now() });
        const token = env.AUTH_SECRET ? await makeToken(nm, env.AUTH_SECRET) : '';
        return new Response(JSON.stringify({ ok: true, name: nm, token }), { headers: corsHeaders });

      } else if (path === '/auth/login' && request.method === 'POST') {
        // Existing account: name + PIN → token. Generic 401 so we don't reveal
        // whether a name exists vs. a wrong PIN.
        const { name, pin } = await request.json().catch(() => ({}));
        const u = await getUser(env, name);
        if (!u) return new Response(JSON.stringify({ error: 'bad_login' }), { status: 401, headers: corsHeaders });
        const { hashHex } = await hashPin(pin, u.salt);
        if (!timingEq(hashHex, u.pinHash)) return new Response(JSON.stringify({ error: 'bad_login' }), { status: 401, headers: corsHeaders });
        const token = env.AUTH_SECRET ? await makeToken(u.name, env.AUTH_SECRET) : '';
        return new Response(JSON.stringify({ ok: true, name: u.name, token }), { headers: corsHeaders });

      } else if (path === '/sessions' && request.method === 'GET') {
        if (!env.PUSH_SUBSCRIPTIONS) {
          return new Response(JSON.stringify({ error: 'Session store not configured' }), { status: 503, headers: corsHeaders });
        }
        const sessions = await listSessions(env);
        return new Response(JSON.stringify({ sessions }), { headers: corsHeaders });

      } else if (path === '/sessions' && request.method === 'POST') {
        if (!env.PUSH_SUBSCRIPTIONS) {
          return new Response(JSON.stringify({ error: 'Session store not configured' }), { status: 503, headers: corsHeaders });
        }
        const body = await request.json();
        const incoming = Array.isArray(body) ? body : (body.sessions || []);
        // Per-user gate: a valid token is required, and the token's name is
        // stamped as each record's author so you can only log as yourself.
        // (Fail-open only if AUTH_SECRET is unset, so a missing secret can't
        // block all logging.)
        if (env.AUTH_SECRET) {
          const who = await verifyToken(request.headers.get('x-surfsesh-token'), env.AUTH_SECRET);
          if (!who) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
          for (const s of incoming) if (s && !s.deleted) s.user = who;
        }
        const count = await upsertSessions(env, incoming);
        return new Response(JSON.stringify({ ok: true, count }), { headers: corsHeaders });

      } else {
        return new Response(JSON.stringify({ error: 'Unknown endpoint' }), {
          status: 404,
          headers: corsHeaders,
        });
      }

      return new Response(JSON.stringify(data), { headers: corsHeaders });

    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: corsHeaders,
      });
    }
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(handleCron(env));
  },
};