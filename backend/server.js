const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const apiKey = process.env.GEMINI_API_KEY;

let ai = null;
let isMockMode = false;

if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
  console.warn('\n==================================================================');
  console.warn('WARNING: GEMINI_API_KEY is not set or is set to placeholder.');
  console.warn('The server will operate in MOCK MODE.');
  console.warn('Please create a backend/.env file and set GEMINI_API_KEY to test real AI.');
  console.warn('==================================================================\n');
  isMockMode = true;
} else {
  try {
    ai = new GoogleGenAI({ apiKey });
    console.log('Gemini AI SDK initialized successfully.');
  } catch (error) {
    console.error('Error initializing Gemini AI SDK:', error);
    isMockMode = true;
  }
}

// Helper for mock cards when API key is missing
function getMockCards(inputText) {
  const cards = [
    {
      question: "What is StudySpark?",
      answer: "StudySpark is an AI-powered study companion that automatically extracts key terms and concepts from notes to generate interactive flashcards."
    },
    {
      question: "How do I activate real AI generation?",
      answer: "Create a '.env' file inside the backend directory, add 'GEMINI_API_KEY=your_actual_key_here', and restart the server."
    },
    {
      question: "What model does StudySpark use?",
      answer: "It uses Google's 'gemini-2.5-flash' model, optimized for fast speed, high quality, and structured JSON output."
    },
    {
      question: "How do I review flashcards in StudySpark?",
      answer: "You can click on any card to flip it, use Study Mode to view them one-by-one, or bookmark cards to focus on difficult concepts."
    }
  ];

  if (inputText && inputText.trim().length > 10) {
    cards.unshift({
      question: "What note snippet was parsed?",
      answer: `The text submitted was: "${inputText.substring(0, 100)}${inputText.length > 100 ? '...' : ''}"`
    });
  }

  return cards;
}

app.post('/api/generate', async (req, res) => {
  const { text } = req.body;

  if (!text || text.trim() === '') {
    return res.status(400).json({ error: "Input text is required" });
  }

  console.log(`Received generate request (Text length: ${text.length} chars)`);

  if (isMockMode) {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    return res.json({ 
      flashcards: getMockCards(text),
      info: "Running in mock mode. Add GEMINI_API_KEY to backend/.env to activate real AI."
    });
  }

  const prompt = `Convert the following study notes or text into a JSON array of flashcards.
Each flashcard must be an object with two fields:
- "question": A clear, concise question testing a key concept from the text.
- "answer": A direct, helpful answer to the question.

Create as many relevant flashcards as needed to cover the main concepts in the text (typically 4 to 10 cards).
Text to convert:
${text}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            flashcards: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  question: { type: 'STRING' },
                  answer: { type: 'STRING' }
                },
                required: ['question', 'answer']
              }
            }
          },
          required: ['flashcards']
        }
      }
    });

    const responseText = response.text;
    console.log('Gemini Response received:', responseText);
    
    const data = JSON.parse(responseText);
    res.json({ flashcards: data.flashcards });
  } catch (error) {
    console.error('Error generating cards from Gemini:', error);
    
    // Check if it's an API Key or initialization issue
    if (error.status === 403 || error.message?.includes('API key')) {
      console.warn('API Key issue detected. Switching to Mock Mode.');
      return res.status(200).json({
        flashcards: getMockCards(text),
        info: "API Key error. Returned mock cards. Check your GEMINI_API_KEY configuration."
      });
    }

    res.status(500).json({ error: "Failed to generate flashcards: " + error.message });
  }
});

// Create a simple healthcheck route
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', mockMode: isMockMode });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
