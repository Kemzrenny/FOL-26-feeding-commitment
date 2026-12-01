/**
 * FOL 2026 Feeding Commitments: receives submissions from the commitment page
 * and adds one row to the "Commitments" tab of this spreadsheet.
 *
 * Setup: Extensions > Apps Script in the FOL 2026 Feeding Commitments sheet,
 * paste this file, then Deploy > New deployment > Web app,
 * Execute as: Me, Who has access: Anyone. Copy the /exec URL into index.html (CONFIG.endpoint).
 */
const SPREADSHEET_ID = '';         // leave blank if this script lives inside the sheet (Extensions > Apps Script); otherwise paste the sheet's ID
const SHEET_NAME = 'Commitments';  // if no tab has this name, the script uses the tab whose H3 says "Item code"
const FIRST_DATA_ROW = 9;   // rows 1-8 hold the title, goal, committed, balance and header
const FIRST_ITEM_COL = 9;   // column I: first item column
const CODE_ROW = 3;         // item codes (01, 09, ...) sit in row 3 above each item column
// The number of item columns is read from row 3, so adding an item only needs a new column in the sheet.
const GOAL_ROW = 5;         // GOAL row
const COMMITTED_ROW = 6;    // COMMITTED row

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents || '{}');
    if (d.website) return json_({ ok: true });            // spam trap: real people leave this empty
    if (!d.name || !d.branch || !d.phone) return json_({ ok: false, error: 'Missing details' });

    const sh = findSheet_();
    if (!sh) return json_({ ok: false, error: 'Commitments tab not found' });
    const codes = itemCodes_(sh);
    const items = d.items || {};

    const row = [
      text_(d.name),
      text_(d.branch),
      'Pending',
      d.date ? new Date(d.date + 'T12:00:00') : '',
      "'" + text_(d.phone).replace(/^'+/, ''),
      text_(d.itemsText),
      num_(d.value),
      num_(d.cash)
    ];
    codes.forEach(function (c) { row.push(items[c] ? num_(items[c]) : ''); });
    row.push(text_(d.notes));
    row.push(new Date());

    const r = Math.max(sh.getLastRow() + 1, FIRST_DATA_ROW);
    sh.getRange(r, 1, 1, row.length).setValues([row]);
    return json_({ ok: true, row: r });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const sh = findSheet_();
  if (e && e.parameter && e.parameter.action === 'needs') {
    if (!sh) return json_({ ok: false, error: 'Commitments tab not found' });
    const codes = itemCodes_(sh);
    const goal = sh.getRange(GOAL_ROW, FIRST_ITEM_COL, 1, codes.length).getValues()[0];
    const done = sh.getRange(COMMITTED_ROW, FIRST_ITEM_COL, 1, codes.length).getValues()[0];
    const needs = {};
    codes.forEach(function (c, i) { if (c) needs[c] = { goal: Number(goal[i]) || 0, committed: Number(done[i]) || 0 }; });
    return json_({ ok: true, needs: needs });
  }
  return json_({ ok: !!sh, message: sh ? 'FOL 2026 commitments endpoint is live. Writing to tab: ' + sh.getName() : 'Endpoint is live, but the Commitments tab was not found.' });
}

function itemCodes_(sh) {
  const width = Math.max(1, sh.getLastColumn() - FIRST_ITEM_COL + 1);
  const row = sh.getRange(CODE_ROW, FIRST_ITEM_COL, 1, width).getDisplayValues()[0];
  const n = row.findIndex(function (c) { return !String(c).trim(); });
  return n === -1 ? row : row.slice(0, n);
}

function findSheet_() {
  const ss = SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActive();
  if (!ss) return null;
  const named = ss.getSheetByName(SHEET_NAME);
  if (named) return named;
  return ss.getSheets().find(function (t) {
    return String(t.getRange(CODE_ROW, FIRST_ITEM_COL - 1).getDisplayValue()).trim() === 'Item code';
  }) || null;
}

function text_(v) {
  let s = String(v == null ? '' : v).trim().slice(0, 3000);
  if (/^[=+\-@]/.test(s)) s = "'" + s;                  // stop text being read as a formula
  return s;
}
function num_(v) {
  const n = Number(String(v == null ? '' : v).replace(/[^0-9.]/g, ''));
  return isFinite(n) ? n : 0;
}
function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
