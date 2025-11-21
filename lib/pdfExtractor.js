const pdf = require('pdf-parse');

async function extractTextFromPDF(buffer) {
    try {
        const data = await pdf(buffer);
        return data.text || '';
    } catch (error) {
        throw new Error(`PDF parsing failed: ${error.message}`);
    }
}

module.exports = extractTextFromPDF;
