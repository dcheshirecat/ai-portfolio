// Sample data for the portfolio demo. Dates are set relative to today, so the current month always looks lived in.
(() => {
  const KEY = 'dinis-money-jar-v2'; if (localStorage.getItem(KEY)) return;
  const p2 = n => String(n).padStart(2, '0'), str = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const now = new Date(); now.setHours(12, 0, 0, 0);
  const start = new Date(now.getFullYear(), now.getMonth() - (now.getDate() < 15 ? 1 : 0), 15, 12), period = str(start).slice(0, 7);
  const cat = (key, label, color, icon) => ({ key, label, color, icon });
  const age = Math.round((now - start) / 864e5);
  const plan = [['income', 5850, 'Salary', '', 0], ['reg', 1900, 'housing', 'Rent', 0], ['reg', 245, 'utils', 'Electricity', 1], ['fun', 62, 'dining', 'Pizza night', 1], ['reg', 286, 'grocery', 'Weekly shop', 2],
    ['fun', 78, 'crafts', 'Yarn', 3], ['save', 300, 'g1', '', 4], ['reg', 58, 'medical', 'Pharmacy', 5], ['fun', 45, 'fun', 'Cinema', 6], ['reg', 311, 'grocery', 'Weekly shop', 8], ['reg', 60, 'transit', 'Bus pass', 9],
    ['fun', 33, 'dining', 'Falafel', 11], ['save', 200, 'g2', '', 12], ['fun', 54, 'fun', 'Board game', 14], ['reg', 302, 'grocery', 'Weekly shop', 16], ['fun', 39, 'crafts', 'Paint markers', 18], ['reg', 60, 'transit', 'Bus pass', 21]];
  const entries = plan.filter(e => e[4] <= age).map(([kind, amount, category, note, day], i) => { const d = new Date(start); d.setDate(d.getDate() + day); return { id: 'demo' + i, kind, amount, category, note, date: str(d), period }; });
  const old = new Date(start); old.setDate(old.getDate() - 20); const before = new Date(start); before.setMonth(before.getMonth() - 1);
  entries.push({ id: 'demoA', kind: 'save', amount: 650, category: 'g1', note: '', date: str(old), period: str(before).slice(0, 7) }, { id: 'demoB', kind: 'save', amount: 350, category: 'g2', note: '', date: str(old), period: str(before).slice(0, 7) });
  localStorage.setItem(KEY, JSON.stringify({ version: 2,
    funCategories: [cat('crafts', 'Crafts & Art', '#ff8a80', 'palette'), cat('fun', 'Entertainment', '#ffd166', 'ticket'), cat('dining', 'Dining Out', '#ff9f6e', 'silverware-fork-knife'), cat('shop', 'Shopping', '#9d9dff', 'shopping'), cat('other-f', 'Other', '#c3acff', 'star')],
    regCategories: [cat('grocery', 'Groceries', '#6fdcd4', 'basket'), cat('transit', 'Transport', '#8fd694', 'bus'), cat('housing', 'Housing / Rent', '#8fa6ff', 'home'), cat('utils', 'Utilities', '#7cc4f8', 'flash'), cat('medical', 'Medical', '#f7a1c0', 'medical-bag'), cat('personal', 'Personal Care', '#dba3e6', 'heart'), cat('other-r', 'Other', '#b3c0c7', 'dots-horizontal')],
    goals: [{ id: 'g1', name: 'Weekend away', target: 1000, color: '#ff8a80', icon: 'palm-tree' }, { id: 'g2', name: 'Sewing machine', target: 1400, color: '#6fdcd4', icon: 'needle' }],
    recurring: [], entries, months: { [period]: { funBudget: 800, regBudgets: { grocery: 1200, housing: 1900, transit: 150, utils: 300 }, handled: [] } } }));
})();
