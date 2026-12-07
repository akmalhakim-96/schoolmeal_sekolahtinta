# School Meal – Sekolah Tinta

Website ringkas untuk cikgu: cari nama murid → klik nama → nampak status school meal setiap bulan
(✅ Ambil / ❌ Tidak ambil / Tiada rekod), dengan pilihan tahun.

**GitHub hanya simpan UI.** Data dibaca terus dari Google Sheet melalui Google Apps Script,
jadi bila sheet dikemas kini, website terus nampak perubahan (dalam ~1 minit). Tiada data murid dalam repo ini.

## Fail
- `index.html` – website (GitHub Pages)
- `apps-script/Code.gs` – API yang baca Google Sheet

## Setup (sekali sahaja)

### 1. Pastikan fail ialah Google Sheet (bukan .xlsx)
Fail sekarang `School Meal Sekolah Tinta.xlsx` ialah Excel. Apps Script hanya boleh baca Google Sheet:
buka fail → **File → Save as Google Sheets**. Guna salinan Google Sheet itu untuk kemas kini seterusnya.

Tab yang dibaca mesti bernama `MEAL SUBSCRIBER <tahun>` (contoh `MEAL SUBSCRIBER 2026`), dengan baris
header yang ada kolum **Class** dan **Name**, diikuti kolum bulan (Jan - March, Apr - May, ...).
Tahun baru? Cuma tambah tab `MEAL SUBSCRIBER 2027` — website akan keluar pilihan 2027 sendiri.

### 2. Pasang Apps Script
1. Dalam Google Sheet: **Extensions → Apps Script**.
2. Padam kod sedia ada, tampal isi `apps-script/Code.gs`, Save.
3. **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Authorize, kemudian salin **Web app URL** (berakhir dengan `/exec`).

### 3. Sambung website
Dalam `index.html`, tukar baris:
```js
const SCRIPT_URL = "PASTE_APPS_SCRIPT_URL_HERE";
```
kepada URL tadi, commit & push.

### 4. Hidupkan GitHub Pages
Repo → **Settings → Pages** → Source: *Deploy from a branch* → pilih branch & folder `/ (root)` → Save.
Link website: `https://<username>.github.io/schoolmeal_sekolahtinta/`

> Kalau ubah `Code.gs` kemudian, buat **Deploy → Manage deployments → Edit → New version** supaya URL kekal sama.

## One Stop Center
School Meal ialah sebahagian daripada **One Stop Center Sekolah Tinta**
(https://akmalhakim-96.github.io/OneStopCenter/). Website ini ada kad "Part of One Stop Center",
dan One Stop Center patut ada link ke https://schoolmeal.sekolahtinta.my.

## Nota privasi
API hanya pulangkan nama yang dicari (min. 2 huruf, maks. 30 keputusan), bukan senarai penuh,
dan website ditanda `noindex` supaya tidak masuk Google Search. Sesiapa yang ada link masih boleh mencari,
jadi kongsi link dengan cikgu sahaja.
