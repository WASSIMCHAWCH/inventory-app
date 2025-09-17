
const fs = require('fs');
const path = require('path');

// Helper to safely trim string values
function safeString(value) {
    return typeof value === 'string' ? value.trim() : (value != null ? String(value).trim() : null);
}

// Convert 'dd/mm/yyyy' to 'yyyy-mm-dd' or return NULL
function formatDate(dateStr) {
    const trimmed = safeString(dateStr);
    if (!trimmed || trimmed.toUpperCase() === 'NA') return 'NULL';
    const [day, month, year] = trimmed.split('/');
    if (!day || !month || !year || trimmed.length !== 10) return 'NULL';
    return `'${year}-${month}-${day}'`; // MySQL DATE format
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

// Load data.json
const rawData = fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8');
const items = JSON.parse(rawData);

const values = [];

items.forEach((item, index) => {
    try {
        const id = index + 1;

        const code = item.code ? `'${safeString(item.code).replace(/'/g, "''")}'` : 'NULL';
        const designation = item.designation ? `'${safeString(item.designation).replace(/'/g, "''")}'` : 'NULL';
        const lot = item.lot ? `'${safeString(item.lot).replace(/'/g, "''")}'` : 'NULL';

        const quantite_recu = isNaN(parseFloat(item.quantite_recu)) ? '0.000' : parseFloat(item.quantite_recu).toFixed(3);
        const quantite_restant = quantite_recu;

        const date_presemption = formatDate(item.date_presemption);
        const date_controle = formatDate(item.date_controle);
        const date_rcp = formatDate(item.date_rcp);
        const date_dlu = 'NULL';

        const status = mapStatus(item.status);
        const unite = item.unite && safeString(item.unite) !== '' ? `'${safeString(item.unite).replace(/'/g, "''")}'` : `'Un'`;

        const row = `(${id}, ${code}, ${designation}, ${lot}, ${quantite_recu}, ${quantite_restant}, ${date_presemption}, ${status}, ${date_controle}, ${date_dlu}, ${unite}, ${date_rcp})`;
        values.push(row);
    } catch (err) {
        console.error(`❌ Error at item ${index}:`, err);
    }
});


// ✅ Final SQL with ID included
const sql = `INSERT INTO articles (id, code, designation, lot, quantite_recu, quantite_restant, date_presemption, status, date_controle, date_dlu, unite, date_rcp)\nVALUES\n${values.join(',\n')};`;

// Save to file
fs.writeFileSync('insert_articles.sql', sql, 'utf8');
console.log('✅ SQL script with manual IDs generated: insert_articles.sql');



/*

const fs = require('fs');
const path = require('path');

// Helper to safely trim string values
function safeString(value) {
    return typeof value === 'string' ? value.trim() : (value != null ? String(value).trim() : null);
}

// Convert 'dd/mm/yyyy' to 'yyyy-mm-dd' or return NULL
function formatDate(dateStr) {
    const trimmed = safeString(dateStr);
    if (!trimmed || trimmed.toUpperCase() === 'NA') return 'NULL';
    const [day, month, year] = trimmed.split('/');
    if (!day || !month || !year || trimmed.length !== 10) return 'NULL';
    return `'${year}-${month}-${day}'`; // MySQL DATE format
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

// Load data.json
const rawData = fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8');
const items = JSON.parse(rawData);

const values = [];

items.forEach((item, index) => {
    try {
        const code = item.code ? `'${safeString(item.code)}'` : 'NULL';
        const designation = item.designation ? `'${safeString(item.designation)}'` : 'NULL' ;
        const lot = item.lot ? `'${safeString(item.lot)}'` : 'NULL';

        const quantite_recu = parseFloat(item.quantite_recu).toFixed(3);
        const quantite_restant = quantite_recu;

        const date_presemption = formatDate(item.date_presemption);
        const date_controle = formatDate(item.date_controle);
        const date_rcp = formatDate(item.date_rcp);
        const date_dlu = 'NULL'; // as requested

        const status = mapStatus(item.status);
        const unite = item.unite ? `'${safeString(item.unite)}'` : 'NULL' ;

        const row = `(${code}, ${designation}, ${lot}, ${quantite_recu}, ${quantite_restant}, ${date_presemption}, ${status}, ${date_controle}, ${date_dlu}, ${unite}, ${date_rcp})`;
        values.push(row);
    } catch (err) {
        console.error(`❌ Error at item ${index}:`, err);
    }
});

// Final SQL
const sql = `INSERT INTO articles (code, designation, lot, quantite_recu, quantite_restant, date_presemption, status, date_controle, date_dlu, unite, date_rcp)\nVALUES\n${values.join(',\n')};`;

// Save to file
fs.writeFileSync('insert_articles.sql', sql, 'utf8');
console.log('✅ SQL script generated in one INSERT: insert_articles.sql');


*/







