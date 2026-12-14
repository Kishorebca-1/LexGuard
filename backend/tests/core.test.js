import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateFileSignature,
  classifyClauseCategory,
  segmentClauses,
} from '../src/services/documentProcessor.js';
import { calculateRiskScore, analyzeDocumentClauses } from '../src/services/aiService.js';

test('validateFileSignature validates PDF and DOCX magic bytes', () => {
  assert.equal(validateFileSignature(Buffer.from('%PDF-1.4'), '.pdf'), true);
  assert.equal(validateFileSignature(Buffer.from('NOTPDF'), '.pdf'), false);
  assert.equal(validateFileSignature(Buffer.from([0x50, 0x4b, 0x03, 0x04]), '.docx'), true);
  assert.equal(validateFileSignature(Buffer.from([0x00, 0x00, 0x00, 0x00]), '.docx'), false);
});

test('segmentClauses extracts numbered clauses and classifies categories', () => {
  const sample = `
1. Payment Terms
The Client shall pay all invoices within 30 days of receipt.

2. Automatic Renewal
This agreement shall automatically renew for successive 1-year terms unless cancelled 60 days prior.
`;
  const clauses = segmentClauses(sample, 2);
  assert.equal(clauses.length, 2);
  assert.equal(clauses[0].category, 'Payment');
  assert.equal(clauses[1].category, 'Renewal');
});

test('calculateRiskScore computes score and overall_risk', () => {
  const res = calculateRiskScore([
    { risk_level: 'High Risk' },
    { risk_level: 'Safe' },
  ]);
  assert.equal(res.overall_risk, 'Elevated');
  assert.ok(res.risk_score > 0);
});

test('analyzeDocumentClauses runs in mock mode with Contract Intelligence', async () => {
  process.env.AI_PROVIDER = 'mock';
  const clauses = [
    {
      id: '11111111-1111-1111-1111-111111111111',
      clause_number: '1',
      category: 'Renewal',
      clause_text: 'This agreement has an automatic renewal unless cancelled in writing.',
    },
    {
      id: '22222222-2222-2222-2222-222222222222',
      clause_number: '2',
      category: 'Termination',
      clause_text: 'Termination requires 60 days prior written notice.',
    },
  ];
  const result = await analyzeDocumentClauses(clauses, 'SaaS Terms of Service', 'India');
  assert.equal(result.clause_findings.length, 2);
  assert.ok(result.cross_clause_findings.length >= 1);
  assert.equal(result.ai_provider, 'mock');
});
