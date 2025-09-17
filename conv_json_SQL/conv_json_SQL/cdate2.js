const fs = require('fs');
const path = require('path');

function safeString(value) {
    return typeof value === 'string' ? value.trim() : (value != null ? String(value).trim() : null);
}

const MONTHS_FR = {
    'janv': '01', 'janvier': '01',
    'févr': '02', 'fevr': '02', 'février': '02',
    'mars': '03',
    'avr': '04', 'avril': '04',
    'mai': '05',
    'juin': '06',
    'juil': '07', 'juillet': '07',
    'août': '08', 'aout': '08',
    'sept': '09', 'septembre': '09',
    'oct': '10', 'octobre': '10',
    'nov': '11', 'novembre': '11',
    'déc': '12', 'dec': '12', 'décembre': '12'
};

// Helper to correct and normalize date formats
function normalizeDate(raw) {
    if (!raw) return null;

    const value = safeString(raw).toLowerCase().replace(/\./g, '').replace(/\s/g, '');

    // Already in DD/MM/YYYY format
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;

    // Fix dates like "27/03/20234"
    const matchLong = value.match(/^(\d{2})\/(\d{2})\/(\d{4,})$/);
    if (matchLong) {
        let [_, dd, mm, yyyy] = matchLong;
        yyyy = yyyy.slice(0, 4);
        return `${dd}/${mm}/${yyyy}`;
    }

    // Fix formats like "mars-34", "janv-23"
    const matchMonthYear = value.match(/^([a-zéû]+)-?(\d{2,4})$/i);
    if (matchMonthYear) {
        let [, monthStr, year] = matchMonthYear;
        const mm = MONTHS_FR[monthStr];
        if (mm) {
            const yyyy = year.length === 2 ? `20${year}` : year.slice(0, 4);
            return `01/${mm}/${yyyy}`;
        }
    }

    // Format like "1802/2026" → invalid
    return null;
}

// Load and process data
const filePath = path.join(__dirname, 'data.json');
const rawData = fs.readFileSync(filePath, 'utf8');
const items = JSON.parse(rawData);

// Update dates in items
const correctedItems = items.map((item, index) => {
    ['date_rcp', 'date_controle', 'date_presemption'].forEach(field => {
        const original = item[field];
        const fixed = normalizeDate(original);
        if (fixed) {
            item[field] = fixed;
        } else if (original && safeString(original).toUpperCase() !== 'NA') {
            console.log(`❌ Unfixable date at item ${index + 1}, code: ${item.code}, field: ${field}, value: "${original}"`);
        }
    });
    return item;
});

// Save corrected data
fs.writeFileSync(path.join(__dirname, 'data_corrected.json'), JSON.stringify(correctedItems, null, 2), 'utf8');

console.log('✅ Dates corrected and saved to data_corrected.json');