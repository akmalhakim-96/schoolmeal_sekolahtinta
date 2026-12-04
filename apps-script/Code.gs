/**
 * School Meal – Sekolah Tinta: API for the website (GitHub Pages).
 * Install in the Google Sheet: Extensions → Apps Script → paste this file → Deploy → Web app.
 *
 * ?action=years            → list of years
 * ?q=nama&year=2026        → matching students (max 30) with status per month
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
  var results = y.students.filter(function (s) {
    var n = s.n.toLowerCase();
    return words.every(function (w) { return n.indexOf(w) > -1; });
  }).slice(0, MAX_RESULTS);
  return { year: y.year, months: y.months, results: results };
}
