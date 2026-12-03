// Rule-based Arabic sales-chat evaluator (v1).
// Designed to be swappable with an AI model call (OpenAI/Claude) from n8n WF2:
// the workflow can POST the conversation to an AI node instead, then store the result
// through the same /api/evaluations endpoint. This engine is the offline baseline.

const GREETINGS = ['مرحبا', 'اهلا', 'أهلا', 'السلام عليكم', 'حياك', 'صباح الخير', 'مساء الخير', 'اهلين'];
const DISCOVERY = ['محتاج', 'بتحتاج', 'تبحث عن', 'بتدور', 'مناسب لك', 'استخدامك', 'ميزانيتك', 'ايه احتياجك', 'إيه احتياجك', 'هدفك ايه', 'هدفك إيه'];
const PRODUCT = ['مواصفات', 'ضمان', 'معالج', 'رام', 'شاشة', 'بطارية', 'خامة', 'موديل', 'إصدار', 'اصدار', 'مساحة', 'كاميرا', 'سرعة', 'جودة', 'أصلي', 'وكيل'];
const OBJECTION = ['غالي', 'مكلف', 'سعره كتير', 'السعر مرتفع', 'فلوس كتير', 'مش هينفع السعر ده', 'ارخص', 'أرخص'];
const VALUE_RESP = ['قيمة مقابل', 'استثمار', 'ضمان', 'تقسيط', 'خصم', 'عرض', 'توفير على المدى', 'جودة الخامة', 'خدمة ما بعد البيع'];
const CLOSING = ['أحجز', 'احجز', 'أكد الطلب', 'اكد الطلب', 'تأكيد الطلب', 'الدفع', 'التوصيل', 'الشحن', 'معاد التسليم', 'ابعتلي العنوان', 'كاش ولا فودافون كاش', 'نكمل الطلب'];
const UNPROFESSIONAL = ['مش شغلتي', 'روح لمكان تاني', 'اسكت', 'انقلع', 'مالك', 'مش فاضي', 'انت مش فاهم'];

function hasAny(text, words) {
  return words.some((w) => text.includes(w));
}

