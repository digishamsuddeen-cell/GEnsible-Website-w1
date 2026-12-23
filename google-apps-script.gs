/**
 * GENSIBLE orders -> Google Sheets
 * Paste into Extensions > Apps Script on your sheet, set SECRET in
 * Project Settings > Script Properties, then deploy as a web app. See SETUP.md.
 */
var HEADERS = ['Order ID', 'Date & Time', 'Customer Name', 'Phone Number', 'Email', 'Product Name', 'SKU', 'Size', 'Colour', 'Quantity',
  'Product Price', 'Shipping Charge', 'Total Amount', 'Address', 'City', 'State', 'PIN Code', 'Payment Method', 'Payment Status', 'Order Status'];
var NUMERIC = { 'Quantity': 1, 'Product Price': 1, 'Shipping Charge': 1, 'Total Amount': 1 };
var SHEET_NAME = 'Orders';

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || body.secret !== secret) return reply({ ok: false, error: 'The secret does not match.' });
    if (!body.rows || !body.rows.length) return reply({ ok: true, added: 0, updated: 0 });
    lock.waitLock(20000);

    var book = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
      sheet.setFrozenRows(1);
    }

    // Order ID + SKU identifies a row, so sending an order twice updates it instead of duplicating it.
    var last = sheet.getLastRow(), index = {};
    if (last > 1) {
      var ids = sheet.getRange(2, 1, last - 1, 7).getValues();
      for (var i = 0; i < ids.length; i++) index[ids[i][0] + '|' + ids[i][6]] = i + 2;
    }
    var added = 0, updated = 0;
    body.rows.forEach(function (row) {
      var values = HEADERS.map(function (h) { return clean(row[h], NUMERIC[h]); });
      var key = row['Order ID'] + '|' + row['SKU'];
      var at = index[key];
      if (at) updated++;
      else { at = sheet.getLastRow() + 1; index[key] = at; added++; }
      sheet.getRange(at, 1, 1, HEADERS.length).setNumberFormats([HEADERS.map(function (h) { return NUMERIC[h] ? '0' : '@'; })]).setValues([values]);
    });
    SpreadsheetApp.flush();
    return reply({ ok: true, added: added, updated: updated });
  } catch (err) {
    return reply({ ok: false, error: String(err && err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) {}
  }
}

// Customer text must never run as a formula.
function clean(v, numeric) {
  if (v === null || v === undefined || v === '') return '';
  if (numeric) return Number(v);
  v = String(v);
  return /^[=+\-@\t\r]/.test(v) ? "'" + v : v;
}

function reply(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
