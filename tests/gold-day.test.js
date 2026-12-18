const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp, debt, backup, seed, plain } = require('./helpers');

function sampleDay() {
  return {
    id: 'day1', name: 'Altın günü', startMonth: '2026-11', dueDay: 21, currency: 'GOLD_GRAM',
    versions: [{ effectiveMonth: '2026-11', slots: [
      { id: 's1', name: 'Ahmet', amount: 2, isMine: false },
      { id: 's2', name: 'Gün bende', amount: 2, isMine: true },
      { id: 's3', name: 'Mehmet', amount: 3, isMine: false }
    ] }], paidMonths: {}, receivedMonths: {}
  };
}

test('gold stays outside cash income while gold debt converts to approximate TRY', () => {
  const app = createApp();
  const data = backup([debt({ currency: 'GOLD_GRAM', installmentAmount: 2, totalAmount: 2, installmentCount: 1 })]);
  data.gold = { gram: 20, quarter: 7, prices: { gram: 5000, quarter: 8500 } };
  seed(app, data);
  assert.deepEqual(plain(app.context.getEffectiveIncomeByCurrency('2026-11')), {});
  assert.equal(app.context.totalInTL({ GOLD_GRAM: 2 }), null, 'TRY conversion preference is intentionally required for summaries');
  assert.equal(app.context.approximateTL(2, 'GOLD_GRAM'), 10000);
  assert.equal(app.context.formatMoney(2, 'GOLD_GRAM'), '2 gr');
});

test('paying a cash debt with held gold uses the entered gram sale price and undo restores holdings', async () => {
  const app = createApp();
  const data = backup([debt({ installmentCount: 1, totalAmount: 100, installmentAmount: 100 })]);
  data.gold = { gram: 5, quarter: 0, prices: { gram: 5000, quarter: 0 } };
  seed(app, data);
  app.context.startPay('debt1', 0, 'full');
  app.context.confirmPaySource('gold_holdings');
  app.document.getElementById('gold-payment-unit-price').value = '100';
  app.context.setGoldPaymentRateMode('manual');
  app.context.submitGoldPayment();
  assert.equal(app.run('gold.gram'), 4);
  assert.equal(app.run('payments[0].source'), 'gold_holdings');
  assert.equal(app.run('payments[0].goldUnitPrice'), 100);
  await app.context.undoPayment(app.run('payments[0].id'));
  assert.equal(app.run('gold.gram'), 5);
  assert.equal(app.run('debts[0].paidInstallments'), 0);
});

test('salary payment of a gold debt uses actual TRY paid, not the approximate quote', () => {
  const app = createApp();
  const data = backup([debt({ currency: 'GOLD_GRAM', installmentCount: 1, installmentAmount: 2, totalAmount: 2 })]);
  data.gold = { gram: 0, quarter: 0, prices: { gram: 5000, quarter: 0 }, updatedAt: null };
  seed(app, data);
  app.context.startPay('debt1', 0, 'full');
  app.context.confirmPaySource('salary');
  assert.equal(app.document.getElementById('cash-payment-amount').value, 10000);
  app.document.getElementById('cash-payment-amount').value = '9750';
  app.context.submitCashPayment();
  assert.equal(app.run('adjustments[0].amount'), 9750);
  assert.equal(app.run("adjustments[0].currency"), 'TRY');
  assert.equal(app.run('payments[0].cashAmount'), 9750);
});

test('day schedule supports different shares, multiple owned turns and versioned edits', () => {
  const app = createApp();
  const data = backup([]); data.days = [sampleDay()]; seed(app, data);
  const nov = plain(app.context.getDayMonthInfo(app.run('days[0]'), '2026-11'));
  assert.equal(nov.recipient.name, 'Ahmet');
  assert.equal(nov.outgoing, 2);
  const dec = plain(app.context.getDayMonthInfo(app.run('days[0]'), '2026-12'));
  assert.equal(dec.recipient.isMine, true);
  assert.equal(dec.outgoing, 0);
  assert.equal(dec.incoming, 5);
  app.run("days[0].versions.push({effectiveMonth:'2026-12',slots:[{id:'n1',name:'Gün bende',amount:4,isMine:true},{id:'n2',name:'Veli',amount:1,isMine:false},{id:'n3',name:'Gün bende',amount:2,isMine:true}]});");
  assert.equal(app.context.getDayMonthInfo(app.run('days[0]'), '2026-11').outgoing, 2, 'past month keeps original version');
  assert.equal(app.context.getDayMonthInfo(app.run('days[0]'), '2026-12').outgoing, 0, 'owned turns never create an internal household payment');
});

