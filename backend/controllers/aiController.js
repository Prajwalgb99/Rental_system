const Property = require('../models/Property');
const Review = require('../models/Review');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const parseJSON = (text) => {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  try {
    return JSON.parse(jsonMatch[0]);
  } catch (err) {
    return null;
  }
};

const getGroqChatResponse = async (messages, maxTokens = 220, temperature = 0.5) => {
  const apiKey = process.env.GROQ_API_KEY;
  const apiUrl = process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1';
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

  if (!apiKey) {
    throw new AppError('Groq API key is not configured.', 500);
  }

  try {
    const response = await fetch(`${apiUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new AppError(`Groq API request failed: ${response.status} ${response.statusText} - ${body}`, 502);
    }

    return response.json();
  } catch (err) {
    // Network/DNS errors (ENOTFOUND) or fetch failures should not crash the app.
    // Return null so callers can provide a graceful fallback message.
    console.error('Groq request error:', err?.message || err);
    return null;
  }
};

exports.suggestPrice = asyncHandler(async (req, res) => {
  const { location, propertyType, bedrooms, bathrooms, description } = req.body;

  // Find up to 5 similar properties in the database to serve as real-time market data
  let similarText = 'No similar properties found in the database.';
  if (location && typeof location === 'string') {
    const locKeyword = location.split(',')[0].trim();
    if (locKeyword.length > 2) {
      const similar = await Property.find({
        location: { $regex: locKeyword, $options: 'i' }
      }).limit(5).select('title rent location bedrooms propertyType');

      if (similar.length > 0) {
        similarText = similar.map((p, idx) =>
          `Listing ${idx + 1}: ${p.title} in ${p.location} (Type: ${p.propertyType}, BHK: ${p.bedrooms}) - rent: ₹${p.rent}/month`
        ).join('\n');
      }
    }
  }

  const prompt = `You are a real estate expert in India.
Suggest monthly rent for this property. Use the following real listings from our database as market comparison context if they are in the same general area:

Database Listings for Comparison:
${similarText}

Return JSON only:
{
  "min_rent": 12000,
  "max_rent": 16000,
  "suggested_rent": 14000,
  "reasoning": "short explanation"
}

Property to suggest price for:
- Location: ${location || 'N/A'}
- Type: ${propertyType || 'N/A'}
- Bedrooms: ${bedrooms || 'N/A'}
- Bathrooms: ${bathrooms || 'N/A'}
- Description: ${description || 'N/A'}
`;

  const data = await getGroqChatResponse([{ role: 'user', content: prompt }], 220, 0.5);
  if (!data) {
    return res.status(503).json({ success: false, message: 'AI service unavailable. Please try again later.' });
  }

  const text = data.choices?.[0]?.message?.content || '';
  const parsed = parseJSON(text);

  if (!parsed || !parsed.min_rent || !parsed.max_rent || !parsed.suggested_rent) {
    throw new AppError('Unable to parse AI price suggestion. Please try again.', 500);
  }

  res.status(200).json({ success: true, data: parsed });
});

exports.chatProperty = asyncHandler(async (req, res) => {
  const property = await Property.findById(req.params.id);
  if (!property) {
    throw new AppError('Property not found', 404);
  }

  const { question, history } = req.body;
  if (!question || typeof question !== 'string' || question.trim().length === 0) {
    throw new AppError('Question is required.', 400);
  }

  // Fetch recent reviews to include in the context
  const reviews = await Review.find({ propertyId: req.params.id }).limit(5).select('rating comment');
  const reviewsText = reviews.length > 0
    ? reviews.map((r, i) => `Review ${i + 1}: Rating ${r.rating}/5 - "${r.comment}"`).join('\n')
    : 'No guest reviews yet.';

  const systemPrompt = `You are a property assistant.
Answer using ONLY the property details and guest reviews below.
If you don't know, say "Please contact the owner."
Keep answers to 2-3 sentences.

Property Details:
- Title: ${property.title}
- Location: ${property.location}
- Rent: ₹${property.rent}/month
- Type: ${property.propertyType}
- Bedrooms: ${property.bedrooms}
- Bathrooms: ${property.bathrooms}
- Description: ${property.description}
- Available: ${property.availability ? 'Yes' : 'No'}
- Average Rating: ${property.averageRating || 0}/5 stars
- Number of Reviews: ${property.reviewCount || 0}

Guest Reviews:
${reviewsText}
`;

  const messages = [
    { role: 'system', content: systemPrompt }
  ];

  if (Array.isArray(history)) {
    const formattedHistory = history
      .filter((msg, idx) => !(idx === 0 && msg.role === 'ai')) // skip initial greeting
      .map(msg => ({
        role: msg.role === 'ai' ? 'assistant' : 'user',
        content: msg.text
      }));
    messages.push(...formattedHistory);
  }

  messages.push({ role: 'user', content: question });

  const data = await getGroqChatResponse(messages, 180, 0.4);
  if (!data) {
    // Return a friendly fallback when AI provider is unreachable
    return res.status(200).json({ success: true, data: { answer: 'AI service is currently unavailable. Please contact the owner.' } });
  }

  const answer = data.choices?.[0]?.message?.content?.trim();

  res.status(200).json({ success: true, data: { answer: answer || 'Please contact the owner.' } });
});
