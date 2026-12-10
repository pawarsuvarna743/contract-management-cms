import { uid, addDaysISO, toISO } from './lib.js';

export const DEFAULT_CATEGORIES = ['Services', 'Software & SaaS', 'Real Estate', 'NDA', 'Employment', 'Procurement'];

export function emptyData(userId, workspaceName = 'My Workspace') {
  return {
    uid: userId, counter: 0,
    settings: { workspace: workspaceName, expiryWindow: 30, currency: 'USD' },
    counterparties: [], categories: DEFAULT_CATEGORIES.map((name) => ({ id: uid(), name })),
    contracts: [], documents: [], activity: [], seenNotifications: [],
  };
}

export function sampleData(base, actor) {
  const year = new Date().getFullYear();
  const cat = (n) => base.categories.find((c) => c.name === n)?.id;
  const cps = [
    ['Nimbus Cloud Inc.', 'Dana Whitfield', 'dana@nimbuscloud.io'], ['Vanguard Cyber', 'Ravi Menon', 'ravi@vanguardcyber.com'],
    ['Northstar Logistics', 'Leah Torres', 'leah@northstarlog.com'], ['Brazos Properties', 'Tom Gallagher', 'tom@brazosprop.com'],
    ['Apex Software', 'Mei Lin', 'mei@apexsoft.com'], ['PayBridge Co.', 'Chris Odum', 'chris@paybridge.co'],
    ['Helix Consulting', 'Anna Berg', 'anna@helixconsulting.com'], ['Orbit Office Supply', 'Sam Patel', 'sam@orbitsupply.com'],
  ].map(([name, contact, email]) => ({ id: uid(), name, contact, email, phone: '' }));
  const cp = (n) => cps.find((c) => c.name.startsWith(n)).id;
  // [title, cp, cat, value, startOffset, endOffset, status, autoRenew]
  const rows = [
    ['Enterprise MSA ' + year, 'Nimbus', 'Services', 144000, -120, 245, 'active', true],
    ['Security Audit SOW', 'Vanguard', 'Services', 38500, -340, 6, 'active', false],
    ['Mutual NDA — Q4 Partner', 'Northstar', 'NDA', 0, 0, 365, 'draft', false],
    ['Office Lease — Austin HQ', 'Brazos', 'Real Estate', 216000, -400, 700, 'active', false],
    ['CRM Enterprise License', 'Apex', 'Software & SaaS', 62000, -350, 18, 'active', true],
    ['Payroll Processing MSA', 'PayBridge', 'Services', 27600, -330, 25, 'active', true],
    ['Strategy Advisory Retainer', 'Helix', 'Services', 90000, -200, 160, 'active', false],
    ['Office Supplies Agreement', 'Orbit', 'Procurement', 12400, -500, -20, 'active', false],
    ['Legacy Hosting Agreement', 'Nimbus', 'Software & SaaS', 21000, -730, -90, 'active', false],
    ['Pen-Test Addendum', 'Vanguard', 'Services', 9800, -60, 300, 'draft', false],
    ['Warehouse Sublease', 'Brazos', 'Real Estate', 48000, -300, 65, 'terminated', false],
    ['Analytics Platform Subscription', 'Apex', 'Software & SaaS', 36000, -45, 320, 'active', true],
    ['Freight Services Agreement', 'Northstar', 'Procurement', 54000, -150, 215, 'active', false],
    ['Contractor Agreement — Design', 'Helix', 'Employment', 31000, 5, 190, 'draft', false],
  ];
  let counter = 0;
  const contracts = rows.map(([title, c, k, value, s, e, status, autoRenew], i) => {
    counter += 1;
    const created = new Date(); created.setDate(created.getDate() - (i * 13 + 2)); // spread over months
    return {
      id: uid(), number: `CF-${year}-${String(counter).padStart(3, '0')}`, title, counterpartyId: cp(c), categoryId: cat(k),
      value, startDate: addDaysISO(s), endDate: addDaysISO(e), status, autoRenew, owner: actor,
      description: `${k} agreement with ${c}. Review the terms, obligations and renewal conditions before the end date.`,
      createdAt: created.getTime(), updatedAt: created.getTime(),
    };
  });
  const day = (n, h = 10) => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(h, 24, 0, 0); return d.getTime(); };
  const activity = [
    { verb: 'uploaded a signed PDF for', actor: 'Marcus Chen', ci: 0, color: 'primary', at: day(0) },
    { verb: 'sent a renewal reminder for', actor: 'ContractFlow', ci: 1, color: 'warning', at: day(1, 16) },
    { verb: 'marked as Active', actor: actor, ci: 3, color: 'success', at: day(4) },
  ].map((a) => ({ id: uid(), type: 'seed', actor: a.actor, verb: a.verb, target: contracts[a.ci].title, contractId: contracts[a.ci].id, color: a.color, at: a.at }));
  // renewal history for the activity chart
  for (let m = 0; m < 6; m++) for (let r = 0; r < [1, 2, 1, 2, 3, 1][m]; r++) {
    const ci = (m + r) % contracts.length; const d = new Date(); d.setMonth(d.getMonth() - m); d.setDate(8 + r);
    activity.push({ id: uid(), type: 'renewed', actor, verb: 'renewed', target: contracts[ci].title, contractId: contracts[ci].id, color: 'success', at: d.getTime() });
  }
  return { ...base, counter, counterparties: cps, contracts, activity: activity.sort((a, b) => b.at - a.at) };
}