test('gold and day records survive backup validation and sync payload', () => {
  const app = createApp(); const data = backup([]);
  data.gold = { gram: 20, quarter: 7, prices: { gram: 5000, quarter: 8500 } };
  data.days = [sampleDay()];
  const valid = app.context.validateBackup(data);
  seed(app, valid);
  const payload = plain(app.context.buildSyncPayload());
  assert.equal(payload.gold.gram, 20);
  assert.equal(payload.days[0].versions[0].slots.length, 3);
});

test('official Ahlatcı XAU selling rate drives gram and derived quarter values', async () => {
  const app = createApp();
  app.context.window.Capacitor = { Plugins: { CapacitorHttp: { async get() { return { data: '<table><tr><th scope="row"> XAU</th><td> 6000.0000</td><td> 6100.0000</td></tr></table>' }; } } } };
  await app.context.refreshGoldRates(true);
  assert.equal(app.context.goldPrice('GOLD_GRAM'), 6100);
  assert.ok(Math.abs(app.context.goldPrice('GOLD_QUARTER') - (6100 * 1.75 * 22 / 24)) < 0.001);
  assert.equal(app.context.approximateTL(2, 'GOLD_GRAM'), 12200);
});

test('gold receivable stays out of monthly debt, asks confirmation and can be undone', async () => {
  const app = createApp();
  const receivable = debt({ currency: 'GOLD_GRAM', installmentCount: 1, installmentAmount: 3, totalAmount: 3, direction: 'receivable' });
  const data = backup([receivable]); data.gold = { gram: 2, quarter: 0, prices: { gram: 6000, quarter: 10000 }, updatedAt: null };
  seed(app, data);
  assert.equal(app.context.getActiveInstallments().length, 0);
  await app.context.collectGoldReceivable('debt1');
  assert.equal(app.run('gold.gram'), 5);
  assert.equal(app.run('debts[0].paidInstallments'), 1);
  assert.match(app.confirmations[0], /3 gr/);
  await app.context.undoGoldReceivable('debt1');
  assert.equal(app.run('gold.gram'), 2);
  assert.equal(app.run('debts[0].paidInstallments'), 0);
});

test('my day turn appears as gold receipt, never cash income, and can be undone', async () => {
  const app = createApp({ now: '2026-12-10T09:00:00Z' });
  const data = backup([]); data.days = [sampleDay()];
  data.gold = { gram: 1, quarter: 0, prices: { gram: 6000, quarter: 10000 }, updatedAt: null };
  seed(app, data);
  await app.context.receiveDay('day1', '2026-12');
  assert.equal(app.run('gold.gram'), 6);
  assert.equal(app.run('incomes.length'), 0, 'gold receipt must not be added to cash income');
  assert.equal(app.run("days[0].receivedMonths['2026-12'].amount"), 5);
  await app.context.undoDayReceipt('day1', '2026-12');
  assert.equal(app.run('gold.gram'), 1);
  assert.equal(app.run("days[0].receivedMonths['2026-12']"), undefined);
});

test('day form offers only gram and quarter gold', () => {
  const app = createApp();
  app.context.openDayModal();
  const options = app.document.getElementById('day-currency').innerHTML;
  assert.match(options, /GOLD_GRAM/);
  assert.match(options, /GOLD_QUARTER/);
  assert.doesNotMatch(options, /value="TRY"/);
});

test('gold day obligation is counted in monthly TRY summaries at the current gold rate', () => {
  const app = createApp(); const data = backup([]); data.days = [sampleDay()];
  data.gold = { gram: 0, quarter: 0, prices: { gram: 6000, quarter: 10000 }, updatedAt: null };
  seed(app, data);
  const summary = app.context.calcSummaries();
  assert.equal(summary.thisMonth.TRY, 12000);
  assert.equal(summary.thisMonth.GOLD_GRAM, undefined);
});


test('edited day version starts its own month sequence and can extend the schedule', () => {
  const app = createApp();
  const data = backup([]); data.days = [sampleDay()]; seed(app, data);
  app.run("days[0].versions.push({effectiveMonth:'2027-01',currency:'GOLD_GRAM',dueDay:21,slots:[{id:'a',name:'Yeni 1',amount:2,isMine:false},{id:'b',name:'Gün bende',amount:2,isMine:true},{id:'c',name:'Yeni 3',amount:2,isMine:false},{id:'d',name:'Yeni 4',amount:2,isMine:false}]});");
  assert.equal(app.context.getDayMonthInfo(app.run('days[0]'), '2027-01').recipient.name, 'Yeni 1');
  assert.equal(app.context.getDayMonthInfo(app.run('days[0]'), '2027-04').recipient.name, 'Yeni 4');
  assert.equal(app.context.dayScheduleLastMonth(app.run('days[0]')), '2027-04');
});

