const fs = require('fs');
const path = require('path');

// --- Helper functions ---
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

// Normalize and correct date formats
function normalizeDate(raw) {
    if (!raw) return null;
    const value = safeString(raw).toLowerCase().replace(/\./g, '').replace(/\s/g, '');
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return value;
    const matchLong = value.match(/^(\d{2})\/(\d{2})\/(\d{4,})$/);
    if (matchLong) {
        let [_, dd, mm, yyyy] = matchLong;
        yyyy = yyyy.slice(0, 4);
        return `${dd}/${mm}/${yyyy}`;
    }
    const matchMonthYear = value.match(/^([a-zéû]+)-?(\d{2,4})$/i);
    if (matchMonthYear) {
        let [, monthStr, year] = matchMonthYear;
        const mm = MONTHS_FR[monthStr];
        if (mm) {
            const yyyy = year.length === 2 ? `20${year}` : year.slice(0, 4);
            return `01/${mm}/${yyyy}`;
        }
    }
    return null;
}

// Convert 'dd/mm/yyyy' to 'yyyy-mm-dd' or return NULL for SQL
function formatDate(dateStr) {
    const trimmed = safeString(dateStr);
    if (!trimmed || trimmed.toUpperCase() === 'NA') return 'NULL';
    const [day, month, year] = trimmed.split('/');
    if (!day || !month || !year || trimmed.length !== 10) return 'NULL';
    return `'${year}-${month}-${day}'`;
}

// Map status to SQL enum values
function mapStatus(status) {
    switch (status?.toUpperCase()) {
        case 'A': return "'accepte'";
        case 'Q': return "'quarantaine'";
        case 'R': return "'refuse'";
        case 'AD': return "'AD'";
        default: return "'accepte'";
    }
}

// --- Step 1: Load and correct data ---
const filePath = path.join(__dirname, 'data.json');
const rawData = fs.readFileSync(filePath, 'utf8');
const items = JSON.parse(rawData);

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

fs.writeFileSync(path.join(__dirname, 'data_corrected.json'), JSON.stringify(correctedItems, null, 2), 'utf8');
console.log('✅ Dates corrected and saved to data_corrected.json');

// --- Step 2: Validate dates ---
correctedItems.forEach((item, index) => {
    const fieldsToCheck = ['date_rcp', 'date_controle', 'date_presemption'];
    const invalidDates = fieldsToCheck.filter(field => {
        const value = safeString(item[field]);
        return value && value.length !== 10 && value.toUpperCase() !== 'NA';
    });
    if (invalidDates.length > 0) {
        console.log(`❌ Invalid date format in item ${index + 1}:`);
        console.log(`Code: ${item.code}`);
        invalidDates.forEach(field => {
            console.log(`  → ${field}: "${item[field]}"`);
        });
        console.log('---');
    }
});

// --- Step 3: Generate SQL insert script ---
const values = [];
correctedItems.forEach((item, index) => {
    try {
        const id = index + 1;
        const code = item.code ? `'${safeString(item.code).replace(/'/g, "''")}'` : 'NULL';
        const rawDesignation = item.designation;
        const designation = `'${(rawDesignation != null ? String(rawDesignation) : '').replace(/'/g, "''")}'`;
        const lot = item.lot ? `'${safeString(item.lot).replace(/'/g, "''")}'` : 'NULL';
        const quantite_recu = isNaN(parseFloat(item.quantite_recu)) ? '0.000' : parseFloat(item.quantite_recu).toFixed(3);
        const quantite_restant = quantite_recu;
        const date_presemption = formatDate(item.date_presemption);
        const date_controle = formatDate(item.date_controle);
        const date_rcp = formatDate(item.date_rcp);
        const date_dlu = 'NULL';
        const status = mapStatus(item.status);
        const unite = item.unite && safeString(item.unite) !== '' ? `'${safeString(item.unite).replace(/'/g, "''")}'` : `'Un'`;
        const condition_stockage = item.condition_stockage && safeString(item.condition_stockage) !== '' ? `'${safeString(item.condition_stockage).replace(/'/g, "''")}'` : 'NULL';
        const row = `(${id}, ${code}, ${designation}, ${lot}, ${quantite_recu}, ${quantite_restant}, ${date_presemption}, ${status}, ${date_controle}, ${unite}, ${date_rcp} , ${condition_stockage}  )`;
        values.push(row);
    } catch (err) {
        console.error(`❌ Error at item ${index}:`, err);
    }
});

const sql = `INSERT INTO articles (id, code, designation, lot, quantite_recu, quantite_restant, date_presemption, status, date_controle, unite, date_rcp, condition_stockage)\nVALUES\n${values.join(',\n')};`;
fs.writeFileSync('insert_articles.sql', sql, 'utf8');
console.log('✅ SQL script with manual IDs generated: insert_articles.sql'); 