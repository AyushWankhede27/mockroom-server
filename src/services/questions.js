import { callGeminiJSON, geminiEnabled } from './gemini.js';

const BANK = {
  frontend: [
    'Tell me about yourself and the React project on your resume.',
    'How would you stop a large list from re-rendering when its parent updates?',
    'When would you reach for useMemo or useCallback, and when would it be wasted effort?',
  ],
  backend: [
    'Walk me through how you would design a REST API for a booking system.',
    'When would you choose a SQL database over a document database?',
    'How would you make an endpoint safe to retry?',
  ],
  fullstack: [
    'How does a request travel from a React button click to MongoDB and back?',
    'How do you keep JWT authentication secure across a React frontend and an Express API?',
    'How would you handle a slow API call without freezing the user interface?',
  ],
  data: [
    'Explain the difference between an inner join and a left join, with an example.',
    'How would you explain a drop in conversion rate to a non-technical manager?',
    'How do you decide whether a metric change is real or just noise?',
  ],
  devops: [
    'What happens between pushing a commit and the new version going live?',
    'How do you debug a container that starts locally but crashes in production?',
    'What would you monitor first for a new service, and why?',
  ],
};

const ROLE_LABELS = {
  frontend: 'Frontend',
  backend: 'Backend',
  fullstack: 'Full Stack',
  data: 'Data Analyst',
  devops: 'DevOps',
};

export async function generateQuestions({ roleId, resumeText }) {
  const bank = BANK[roleId] || BANK.frontend;

  if (geminiEnabled() && resumeText.trim()) {
    try {
      const role = ROLE_LABELS[roleId] || 'Software';
      const prompt = `You are preparing a ${role} candidate for a technical interview.
Read the resume below and write 3 interview questions that test the projects and skills it lists.
Ask one question at a time in plain spoken English, under 30 words each.
Return JSON: {"questions":["...","...","..."]}

Resume:
${resumeText}`;
      const result = await callGeminiJSON(prompt);
      const texts = (result.questions || []).map(String).filter(Boolean).slice(0, 3);
      if (texts.length) return toQuestions(roleId, texts);
    } catch (err) {
      console.warn('Resume question generation failed, using the question bank:', err.message);
    }
  }

  return toQuestions(roleId, bank);
}

function toQuestions(roleId, texts) {
  return texts.map((text, i) => ({
    id: `${roleId}-${Date.now().toString(36)}-${i}`,
    type: 'voice',
    text,
  }));
}
