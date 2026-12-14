import fs from 'fs';
import path from 'path';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';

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
 * Validate file magic bytes for PDF (%PDF) and DOCX (PK\x03\x04 ZIP header).
 */
export function validateFileSignature(buffer, ext) {
  if (!buffer || buffer.length < 4) return false;
  if (ext === '.pdf') {
    return buffer.subarray(0, 4).toString('ascii') === '%PDF';
  }
  if (ext === '.docx') {
    return buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04;
  }
  return false;
}

/**
 * Extract readable text from PDF or DOCX.
 */
export async function extractDocumentText(filePath, fileType) {
  const buffer = fs.readFileSync(filePath);
  if (fileType === 'PDF') {
    const data = await pdfParse(buffer);
    const text = (data.text || '').trim();
    return {
      text,
      pageCount: data.numpages || 1,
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

  throw new Error(`Unsupported file type: ${fileType}`);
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
