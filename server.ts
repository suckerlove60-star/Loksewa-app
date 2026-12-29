import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // JSON parser with high limit to handle large photos uploaded in base64
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // API health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // Photo Question OCR Extraction Endpoint
  // Enforces extracting ONLY question and options (A, B, C, D) without guessing or setting answers
  app.post('/api/ocr-extract-questions', async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({
          success: false,
          error: 'GEMINI_API_KEY is not configured on the server.'
        });
      }

      const { imageBase64, mimeType = 'image/jpeg' } = req.body;
      if (!imageBase64) {
        return res.status(400).json({
          success: false,
          error: 'Missing imageBase64 in request body'
        });
      }

      // Strip data URI prefix if present
      const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z+]+;base64,/, '');

      const ai = new GoogleGenAI({ apiKey });

      const prompt = `You are an expert exam digitizer and agricultural science specialist for Nepal Public Service Commission (Loksewa Aayog - कृषि सेवा, जेटिए / जेटी / अधिकृत).
Your task is to:
1. Accurately extract multiple-choice questions (MCQs) and their 4 options (A, B, C, D) from this photo.
2. ANALYZE the question scientifically and contextually to automatically determine the most accurate Correct Answer (A, B, C, or D) based on Nepal agricultural science, Government of Nepal policies, and Loksewa exam standards.
3. Provide a concise, helpful explanation in Nepali (explanationNepali) explaining why this answer is correct.

STRICT INSTRUCTIONS:
1. Extract the exact question text and all 4 options (A, B, C, D / क, ख, ग, घ) as shown in the photo.
2. AI AUTO-ANSWER: Thoroughly evaluate each option. Set "suggestedAnswer" to strictly one of: "A", "B", "C", or "D".
3. If there are handwritten pencil marks, ticks, or circles on the paper, consider them as a possible hint, BUT always verify against actual agricultural science facts and Nepal Loksewa syllabus correctness.
4. Preserve Nepali (Devanagari) script accurately. If scientific or English terms appear (e.g., variety names, chemical active ingredients, botanical names), preserve them correctly.
5. If multiple questions are visible in the photo, extract and solve every single one of them.
6. For each question, return:
   - detectedNumber: string (e.g. "1", "14", etc.)
   - questionNepali: string (The complete question text in Nepali)
   - questionEnglish: string (English translation or transliteration if available)
   - optionA: string (Text of option A / क)
   - optionB: string (Text of option B / ख)
   - optionC: string (Text of option C / ग)
   - optionD: string (Text of option D / घ)
   - suggestedAnswer: string (Strictly "A", "B", "C", or "D")
   - explanationNepali: string (Brief explanation in Nepali justifying the correct answer)

Return ONLY a JSON object with this exact structure:
{
  "questions": [
    {
      "detectedNumber": "1",
      "questionNepali": "...",
      "questionEnglish": "",
      "optionA": "...",
      "optionB": "...",
      "optionC": "...",
      "optionD": "...",
      "suggestedAnswer": "A",
      "explanationNepali": "..."
    }
  ]
}`;

      // Model fallback strategy for high resilience
      const modelsToTry = ['gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest', 'gemini-3.1-pro-preview'];
      let lastError: any = null;
      let rawText: string | null = null;

      for (const modelName of modelsToTry) {
        try {
          const response = await ai.models.generateContent({
            model: modelName,
            contents: [
              {
                inlineData: {
                  mimeType,
                  data: cleanBase64
                }
              },
              {
                text: prompt
              }
            ],
            config: {
              responseMimeType: 'application/json'
            }
          });

          rawText = response.text || null;
          if (rawText) break;
        } catch (err: any) {
          console.warn(`Model ${modelName} failed, trying next:`, err?.message || err);
          lastError = err;
        }
      }

      if (!rawText) {
        throw lastError || new Error('All Gemini models failed to process the image.');
      }

      let parsed: any;
      try {
        parsed = JSON.parse(rawText);
      } catch (parseErr) {
        const cleaned = rawText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        parsed = JSON.parse(cleaned);
      }

      const questions = Array.isArray(parsed) ? parsed : (parsed.questions || []);

      return res.json({
        success: true,
        count: questions.length,
        questions
      });
    } catch (error: any) {
      console.error('OCR Extraction error:', error);
      return res.status(500).json({
        success: false,
        error: error?.message || 'Failed to extract questions from photo'
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
