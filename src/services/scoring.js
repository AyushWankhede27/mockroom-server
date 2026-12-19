import { callGeminiJSON, geminiEnabled } from './gemini.js';

const CATEGORIES = ['technical', 'communication', 'confidence', 'problemSolving', 'completeness'];

const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const list = (v) => (Array.isArray(v) ? v.map((x) => String(x)).slice(0, 3) : []);
const average = (nums) => (nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0);

function withOverall(categories) {
  const score = Math.round(average(Object.values(categories)));
  return { categories, score };
}

export async function scoreInterview({ role, answers }) {
  if (geminiEnabled()) {
    try {
      return await scoreWithGemini({ role, answers });
    } catch (err) {
      console.warn('Gemini scoring failed, using rule-based scoring:', err.message);
    }
  }
  return scoreWithRules({ answers });
}

async function scoreWithGemini({ role, answers }) {
  const transcript = answers
    .map((a, i) => {
      const parts = [`Q${i + 1} (${a.type}): ${a.question}`, `Spoken answer: ${a.answer || '(none)'}`];
      if (a.code) parts.push(`Code:\n${a.code}\nTests passed: ${a.testsPassed}/${a.testsTotal}`);
      return parts.join('\n');
    })
    .join('\n\n');

  const prompt = `You are a fair but rigorous technical interviewer scoring a mock interview for a ${role} role.
Score each category from 0 to 100: technical, communication, confidence, problemSolving, completeness.
Score only what the candidate said and wrote. Do not reward filler words or padding.
Feedback must be specific to the answers given.

Return JSON in exactly this shape:
{"categories":{"technical":0,"communication":0,"confidence":0,"problemSolving":0,"completeness":0},
 "summary":"two sentences",
 "strengths":["..."],
 "improvements":["..."],
 "excerpts":[{"q":"short question","a":"short quote from the answer"}]}

Give 2 or 3 strengths, 2 or 3 improvements, and at most 3 excerpts.

Interview transcript:
${transcript}`;

  const result = await callGeminiJSON(prompt);
  const categories = Object.fromEntries(CATEGORIES.map((k) => [k, clamp(result.categories?.[k])]));

  return {
    ...withOverall(categories),
    summary: String(result.summary || '').slice(0, 600),
    strengths: list(result.strengths),
    improvements: list(result.improvements),
    excerpts: Array.isArray(result.excerpts)
      ? result.excerpts.slice(0, 3).map((e) => ({ q: String(e.q || ''), a: String(e.a || '') }))
      : [],
    scoredBy: 'gemini',
  };
}

function scoreWithRules({ answers }) {
  const words = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);
  const fillerPattern = /\b(um+|uh+|like|sorry|i guess|not sure|i think)\b/gi;

  const spoken = answers.filter((a) => a.type === 'voice');
  const coded = answers.filter((a) => a.type === 'code' && a.testsTotal > 0);

  const avgWords = average(spoken.map((a) => words(a.answer)));
  const fillerHits = spoken.reduce((n, a) => n + (a.answer.match(fillerPattern)?.length || 0), 0);
  const totalWords = spoken.reduce((n, a) => n + words(a.answer), 0) || 1;
  const fillerRate = fillerHits / totalWords;

  const passRate = coded.length
    ? average(coded.map((a) => (a.testsPassed / a.testsTotal) * 100))
    : null;

  const answered = answers.filter((a) => words(a.answer) >= 15 || (a.code && a.code.trim())).length;

  const categories = {
    technical: clamp(passRate ?? Math.min(100, avgWords * 2)),
    communication: clamp(Math.min(100, avgWords * 2.5)),
    confidence: clamp(100 - fillerRate * 400),
    problemSolving: clamp(passRate ?? Math.min(100, avgWords * 2)),
    completeness: clamp((answered / answers.length) * 100),
  };

  const strengths = [];
  const improvements = [];
  if (categories.technical >= 70) strengths.push('Strong results on the coding round');
  if (categories.completeness >= 70) strengths.push('Answered most questions in full');
  if (categories.confidence >= 70) strengths.push('Spoke with few filler words');
  if (categories.communication < 60) improvements.push('Give longer, fuller spoken answers');
  if (categories.confidence < 70) improvements.push('Reduce filler words such as "um" and "sorry"');
  if (categories.completeness < 70) improvements.push('Cover every question before moving on');
  if (!strengths.length) strengths.push('You finished the session');
  if (!improvements.length) improvements.push('Try a harder role to raise the challenge');

  const excerpts = spoken
    .filter((a) => a.answer.trim())
    .slice(0, 2)
    .map((a) => ({ q: a.question.slice(0, 160), a: a.answer.slice(0, 220) }));

  return {
    ...withOverall(categories),
    summary:
      'Scored with rule-based checks because AI scoring is not configured on the server. Add GEMINI_API_KEY for detailed, answer-specific feedback.',
    strengths,
    improvements,
    excerpts,
    scoredBy: 'heuristic',
  };
}
