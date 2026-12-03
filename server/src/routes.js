import { Router } from 'express';
import { Conversation, Evaluation, Employee, Report } from './models.js';
import { evaluateConversation } from './evaluator.js';

const router = Router();
const ALERT_THRESHOLD = Number(process.env.ALERT_THRESHOLD || 60);

function intakeAuth(req, res, next) {
  const token = process.env.INTAKE_TOKEN;
  if (!token) return next();
  const h = req.headers.authorization || '';
  const given = h.startsWith('Bearer ') ? h.slice(7) : req.headers['x-intake-token'];
  if (given !== token) return res.status(401).json({ error: 'unauthorized' });
  next();
}

async function runEvaluation(conv, engine = 'rules-v1') {
  const result = evaluateConversation(conv);
  const evaluation = await Evaluation.create({
    conversation: conv._id,
    employee: conv.employee,
    employeeName: conv.employeeName,
    engine,
    alerted: result.totalScore < ALERT_THRESHOLD,
    ...result,
  });
  conv.status = 'evaluated';
  await conv.save();
  return evaluation;
}

// WF1 target: receive a new conversation from the chat source (webhook)
router.post('/intake/conversations', intakeAuth, async (req, res) => {
  try {
    const { externalId, channel, customerName, employeeId, employeeName, messages } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required' });
    }
    let employee = null;
    if (employeeId) employee = await Employee.findById(employeeId).catch(() => null);
    if (!employee && employeeName) employee = await Employee.findOne({ name: employeeName });
    const conv = await Conversation.create({
      externalId, channel, customerName, messages,
      employee: employee?._id, employeeName: employee?.name || employeeName,
      source: 'webhook',
    });
    res.status(201).json({ id: conv._id, status: conv.status });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// WF2 target: evaluate one conversation (or all pending)
router.post('/evaluate/:conversationId', intakeAuth, async (req, res) => {
  try {
    const conv = await Conversation.findById(req.params.conversationId);
    if (!conv) return res.status(404).json({ error: 'conversation not found' });
    const existing = await Evaluation.findOne({ conversation: conv._id });
    if (existing) return res.json({ evaluation: existing, alreadyEvaluated: true });
    const evaluation = await runEvaluation(conv, req.body?.engine);
    res.status(201).json({ evaluation });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/evaluate-pending', intakeAuth, async (_req, res) => {
  try {
    const pending = await Conversation.find({ status: 'new' }).limit(50);
    const results = [];
    for (const conv of pending) results.push(await runEvaluation(conv));
    res.json({ evaluated: results.length, ids: results.map((r) => r._id) });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// WF3 target: generate an aggregated report
router.post('/reports/generate', intakeAuth, async (req, res) => {
  try {
    const periodDays = Number(req.body?.periodDays || 7);
    const since = new Date(Date.now() - periodDays * 86400000);
    const evals = await Evaluation.find({ createdAt: { $gte: since } });
    const byEmp = new Map();
    for (const ev of evals) {
      const key = String(ev.employee || ev.employeeName || 'غير محدد');
      if (!byEmp.has(key)) byEmp.set(key, { name: ev.employeeName || 'غير محدد', scores: [], issues: [], weakest: new Map() });
      const bucket = byEmp.get(key);
      bucket.scores.push(ev.totalScore);
      bucket.issues.push(...(ev.issues || []));
      for (const c of ev.criteria || []) {
        const prev = bucket.weakest.get(c.label) || { sum: 0, n: 0 };
        bucket.weakest.set(c.label, { sum: prev.sum + (c.score / c.max), n: prev.n + 1 });
      }
    }
    const employees = [...byEmp.values()].map((b) => {
      const avg = Math.round(b.scores.reduce((a, s) => a + s, 0) / b.scores.length);
      let weakestCriterion = null; let worst = 1.01;
      for (const [label, v] of b.weakest) {
        const ratio = v.sum / v.n;
        if (ratio < worst) { worst = ratio; weakestCriterion = label; }
      }
      return {
        name: b.name, conversations: b.scores.length, avgScore: avg,
        grade: avg >= 85 ? 'ممتاز' : avg >= 75 ? 'جيد جدا' : avg >= 60 ? 'جيد' : 'يحتاج تحسين',
        weakestCriterion,
      };
    }).sort((a, b) => b.avgScore - a.avgScore);
    const issueCounts = new Map();
    for (const b of byEmp.values()) for (const i of b.issues) issueCounts.set(i, (issueCounts.get(i) || 0) + 1);
    const topIssues = [...issueCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([i]) => i);
    const overallAvg = evals.length ? Math.round(evals.reduce((a, e) => a + e.totalScore, 0) / evals.length) : 0;
    const report = await Report.create({
      title: `تقرير جودة المبيعات - آخر ${periodDays} أيام`,
      periodDays,
      employees,
      overallAvg,
      topIssues,
      summary: `تم تقييم ${evals.length} محادثة لـ ${employees.length} موظف خلال آخر ${periodDays} أيام. متوسط الجودة العام ${overallAvg}/100.`,
      recommendations: topIssues.length ? ['التركيز في التدريب القادم على: ' + topIssues[0], 'مراجعة المحادثات منخفضة التقييم مع أصحابها'] : ['استمرار المتابعة الأسبوعية'],
      source: req.body?.source === 'n8n-schedule' ? 'n8n-schedule' : 'manual',
    });
    res.status(201).json({ report });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Dashboard reads
router.get('/conversations', async (_req, res) => {
  const convs = await Conversation.find().sort({ createdAt: -1 }).limit(100).lean();
  const evals = await Evaluation.find({ conversation: { $in: convs.map((c) => c._id) } }).lean();
  const byConv = new Map(evals.map((e) => [String(e.conversation), e]));
  res.json(convs.map((c) => ({ ...c, evaluation: byConv.get(String(c._id)) || null })));
});

router.get('/conversations/:id', async (req, res) => {
  const conv = await Conversation.findById(req.params.id).lean();
  if (!conv) return res.status(404).json({ error: 'not found' });
  const evaluation = await Evaluation.findOne({ conversation: conv._id }).lean();
  res.json({ ...conv, evaluation });
});

router.get('/employees', async (_req, res) => {
  const employees = await Employee.find().lean();
  const evals = await Evaluation.find().lean();
  const byEmp = new Map();
  for (const ev of evals) {
    const key = String(ev.employee || '');
    if (!byEmp.has(key)) byEmp.set(key, []);
    byEmp.get(key).push(ev);
  }
  res.json(employees.map((e) => {
    const list = byEmp.get(String(e._id)) || [];
    const avg = list.length ? Math.round(list.reduce((a, x) => a + x.totalScore, 0) / list.length) : null;
    return { ...e, conversations: list.length, avgScore: avg, alerts: list.filter((x) => x.alerted).length };
  }));
});

router.get('/reports', async (_req, res) => {
  res.json(await Report.find().sort({ createdAt: -1 }).limit(20).lean());
});

router.get('/reports/:id', async (req, res) => {
  const r = await Report.findById(req.params.id).lean();
  if (!r) return res.status(404).json({ error: 'not found' });
  res.json(r);
});

// WF4 support: low-score alerts feed
router.get('/alerts', async (_req, res) => {
  const alerts = await Evaluation.find({ alerted: true }).sort({ createdAt: -1 }).limit(50)
    .populate('conversation', 'customerName channel createdAt').lean();
  res.json(alerts);
});

router.get('/health', (_req, res) => res.json({ ok: true }));

export default router;
