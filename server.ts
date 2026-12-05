import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import path from 'path';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '50mb' }));

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    hasApiKey: !!process.env.GEMINI_API_KEY,
    time: new Date().toISOString(),
  });
});

// Gemini Document Extraction Proxy Endpoint
app.post('/api/gemini/analyze-document', async (req: Request, res: Response) => {
  try {
    const { documentType, mimeType, base64Data, rawText, fileName } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
      });
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let contents: any[] = [];
    let systemInstruction = '';

    if (documentType === 'curriculum') {
      systemInstruction = `You are an expert pedagogical and curriculum analyst for vocational training institutes (التكوين المهني / Formation Professionnelle).
Your task is to analyze the provided curriculum document ("Programme pédagogique avec volume horaire" / "البرنامج البيداغوجي والحجم الساعي") and extract the complete hierarchical curriculum structure.
Extract:
1. Institution name (مؤسسة التكوين / Établissement) if present
2. Specialty (الشعبة / التخصص / Spécialité)
3. Training Level (المستوى التأهيلي / Niveau de qualification: e.g., BT, BTS, CAP, CMP, Technicien)
4. Group / Class (الفوج / Groupe) if mentioned
5. Academic Year (السنة التكوينية / Année de formation)
6. Modules: Array of modules. Each module has:
   - code or id (e.g., M01, Mod 1)
   - title (Arabic or French, as written)
   - officialAllocatedHours (total hours for the module)
   - theoreticalHours (ساعات نظري / théorique) if noted
   - practicalHours (ساعات تطبيقي / pratique) if noted
   - units / sequences: Array of units. Each unit has:
     - title (العنوان / Intitulé)
     - allocatedHours (ساعات الوحدة)
     - lessons: Array of lessons (title, allocatedHours, order, theoreticalHours, practicalHours, objective)
7. Total program hours (الحجم الساعي الإجمالي). Check that the sum of lesson/module hours matches or note discrepancies.

Return ONLY a valid JSON object matching the requested schema.`;
    } else if (documentType === 'timetable') {
      systemInstruction = `You are an expert timetable scheduling analyst for vocational training (التكوين المهني).
Your task is to analyze the provided weekly timetable document ("Emploi du temps" / "استعمال الزمن") and extract the schedule.
Timetables often have Days as columns and Time periods as rows, or vice versa.
Extract:
1. Institution name
2. Specialty
3. Group / Class
4. Teacher name (أستاذ / Formateur) if mentioned
5. Academic Year / Semester
6. Days: List of days active (e.g., Sunday to Thursday or Monday to Friday/Saturday)
7. Sessions: Array of teaching periods:
   - day (e.g., Sunday, Monday, etc., or الأحد، الإثنين)
   - startTime (e.g., "08:30" or "08h30")
   - endTime (e.g., "10:30" or "10h30")
   - durationHours (numeric, e.g., 2.0 or 1.5)
   - subject (المادة / الموديول / Module)
   - group (الفوج)
   - room (القاعة / الورشة / Salle / Atelier)
   - teacher (الأستاذ)
   - isBreak (boolean, true for pauses/recéss)
8. Total weekly teaching hours.

Return ONLY a valid JSON object matching the requested schema.`;
    } else if (documentType === 'template_analysis') {
      systemInstruction = `You are an expert document template and form designer.
Your task is to analyze an administrative document template (such as "Fiche de suivi de l'application du programme" or "Tableau de répartition hebdomadaire").
Identify:
1. Document title and purpose
2. Language (Arabic, French, or Bilingual)
3. Detected placeholder tags (like {{teacher_name}}, {{specialty}}, {{module}}, etc.)
4. Form fields and labels (Header fields like teacher, institution, group, semester, dates)
5. Table structure:
   - table title / purpose
   - headers list
   - sample data row structure
   - column mappings (e.g. date column, lesson title column, hours column, signature column)
   - identify which row represents the repeatable data row to be cloned for curriculum lessons or sessions.

Return ONLY a valid JSON object.`;
    } else {
      systemInstruction = 'Analyze the uploaded vocational document and extract all structured data and tables into a clean JSON object.';
    }

    // Build contents payload
    if (base64Data && mimeType) {
      contents = [
        {
          inlineData: {
            mimeType: mimeType,
            data: base64Data,
          },
        },
        {
          text: `Extract all structured information from this document: ${fileName || 'document'}. Pay special attention to Arabic and French vocational terminology and exact numbers for teaching hours.`,
        },
      ];
    } else if (rawText) {
      contents = [
        {
          text: `Here is the raw text extracted from the document:\n\n${rawText}\n\nAnalyze this document thoroughly and extract structured pedagogical data according to the instructions.`,
        },
      ];
    } else {
      return res.status(400).json({ error: 'Either base64Data with mimeType or rawText must be provided.' });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: 'application/json',
      },
    });

    const responseText = response.text || '{}';
    let parsedData = {};
    try {
      parsedData = JSON.parse(responseText);
    } catch (parseErr) {
      console.warn('Failed to parse model JSON directly, returning raw text wrap', parseErr);
      parsedData = { rawResponse: responseText };
    }

    res.json({
      success: true,
      documentType,
      data: parsedData,
    });
  } catch (err: any) {
    console.error('Error in /api/gemini/analyze-document:', err);
    res.status(500).json({
      error: err.message || 'Failed to analyze document with Gemini AI',
    });
  }
});

// Mount Vite or serve static files
async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req: Request, res: Response) => {
        res.sendFile(path.resolve(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
