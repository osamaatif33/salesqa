import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema({
  name: { type: String, required: true },
  role: { type: String, default: 'موظف مبيعات' },
  color: { type: String, default: '#0ea5e9' },
}, { timestamps: true });

const messageSchema = new mongoose.Schema({
  sender: { type: String, enum: ['customer', 'agent'], required: true },
  text: { type: String, required: true },
  at: { type: Date, default: Date.now },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  externalId: { type: String },
  channel: { type: String, default: 'واتساب' },
  customerName: { type: String, default: 'عميل' },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  employeeName: { type: String },
  messages: [messageSchema],
  source: { type: String, enum: ['seed', 'webhook'], default: 'webhook' },
  status: { type: String, enum: ['new', 'evaluated'], default: 'new' },
}, { timestamps: true });

const criterionSchema = new mongoose.Schema({
  key: String,
  label: String,
  score: Number,
  max: Number,
  notes: String,
}, { _id: false });

const evaluationSchema = new mongoose.Schema({
  conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
  employeeName: String,
  criteria: [criterionSchema],
  totalScore: { type: Number, required: true },
  grade: { type: String, required: true },
  summary: String,
  issues: [String],
  recommendations: [String],
  engine: { type: String, default: 'rules-v1' },
  alerted: { type: Boolean, default: false },
}, { timestamps: true });

const reportSchema = new mongoose.Schema({
  title: String,
  periodDays: { type: Number, default: 7 },
  employees: [{
    employee: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    name: String,
    conversations: Number,
    avgScore: Number,
    grade: String,
    weakestCriterion: String,
  }],
  overallAvg: Number,
  topIssues: [String],
  summary: String,
  recommendations: [String],
  source: { type: String, enum: ['manual', 'n8n-schedule'], default: 'manual' },
}, { timestamps: true });

export const Employee = mongoose.model('Employee', employeeSchema);
export const Conversation = mongoose.model('Conversation', conversationSchema);
export const Evaluation = mongoose.model('Evaluation', evaluationSchema);
export const Report = mongoose.model('Report', reportSchema);
