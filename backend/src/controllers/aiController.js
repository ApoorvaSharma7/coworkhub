const asyncHandler = require('../utils/asyncHandler');
const Workspace = require('../models/Workspace');

/**
 * AI Workspace Assistant
 * ------------------------------------------------------------------
 * Demonstrates the "LLM Integration" module of the syllabus:
 *   - Calling the OpenAI API from a Node.js backend
 *   - Basic prompt engineering (system + user prompt, grounding the
 *     model in real data pulled from MongoDB before generating text)
 *
 * If OPENAI_API_KEY isn't set, the endpoint degrades gracefully with
 * a simple keyword-based fallback so the rest of the app still works
 * without requiring a paid API key for grading/demo purposes.
 */

const buildFallbackSuggestion = (workspaces, query) => {
  const q = query.toLowerCase();
  const scored = workspaces
    .map((w) => {
      let score = 0;
      const haystack = `${w.name} ${w.location} ${w.amenities.join(' ')}`.toLowerCase();
      q.split(/\s+/).forEach((word) => {
        if (word.length > 2 && haystack.includes(word)) score += 1;
      });
      return { w, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.w);

  const top = scored.length ? scored : workspaces.slice(0, 3);

  return {
    summary:
      'AI assistant is running in offline mode (no OPENAI_API_KEY configured). Showing a simple keyword-based match instead of an LLM-generated response.',
    recommendations: top.map((w) => ({ id: w._id, name: w.name, location: w.location })),
  };
};

// @desc    Ask the AI assistant to recommend a workspace based on a text preference
// @route   POST /api/ai/recommend
// @access  Private
const recommendWorkspace = asyncHandler(async (req, res) => {
  const { query } = req.body;
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ message: 'query (text) is required' });
  }

  const workspaces = await Workspace.find({ isActive: true }).limit(25);

  if (!process.env.OPENAI_API_KEY) {
    return res.json(buildFallbackSuggestion(workspaces, query));
  }

  // Ground the model with real data (simple RAG-style prompt engineering)
  const context = workspaces
    .map((w) => `- ${w.name} | ${w.location} | amenities: ${w.amenities.join(', ') || 'none listed'}`)
    .join('\n');

  const systemPrompt =
    'You are CoWorkHub\'s workspace concierge. Recommend up to 3 workspaces from the ' +
    'provided list that best match the user\'s needs. Only use workspaces from the list. ' +
    'Reply with a short, friendly paragraph followed by a bullet list of the recommended ' +
    'workspace names and why each fits.';

  const userPrompt = `Available workspaces:\n${context}\n\nUser request: "${query}"`;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.5,
        max_tokens: 300,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('OpenAI API error:', data);
      return res.json(buildFallbackSuggestion(workspaces, query));
    }

    const message = data.choices?.[0]?.message?.content || 'No suggestion generated.';
    res.json({ summary: message });
  } catch (err) {
    console.error('OpenAI request failed:', err.message);
    res.json(buildFallbackSuggestion(workspaces, query));
  }
});

module.exports = { recommendWorkspace };