test('partial day payment leaves only the unpaid remainder', () => {
  const app = createApp({ now: '2026-11-05T09:00:00Z' });
  const data = backup([]); data.days = [sampleDay()]; seed(app, data);
  const item = app.context.getDayInstallments()[0];
  app.context.startPay(item.debtId, item.installmentIndex, 'partial');
  app.document.getElementById('partial-amount').value = '1';
  app.context.submitPartialAmount();
  app.context.confirmPaySource('extra');
  const remaining = app.context.getDayInstallments().find(x => x.monthKey === '2026-11');
  assert.equal(remaining.amount, 1);
  assert.equal(remaining.partialPaid, 1);
});

test('gold obligation cannot be closed with less held gold than the selected payment amount', () => {
  const app = createApp();
  const data = backup([debt({ currency:'GOLD_GRAM', installmentCount:1, installmentAmount:2, totalAmount:2 })]);
  data.gold = { gram: 10, quarter: 0, prices:{gram:6000,quarter:10000}, updatedAt:null }; seed(app,data);
  app.context.startPay('debt1',0,'full');
  app.context.confirmPaySource('gold_holdings');
  app.document.getElementById('gold-payment-type').value='gram';
  app.document.getElementById('gold-payment-amount').value='0.25';
  app.context.submitGoldPayment();
  assert.equal(app.run('debts[0].paidInstallments'),0);
  assert.equal(app.run('gold.gram'),10);
});

test('day receipt undo uses the currency stored at receipt time after future day edits', async () => {
  const app = createApp({ now:'2026-12-10T09:00:00Z' });
  const data=backup([]); data.days=[sampleDay()]; data.gold={gram:1,quarter:10,prices:{gram:6000,quarter:10000},updatedAt:null}; seed(app,data);
  await app.context.receiveDay('day1','2026-12');
  app.run("days[0].versions.push({effectiveMonth:'2027-01',currency:'GOLD_QUARTER',dueDay:21,slots:[{id:'q1',name:'Gün bende',amount:1,isMine:true},{id:'q2',name:'Ali',amount:1,isMine:false}]});");
  await app.context.undoDayReceipt('day1','2026-12');
  assert.equal(app.run('gold.gram'),1);
  assert.equal(app.run('gold.quarter'),10);
});

test('backup rejects a day without any owned turn and fractional quarter holdings', () => {
  const app=createApp();
  const data=backup([]); data.days=[sampleDay()];
  data.days[0].versions[0].slots.forEach(s => s.isMine=false);
  assert.throws(() => app.context.validateBackup(data));
  const data2=backup([]); data2.gold.quarter=0.5;
  assert.throws(() => app.context.validateBackup(data2));
});


test('two household shares in a seven-person day receive from only five outsiders', () => {
  const app=createApp();
  const slots=[
    {id:'p1',name:'Gün bende',amount:1,isMine:true},
    {id:'p2',name:'Ali',amount:1,isMine:false},
    {id:'p3',name:'Mehmet',amount:1,isMine:false},
    {id:'p4',name:'Gün bende',amount:1,isMine:true},
    {id:'p5',name:'Veli',amount:1,isMine:false},
    {id:'p6',name:'Süleyman',amount:1,isMine:false},
    {id:'p7',name:'Mustafa',amount:1,isMine:false}
  ];
  const data=backup([]);
  data.days=[{id:'d2',name:'Eşli gün',startMonth:'2027-01',dueDay:10,currency:'GOLD_GRAM',
    versions:[{effectiveMonth:'2027-01',currency:'GOLD_GRAM',dueDay:10,slots}],paidMonths:{},receivedMonths:{}}];
  seed(app,data);
  const jan=app.context.getDayMonthInfo(app.run('days[0]'),'2027-01');
  assert.equal(jan.incoming,5);
  assert.equal(jan.outgoing,0);
  const feb=app.context.getDayMonthInfo(app.run('days[0]'),'2027-02');
  assert.equal(feb.incoming,0);
  assert.equal(feb.outgoing,2);
  const apr=app.context.getDayMonthInfo(app.run('days[0]'),'2027-04');
  assert.equal(apr.incoming,5);
  assert.equal(apr.outgoing,0);
  let totalIncoming=0, totalOutgoing=0;
  for(let i=0;i<7;i++){
    const month=app.context.addMonths('2027-01-01',i).substring(0,7);
    const info=app.context.getDayMonthInfo(app.run('days[0]'),month);
    totalIncoming += info.incoming;
    totalOutgoing += info.outgoing;
  }
  assert.equal(totalIncoming,10);
  assert.equal(totalOutgoing,10);
});
test('shorter edited day schedule ends at the end of the latest version', () => {
  const app=createApp();
  const data=backup([]); data.days=[sampleDay()]; seed(app,data);
  app.run("days[0].versions.push({effectiveMonth:'2026-12',currency:'GOLD_GRAM',dueDay:21,slots:[{id:'z1',name:'Gün bende',amount:2,isMine:true},{id:'z2',name:'Ali',amount:2,isMine:false}]});");
  assert.equal(app.context.dayScheduleLastMonth(app.run('days[0]')),'2027-01');
  assert.equal(app.context.getDayMonthInfo(app.run('days[0]'),'2027-02'),null);
});


