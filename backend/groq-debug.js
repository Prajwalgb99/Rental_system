require('dotenv').config();
(async () => {
  const apiKey = process.env.GROQ_API_KEY;
  const apiUrl = process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1';
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

  console.log('API_KEY:', apiKey ? 'OK' : 'MISSING');
  console.log('API_URL:', apiUrl);
  console.log('MODEL:', model);

  try {
    const response = await fetch(`${apiUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Hello' }] }),
    });

    console.log('STATUS:', response.status);
    const body = await response.text();
    console.log('BODY:', body);
  } catch (err) {
    console.error('ERROR NAME:', err.name);
    console.error('ERROR MSG:', err.message);
    console.error('ERROR STACK:', err.stack);
  }
})();
