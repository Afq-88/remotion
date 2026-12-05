/**
 * RSVP receiver — Google Apps Script bound to a Google Sheet.
 * Setup: see README → "RSVP backend". Deploy as Web app (Execute as: Me, Access: Anyone).
 */
const SHEET_NAME = 'RSVP';
const HEADERS = ['Updated', 'Slug', 'Token', 'Name', 'Attending', 'Seats', 'Message', 'Lang'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const d = JSON.parse(e.postData.contents);
    const sh = getSheet_();
    const row = [new Date(), clean_(d.slug), clean_(d.token), clean_(d.name), d.attending ? 'YES' : 'NO',
      d.attending ? Math.min(Number(d.seats) || 1, 20) : 0, clean_(d.message), clean_(d.lang)];
    // one row per guest token → a guest can change their answer
    const key = row[2];
    let target = -1;
    if (key) {
      const vals = sh.getRange(2, 2, Math.max(sh.getLastRow() - 1, 1), 2).getValues();
      for (let i = 0; i < vals.length; i++) if (vals[i][0] === row[1] && vals[i][1] === key) { target = i + 2; break; }
    }
    if (target > 0) sh.getRange(target, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return json_({ ok: true, service: 'rsvp' }); }

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) { sh = ss.insertSheet(SHEET_NAME); sh.appendRow(HEADERS); sh.setFrozenRows(1); }
  return sh;
}
// Prevent spreadsheet formula injection from guest-supplied text.
function clean_(v) { v = String(v == null ? '' : v).slice(0, 500); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
