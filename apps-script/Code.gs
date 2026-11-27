const SHEET_NAME = "Hoja 1";
const PRICE_ADULT = 35000;
const PRICE_CHILD = 15000;

function sanitizeForSheet(value, fallback = "-") {
  if (value === null || value === undefined) return fallback;
  const str = String(value).trim();
  if (!str) return fallback;
  return /^[=+\-@\t\r]/.test(str) ? "'" + str : str;
}

function clampCount(value) {
  const num = parseInt(value, 10);
  if (isNaN(num) || num < 0) return 0;
  return Math.min(num, 20);
}

/*
 * Columnas (fila 1 del Sheet):
 *  A Fecha | B Nombre | C Asiste | D Mayores | E Menores | F Total a Pagar |
 *  G Sin restricciones | H Menú Celíaco | I Menú Vegetariano | J Menú Vegano |
 *  K Aclaraciones | L Pagado (checkbox)
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const data = JSON.parse(e.postData.contents);

    // --- FORMATO DE FECHA (ej: 22/08/2026, 20:30) ---
    const opcionesFecha = {
      timeZone: "America/Argentina/Buenos_Aires",
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    const fecha = new Date().toLocaleString("es-AR", opcionesFecha);
    // ------------------------------------------------

    const asisteStr = data.asiste === "Sí" ? "Sí" : "No";
    const mayores = asisteStr === "Sí" ? clampCount(data.mayores) : 0;
    const menores = asisteStr === "Sí" ? clampCount(data.menores) : 0;
    const total = (mayores * PRICE_ADULT) + (menores * PRICE_CHILD);

    const sinRestricciones = asisteStr === "Sí" ? clampCount(data.sinRestricciones) : 0;
    const celiaco = asisteStr === "Sí" ? clampCount(data.celiaco) : 0;
    const vegetariano = asisteStr === "Sí" ? clampCount(data.vegetariano) : 0;
    const vegano = asisteStr === "Sí" ? clampCount(data.vegano) : 0;

    const rowData = [
      fecha,
      sanitizeForSheet(data.nombre, "-"),
      asisteStr,
      mayores,
      menores,
      total,
      sinRestricciones,
      celiaco,
      vegetariano,
      vegano,
      sanitizeForSheet(data.aclaraciones, "-")
    ];

    // Inserta los datos en la nueva fila
    sheet.appendRow(rowData);

    // --- CASILLA DE PAGADO (columna L = 12, solo si asiste) ---
    if (asisteStr === "Sí") {
      const lastRow = sheet.getLastRow();
      sheet.getRange(lastRow, 12).insertCheckboxes();
    }
    // ------------------------------------------

    return ContentService.createTextOutput(JSON.stringify({ "status": "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ "status": "error", "message": error.message }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {}
  }
}
