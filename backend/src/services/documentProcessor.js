import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';
import { createWorker } from 'tesseract.js';
import { pdf as pdfToImg } from 'pdf-to-img';

const CLAUSE_CATEGORIES = [
  { name: 'Payment', keywords: ['payment', 'fee', 'fees', 'invoice', 'compensation', 'salary', 'remuneration', 'billing', 'charge'] },
  { name: 'Renewal', keywords: ['renew', 'renewal', 'auto-renew', 'automatic renewal', 'extension'] },
  { name: 'Termination', keywords: ['termination', 'terminate', 'cancel', 'cancellation', 'notice period', 'severance'] },
  { name: 'Intellectual Property', keywords: ['intellectual property', 'ip', 'copyright', 'patent', 'trademark', 'ownership', 'work for hire', 'license'] },
  { name: 'Confidentiality', keywords: ['confidential', 'confidentiality', 'non-disclosure', 'nda', 'proprietary', 'secret'] },
  { name: 'Liability', keywords: ['liability', 'liable', 'limitation of liability', 'damages', 'consequential', 'cap'] },
  { name: 'Indemnification', keywords: ['indemnify', 'indemnification', 'hold harmless', 'defend'] },
  { name: 'Non-Compete', keywords: ['non-compete', 'noncompete', 'non-solicitation', 'restrictive covenant', 'exclusivity'] },
  { name: 'Refunds', keywords: ['refund', 'refunds', 'non-refundable', 'reimbursement', 'return policy'] },
  { name: 'Data Usage', keywords: ['data', 'privacy', 'personal information', 'gdpr', 'dpdp', 'collect', 'third-party', 'analytics'] },
  { name: 'Dispute Resolution', keywords: ['dispute', 'arbitration', 'mediation', 'litigation', 'jurisdiction', 'venue'] },
  { name: 'Governing Law', keywords: ['governing law', 'applicable law', 'laws of', 'construed in accordance'] },
];

/**
 * Validate file magic bytes for PDF, DOCX, JPG/JPEG, and PNG.
 */
export function validateFileSignature(buffer, ext) {
  if (!buffer || buffer.length < 4) return false;
  if (ext === '.pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (ext === '.docx') {
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === '.png') {
    return buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  }
  return false;
}

/**
 * Extract readable text from PDF, DOCX, JPG, or PNG.
 */
export async function extractDocumentText(filePath, fileType) {
  const buffer = fs.readFileSync(filePath);
  if (fileType === 'PDF') {
    const data = await pdfParse(buffer);
    let text = (data.text || '').trim();
    const pageCount = data.numpages || 1;

    // Fallback to Gemini Vision (if configured) or local OCR for scanned/image-based PDFs
    if (text.length < 20) {
      if ((process.env.AI_PROVIDER || '').toLowerCase() === 'gemini' && process.env.GEMINI_API_KEY) {
        try {
          text = await extractTextWithGeminiVision(filePath, 'application/pdf');
        } catch (geminiErr) {
          console.error('Gemini Vision PDF OCR error:', geminiErr.message);
        }
      }
      if (text.length < 20) {
        const worker = await createWorker('eng');
        try {
          const pageTexts = [];
          const document = await pdfToImg(filePath, { scale: 2 });
          for await (const imageBuffer of document) {
            const { data: ocrData } = await worker.recognize(imageBuffer, { rotateAuto: true });
            if (ocrData?.text) pageTexts.push(ocrData.text.trim());
          }
          text = pageTexts.join('\n\n').trim();
        } catch (ocrErr) {
          console.error('Scanned PDF OCR error:', ocrErr);
        } finally {
          await worker.terminate();
        }
      }
    }

    return {
      text,
      pageCount,
    };
  }

  if (fileType === 'DOCX') {
    const result = await mammoth.extractRawText({ buffer });
    const text = (result.value || '').trim();
    const estimatedPages = Math.max(1, Math.ceil(text.length / 3000));
    return {
      text,
      pageCount: estimatedPages,
    };
  }

  if (fileType === 'JPG' || fileType === 'PNG') {
    if ((process.env.AI_PROVIDER || '').toLowerCase() === 'gemini' && process.env.GEMINI_API_KEY) {
      try {
        const mimeType = fileType === 'PNG' ? 'image/png' : 'image/jpeg';
        const visionText = await extractTextWithGeminiVision(filePath, mimeType);
        if (visionText.length >= 20) {
          return { text: visionText, pageCount: 1 };
        }
      } catch (geminiErr) {
        console.error('Gemini Vision image OCR error:', geminiErr.message);
      }
    }
    const worker = await createWorker('eng');
    try {
      const { data } = await worker.recognize(filePath, { rotateAuto: true });
      return {
        text: (data.text || '').trim(),
        pageCount: 1,
      };
    } finally {
      await worker.terminate();
    }
  }

  throw new Error(`Unsupported file type: ${fileType}`);
}

/**
 * Extract text from a scanned PDF or image using Gemini Vision when configured.
 */
async function extractTextWithGeminiVision(filePath, mimeType) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return '';
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const base64Data = fs.readFileSync(filePath).toString('base64');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: 'Transcribe all contract text from this document accurately in reading order, preserving clause numbers and headings. Return only the extracted text.',
            },
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: { temperature: 0 },
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini Vision OCR failed: ${res.status}`);
  }
  const data = await res.json();
  return (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
}

/**
 * Classify a clause based on its text using keyword matching.
 */
export function classifyClauseCategory(text) {
  const lower = text.toLowerCase();
  for (const cat of CLAUSE_CATEGORIES) {
    if (cat.keywords.some((kw) => lower.includes(kw))) {
      return cat.name;
    }
  }
  return 'Other';
}

/**
 * Segment extracted document text into identifiable clauses.
 */
export function segmentClauses(text, totalPages = 1) {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!normalized) return [];

  // Split on numbered headings or double newlines
  const rawBlocks = normalized.split(/\n(?=\d+(?:\.\d+)*[\.\)]\s+[A-Z]|\b(?:ARTICLE|SECTION|CLAUSE)\s+\d+)|\n\n+/i);

  const clauses = [];
  let index = 1;
  const totalLen = normalized.length || 1;
  let runningLen = 0;

  for (const raw of rawBlocks) {
    const cleaned = raw.trim();
    runningLen += raw.length;
    if (cleaned.length < 25) continue; // skip tiny fragments / page numbers

    const numberMatch = cleaned.match(/^(\d+(?:\.\d+)*[\.\)]?|(?:ARTICLE|SECTION|CLAUSE)\s+\d+[:\.]?)/i);
    const clauseNumber = numberMatch ? numberMatch[1].replace(/[\.\)]$/, '') : `Clause ${index}`;
    const estimatedPage = Math.min(totalPages, Math.max(1, Math.ceil((runningLen / totalLen) * totalPages)));

    clauses.push({
      clause_number: clauseNumber,
      category: classifyClauseCategory(cleaned),
      clause_text: cleaned,
      page_number: estimatedPage,
    });
    index += 1;
  }

  // Fallback if document had no clear breaks
  if (clauses.length === 0 && normalized.length >= 25) {
    clauses.push({
      clause_number: 'Clause 1',
      category: classifyClauseCategory(normalized),
      clause_text: normalized,
      page_number: 1,
    });
  }

  return clauses;
}
