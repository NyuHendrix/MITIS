const fs = require('fs');
const path = require('path');
const XLSX = require('xlsx');
const { chatCompletion } = require('../services/deepseekClient');
const { analyzeWorkbook } = require('../services/excelAnalyzer');
const { fetchUnreadExcelEmails } = require('../services/imapService');

function formatOutput(analysisResult, format = 'markdown') {
  if (format === 'json') {
    return JSON.stringify(analysisResult, null, 2);
  }
  if (format === 'excel') {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet([{
      correo: analysisResult.subject,
      archivo: analysisResult.fileName,
      resumen: analysisResult.aiAnalysis,
    }]);
    XLSX.utils.book_append_sheet(wb, ws, 'Analisis');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  }
  return [
    `# Análisis de ${analysisResult.fileName}`,
    `**Correo:** ${analysisResult.subject} (${analysisResult.from})`,
    '',
    analysisResult.aiAnalysis,
  ].join('\n');
}

async function analyzeEmailAttachment(email, attachment, outputFormat = 'markdown') {
  const extracted = analyzeWorkbook(attachment.filePath);
  const prompt = [
    'Analiza los siguientes datos extraídos de un archivo Excel adjunto por correo.',
    'Incluye: 1) Resumen ejecutivo, 2) Métricas principales, 3) Tendencias, 4) Anomalías, 5) Hallazgos relevantes, 6) Preguntas o supuestos si falta contexto.',
    `Asunto del correo: ${email.subject}`,
    `Datos extraídos: ${JSON.stringify(extracted)}`,
  ].join('\n\n');

  const aiResponse = await chatCompletion({
    messages: [
      { role: 'system', content: 'Eres un analista de datos experto. Responde de forma clara y estructurada.' },
      { role: 'user', content: prompt },
    ],
  });

  return {
    subject: email.subject,
    from: email.from,
    fileName: attachment.originalName,
    extracted,
    aiAnalysis: aiResponse.content,
    formatted: formatOutput({
      subject: email.subject,
      from: email.from,
      fileName: attachment.originalName,
      aiAnalysis: aiResponse.content,
    }, outputFormat),
  };
}

async function runEmailAgent({
  tempDir = path.resolve(__dirname, '../../tmp/email-agent'),
  outputDir = path.resolve(__dirname, '../../tmp/email-agent-output'),
  stateFile = path.resolve(__dirname, '../../tmp/email-agent/processed.json'),
  outputFormat = 'markdown',
  maxBytes,
} = {}) {
  fs.mkdirSync(outputDir, { recursive: true });
  const emails = await fetchUnreadExcelEmails({ tempDir, stateFile, maxBytes });
  const reports = [];

  for (const email of emails) {
    for (const attachment of email.attachments) {
      const report = await analyzeEmailAttachment(email, attachment, outputFormat);
      const ext = outputFormat === 'json' ? 'json' : outputFormat === 'excel' ? 'xlsx' : 'md';
      const outPath = path.join(outputDir, `${attachment.hash}-${attachment.originalName}.${ext}`);
      fs.writeFileSync(outPath, report.formatted);
      reports.push({ ...report, outputPath: outPath });
    }
  }

  return reports;
}

module.exports = {
  formatOutput,
  analyzeEmailAttachment,
  runEmailAgent,
};
