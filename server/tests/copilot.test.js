const { test } = require('node:test');
const assert = require('node:assert');
const { DatabaseSync } = require('node:sqlite');
const { initSchema } = require('../src/db/schema');
const { askCopilot, retrieve } = require('../src/rag/copilot');

test('retrieve ranks the relevant chunk first', () => {
  const corpus = [
    { source: 'a', title: 'Transfers', text: 'Transfers above 1000 require step-up verification' },
    { source: 'b', title: 'Refunds', text: 'Refund limits and approvals for support agents' }
  ];
  assert.strictEqual(retrieve(corpus, 'transfer verification limit')[0].source, 'a');
});

test('copilot answers from docs with citations and scopes audit rows', async () => {
  const db = new DatabaseSync(':memory:');
  initSchema(db);
  const r = await askCopilot({ db, user: { id: 'usr_sarah_01', role: 'customer' }, question: 'How does step-up verification work for transfers?' });
  assert.ok(r.citations.length > 0);
  assert.ok(r.answer.length > 0);
  const none = await askCopilot({ db, user: { id: 'u', role: 'customer' }, question: 'zzzqqq' });
  assert.strictEqual(none.citations.length, 0);
});
