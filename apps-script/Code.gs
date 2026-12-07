/**
 * School Meal – Sekolah Tinta: API for the website (GitHub Pages).
 * Install in the Google Sheet: Extensions → Apps Script → paste this file → Deploy → Web app.
 *
 * ?action=years            → list of years
 * ?q=nama&year=2026        → matching students (max 30, spelling-tolerant) with status per month
 */

// Tabs that are read: "MEAL SUBSCRIBER 2026", "MEAL SUBSCRIBER 2025", ...
var SHEET_PATTERN = /^MEAL SUBSCRIBER (\d{4})$/i;
var MAX_RESULTS = 30;

function doGet(e) {
  var p = (e && e.parameter) || {};
  var out;
  try {
    var years = loadYears_();
    if (p.action === 'years') {
      out = { years: years.map(function (y) { return y.year; }) };
    } else {
      out = search_(years, String(p.q || ''), String(p.year || ''));
    }
  } catch (err) {
    out = { error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

function loadYears_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('years');
  if (hit) return JSON.parse(hit);

  var years = [];
  SpreadsheetApp.getActiveSpreadsheet().getSheets().forEach(function (sh) {
    var m = sh.getName().trim().match(SHEET_PATTERN);
    if (!m) return;
    var parsed = parseSheet_(sh.getDataRange().getDisplayValues());
    if (parsed) { parsed.year = m[1]; years.push(parsed); }
  });
  years.sort(function (a, b) { return b.year.localeCompare(a.year); });

  var json = JSON.stringify(years);
  if (json.length < 90000) cache.put('years', json, 60); // cache for 1 minute only
  return years;
}

function tidy_(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }

function status_(v) {
  var t = tidy_(v);
  if (t.indexOf('✅') > -1 || t.indexOf('✔') > -1) return 'yes';
  if (t.indexOf('❌') > -1 || t.indexOf('✖') > -1) return 'no';
  return '';
}

/** Find the header row with "Name" & "Class"; month columns are the other columns after it. */
function parseSheet_(rows) {
  var skip = { status: 1, no: 1, 'class': 1, name: 1 };
  for (var h = 0; h < rows.length; h++) {
    var lower = rows[h].map(function (c) { return tidy_(c).toLowerCase(); });
    var nameI = lower.indexOf('name'), classI = lower.indexOf('class');
    if (nameI < 0 || classI < 0) continue;

    var months = [];
    for (var i = 0; i < lower.length; i++) {
      if (!lower[i]) { if (months.length) break; continue; }
      if (!skip[lower[i]]) months.push({ i: i, label: tidy_(rows[h][i]) });
    }

    var byKey = {}, students = [];
    for (var r = h + 1; r < rows.length; r++) {
      var name = tidy_(rows[r][nameI]);
      if (!name) continue;
      var klass = tidy_(rows[r][classI]);
      var s = months.map(function (m) { return status_(rows[r][m.i]); });
      var key = (name + '|' + klass).toLowerCase();
      if (byKey[key]) { // duplicate name: merge
        byKey[key].s = byKey[key].s.map(function (o, k) { return o || s[k]; });
      } else {
        byKey[key] = { n: name, c: klass, s: s };
        students.push(byKey[key]);
      }
    }
    return { months: months.map(function (m) { return m.label; }), students: students };
  }
  return null;
}

function search_(years, q, year) {
  var y = years.filter(function (x) { return x.year === year; })[0] || years[0];
  if (!y) return { error: 'No "MEAL SUBSCRIBER <year>" tab found.' };
  var words = tidy_(q).toLowerCase().split(' ').filter(String);
  if (tidy_(q).length < 2) return { year: y.year, months: y.months, results: [] };

  var scored = [];
  y.students.forEach(function (s) {
    var score = matchScore_(words, s.n);
    if (score >= 0) scored.push({ s: s, score: score });
  });
  // Exact matches first, then the closest spelling
  scored.sort(function (a, b) { return a.score - b.score || a.s.n.localeCompare(b.s.n); });
  var results = scored.slice(0, MAX_RESULTS).map(function (x) { return x.s; });
  return { year: y.year, months: y.months, results: results };
}

/* ===== Spelling-tolerant search ===== */

/** Sound-alike key: "Zhareeff" and "Zhariff" both become "zharif". */
function soundKey_(w) {
  return w.toLowerCase().replace(/[^a-z]/g, '')
    .replace(/ph/g, 'f').replace(/q/g, 'k').replace(/ck/g, 'k')
    .replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/y/g, 'i')
    .replace(/(.)\1+/g, '$1');               // double letters → single
}

/** Number of single-letter edits (add, remove, change, swap two letters) to turn a into b. */
function editDistance_(a, b) {
  var d = [], i, j;
  for (i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (j = 0; j <= b.length; j++) { d[0][j] = j; }
  for (i = 1; i <= a.length; i++) {
    for (j = 1; j <= b.length; j++) {
      var cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/** How many mistakes are allowed for a typed word of this length. */
function allowed_(len) { return len < 4 ? 0 : len < 7 ? 1 : 2; }

/** Score of one typed word against one name word: -1 = no match, 0 = best. */
function wordScore_(qw, nw) {
  if (nw.indexOf(qw) > -1) return 0;
  var kq = soundKey_(qw), kn = soundKey_(nw);
  if (!kq) return -1;
  if (kn.indexOf(kq) === 0) return 1;
  var d = Math.min(editDistance_(kq, kn), editDistance_(kq, kn.slice(0, kq.length)));
  return d <= allowed_(kq.length) ? 1 + d : -1;
}

/** Every typed word must match some word of the name. Returns -1 when it does not. */
function matchScore_(words, name) {
  var full = name.toLowerCase();
  var parts = full.split(/[\s'`-]+/).filter(String);
  var total = 0;
  for (var i = 0; i < words.length; i++) {
    if (full.indexOf(words[i]) > -1) continue;  // exact text: score 0
    var best = -1;
    for (var j = 0; j < parts.length; j++) {
      var sc = wordScore_(words[i], parts[j]);
      if (sc > -1 && (best < 0 || sc < best)) best = sc;
    }
    if (best < 0) return -1;
    total += best;
  }
  return total;
}
