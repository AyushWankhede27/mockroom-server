import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    questionId: String,
    type: { type: String, enum: ['voice', 'code'] },
    question: String,
    answer: { type: String, default: '' },
    code: { type: String, default: '' },
    testsPassed: { type: Number, default: 0 },
    testsTotal: { type: Number, default: 0 },
  },
  { _id: false }
);

const sessionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    roleId: { type: String, required: true },
    role: { type: String, required: true },
    topic: { type: String, default: '' },
    answers: { type: [answerSchema], default: [] },
    score: { type: Number, default: 0 },
    categories: {
      technical: Number,
      communication: Number,
      confidence: Number,
      problemSolving: Number,
      completeness: Number,
    },
    summary: { type: String, default: '' },
    strengths: [String],
    improvements: [String],
    excerpts: [{ q: String, a: String, _id: false }],
    scoredBy: { type: String, enum: ['gemini', 'heuristic'], default: 'heuristic' },
  },
  { timestamps: true }
);

sessionSchema.methods.toClient = function toClient() {
  return {
    id: this._id.toString(),
    roleId: this.roleId,
    role: this.role,
    topic: this.topic,
    date: this.createdAt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    score: this.score,
    categories: this.categories,
    summary: this.summary,
    strengths: this.strengths,
    improvements: this.improvements,
    excerpts: this.excerpts,
    scoredBy: this.scoredBy,
  };
};

export default mongoose.model('Session', sessionSchema);
