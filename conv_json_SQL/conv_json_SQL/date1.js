

const fs = require('fs');
const path = require('path');



// Helper to safely trim string values
function safeString(value) {
    return typeof value === 'string' ? value.trim() : (value != null ? String(value).trim() : null);
}



// Read and parse data.json
const rawData = fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8');
const items = JSON.parse(rawData);




items.forEach((item, index) => {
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