export function evaluateConversation(conv) {
  const msgs = conv.messages || [];
  const agentMsgs = msgs.filter((m) => m.sender === 'agent');
  const customerMsgs = msgs.filter((m) => m.sender === 'customer');
  const agentText = agentMsgs.map((m) => m.text).join(' \n ');
  const customerText = customerMsgs.map((m) => m.text).join(' \n ');
  const firstAgent = agentMsgs[0]?.text || '';

  // avg agent response time in minutes
  let respTimes = [];
  for (let i = 1; i < msgs.length; i++) {
    if (msgs[i].sender === 'agent' && msgs[i - 1].sender === 'customer') {
      const dt = (new Date(msgs[i].at) - new Date(msgs[i - 1].at)) / 60000;
      if (dt >= 0 && dt < 60 * 24) respTimes.push(dt);
    }
  }
  const avgResp = respTimes.length ? respTimes.reduce((a, b) => a + b, 0) / respTimes.length : null;

  const criteria = [];

  // 1. Greeting (10)
  const greeted = hasAny(firstAgent, GREETINGS);
  criteria.push({
    key: 'greeting', label: 'الترحيب والافتتاحية', max: 10,
    score: greeted ? 10 : (agentMsgs.length ? 4 : 0),
    notes: greeted ? 'افتتح المحادثة بترحيب مناسب' : 'لم يبدأ بترحيب واضح',
  });

  // 2. Needs discovery (20)
  const questions = agentMsgs.filter((m) => m.text.includes('؟') || m.text.includes('?'));
  const discovered = hasAny(agentText, DISCOVERY);
  let discScore = 0;
  if (discovered && questions.length >= 2) discScore = 20;
  else if (discovered || questions.length >= 1) discScore = 12;
  else if (questions.length >= 1) discScore = 8;
  criteria.push({
    key: 'discovery', label: 'اكتشاف احتياجات العميل', max: 20, score: discScore,
    notes: discScore >= 20 ? 'سأل عن الاحتياج قبل العرض' : discScore > 0 ? 'سأل أسئلة محدودة عن الاحتياج' : 'عرض المنتج دون فهم الاحتياج',
  });

  // 3. Product knowledge (20)
  const prodHits = PRODUCT.filter((w) => agentText.includes(w)).length;
  const prodScore = Math.min(20, prodHits * 5);
  criteria.push({
    key: 'product', label: 'المعرفة بالمنتج', max: 20, score: prodScore,
    notes: prodScore >= 15 ? 'شرح مواصفات ومميزات واضحة' : prodScore > 0 ? 'ذكر بعض المواصفات فقط' : 'لم يقدم معلومات عن المنتج',
  });

  // 4. Objection handling (20)
  const objection = hasAny(customerText, OBJECTION);
  let objScore = 20; // no objection raised = not applicable, full marks
  let objNotes = 'لم يعترض العميل على السعر';
  if (objection) {
    const afterIdx = msgs.findIndex((m) => m.sender === 'customer' && hasAny(m.text, OBJECTION));
    const afterText = msgs.slice(afterIdx + 1).filter((m) => m.sender === 'agent').map((m) => m.text).join(' ');
    const handled = hasAny(afterText, VALUE_RESP);
    objScore = handled ? 20 : (afterText.length > 0 ? 8 : 0);
    objNotes = handled ? 'عالج اعتراض السعر بقيمة مقنعة' : afterText.length > 0 ? 'رد على الاعتراض دون تبرير قيمة واضح' : 'تجاهل اعتراض العميل على السعر';
  }
  criteria.push({ key: 'objection', label: 'معالجة الاعتراضات', max: 20, score: objScore, notes: objNotes });

  // 5. Closing (20)
  const closed = hasAny(agentText, CLOSING);
  criteria.push({
    key: 'closing', label: 'الإغلاق وتحديد الخطوة التالية', max: 20,
    score: closed ? 20 : 0,
    notes: closed ? 'حدد خطوة تالية واضحة (حجز/دفع/توصيل)' : 'انتهت المحادثة دون خطوة تالية',
  });

  // 6. Professionalism & response time (10)
  const rude = hasAny(agentText, UNPROFESSIONAL);
  let profScore = rude ? 0 : 10;
  let profNotes = rude ? 'لغة غير احترافية مع العميل' : 'لغة مهذبة طوال المحادثة';
  if (!rude && avgResp !== null && avgResp > 30) {
    profScore = 5;
    profNotes = `لغة مهذبة لكن متوسط زمن الرد مرتفع (${Math.round(avgResp)} دقيقة)`;
  }
  criteria.push({ key: 'professionalism', label: 'الاحترافية وسرعة الرد', max: 10, score: profScore, notes: profNotes });

  const totalScore = criteria.reduce((a, c) => a + c.score, 0);
  const grade = totalScore >= 85 ? 'ممتاز' : totalScore >= 75 ? 'جيد جدا' : totalScore >= 60 ? 'جيد' : 'يحتاج تحسين';

  const issues = criteria.filter((c) => c.score < c.max * 0.5).map((c) => c.notes);
  const recommendations = [];
  if (criteria[0].score < 10) recommendations.push('ابدأ كل محادثة بترحيب واضح وتعريف بالاسم');
  if (criteria[1].score < 12) recommendations.push('اسأل العميل سؤالين على الأقل عن احتياجه قبل عرض المنتج');
  if (criteria[2].score < 15) recommendations.push('اعرض 3 مواصفات أو مزايا على الأقل لكل منتج');
  if (objection && criteria[3].score < 20) recommendations.push('درّب الفريق على الرد على اعتراض السعر بربطه بالقيمة والضمان');
  if (criteria[4].score === 0) recommendations.push('اختم كل محادثة بخطوة تالية محددة (تأكيد طلب، حجز، معاد توصيل)');
  if (criteria[5].score < 10) recommendations.push('حافظ على لغة مهذبة ورد خلال 15 دقيقة كحد أقصى');
  if (recommendations.length === 0) recommendations.push('أداء ممتاز، حافظ على نفس المستوى');

  const summary = `المحادثة مع ${conv.customerName} عبر ${conv.channel}: ${agentMsgs.length} رد من الموظف مقابل ${customerMsgs.length} رسالة من العميل. ` +
    (totalScore >= 75 ? 'الأداء العام جيد.' : totalScore >= 60 ? 'الأداء مقبول مع نقاط تحتاج تحسين.' : 'الأداء ضعيف ويحتاج تدخلا تدريبيا.');

  return { criteria, totalScore, grade, summary, issues, recommendations, avgResponseMin: avgResp };
}