test('legacy three-decimal gram values are accepted and normalized to two decimals', () => {
  const app = createApp();
  const data = backup([debt({ currency: 'GOLD_GRAM', installmentCount: 1, installmentAmount: 1.005, totalAmount: 1.005 })]);
  data.gold = { gram: 2.345, quarter: 0, prices: { gram: 6000, quarter: 10000 }, updatedAt: null };
  const normalized = app.context.normalizeRecords(app.context.validateBackup(data));
  assert.equal(normalized.gold.gram, 2.35);
  assert.equal(normalized.debts[0].installmentAmount, 1.01);
  assert.equal(normalized.debts[0].totalAmount, 1.01);
});


test('deleting a collected gold receivable removes the collected gold from holdings', async () => {
  const app = createApp();
  const receivable = debt({ currency: 'GOLD_GRAM', installmentCount: 1, installmentAmount: 2, totalAmount: 2, direction: 'receivable' });
  const data = backup([receivable]);
  data.gold = { gram: 1, quarter: 0, prices: { gram: 6000, quarter: 10000 }, updatedAt: null };
  seed(app, data);
  await app.context.collectGoldReceivable('debt1', 0);
  assert.equal(app.run('gold.gram'), 3);
  await app.context.deleteDebt('debt1');
  assert.equal(app.run('debts.length'), 0);
  assert.equal(app.run('gold.gram'), 1);
});

test('selling gold deducts holdings and creates one-time TRY income in the selected month', () => {
  const app = createApp({ now: '2026-12-18T09:00:00Z' });
  const data = backup([]);
  data.gold = { gram: 5, quarter: 2, prices: { gram: 6000, quarter: 10000 }, updatedAt: null };
  seed(app, data);
  app.run("currentFilter='month-1';");
  app.context.openGoldSaleModal();
  app.document.getElementById('gold-sale-type').value = 'gram';
  app.document.getElementById('gold-sale-amount').value = '1.5';
  app.document.getElementById('gold-sale-unit-price').value = '6100';
  app.context.setGoldSaleRateMode('manual');
  app.context.submitGoldSale();
  assert.equal(app.run('gold.gram'), 3.5);
  assert.equal(app.run('incomes.length'), 1);
  assert.equal(app.run('incomes[0].name'), 'Bozdurulan altın');
  assert.equal(app.run('incomes[0].amount'), 9150);
  assert.equal(app.run('incomes[0].startMonth'), '2027-01');
  assert.equal(app.run('incomes[0].currency'), 'TRY');
});

test('deleting gold-sale income restores the sold gold', async () => {
  const app = createApp({ now: '2026-12-18T09:00:00Z' });
  const data = backup([]);
  data.gold = { gram: 5, quarter: 0, prices: { gram: 6000, quarter: 10000 }, updatedAt: null };
  seed(app, data);
  app.context.openGoldSaleModal();
  app.document.getElementById('gold-sale-type').value = 'gram';
  app.document.getElementById('gold-sale-amount').value = '1';
  app.document.getElementById('gold-sale-unit-price').value = '6000';
  app.context.submitGoldSale();
  const incomeId = app.run('incomes[0].id');
  await app.context.deleteIncome(incomeId);
  assert.equal(app.run('gold.gram'), 5);
  assert.equal(app.run('incomes.length'), 0);
});
