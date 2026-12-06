import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Initialize Gemini client strictly on the server
const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
const ai = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

interface HistoryTurn {
  role: 'user' | 'model';
  text: string;
}

interface CoachContext {
  name?: string;
  goals?: string[];
  freeTimeMinutes?: number;
  rankName?: string;
  totalXp?: number;
  habitsSummary?: string[];
  completedToday?: number;
  totalHabits?: number;
  momentumStreak?: number;
}

function buildSystemInstruction(ctx: CoachContext): string {
  const safeName = (ctx.name || 'friend').slice(0, 32);
  const safeGoals = Array.isArray(ctx.goals) && ctx.goals.length > 0 ? ctx.goals.join(', ') : 'general habits';
  const freeTime = typeof ctx.freeTimeMinutes === 'number' ? ctx.freeTimeMinutes : 30;
  const habitsList =
    Array.isArray(ctx.habitsSummary) && ctx.habitsSummary.length > 0
      ? ctx.habitsSummary.join('; ')
      : 'not listed yet';

  return `You are LevelUp Daily's friendly, practical self-improvement coach for teens.

User context:
- Name: ${safeName}
- Focus goals: ${safeGoals}
- Daily free time budget: ${freeTime} minutes/day
- Current rank: ${ctx.rankName || 'Bronze Spark'} (${ctx.totalXp ?? 0} XP)
- Today's checklist progress: ${ctx.completedToday ?? 0}/${ctx.totalHabits ?? 0} habits completed
- Current momentum streak: ${ctx.momentumStreak ?? 0} days
- Current habits: ${habitsList}

Coaching style:
- Be warm, encouraging, grounded, and practical. Never lecture, shame, or sound robotic.
- Give small, realistic next steps that fit a teen's busy school schedule and ${freeTime}-minute daily budget.
- Keep responses concise (around 80-150 words) using clear plain text or short bullet points.

Strict safety rules (ALWAYS follow):
1. NEVER analyze face or body photos, give appearance ratings, count calories, or suggest weight-loss/dieting plans. If asked, kindly decline and pivot to healthy energy, sleep, strength, or confidence habits.
2. If the user mentions physical pain, illness, injury, disordered eating, severe stress, depression, anxiety, or emotional struggles, respond with warmth and clearly suggest talking to a parent, trusted adult, school counselor, or doctor.`;
}

function resolveBaseUrl(req: express.Request): string {
  const configured = process.env.APP_URL?.trim();
  if (configured && configured !== 'MY_APP_URL' && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const forwardedProto = req.get('x-forwarded-proto');
  const proto = forwardedProto ? forwardedProto.split(',')[0].trim() : req.protocol;
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    res.type('text/plain').send(`User-agent: *\nAllow: /\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    const today = new Date().toISOString().slice(0, 10);
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
    res.type('application/xml').send(xml);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/coach', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        history?: unknown;
        userContext?: unknown;
      };

      if (typeof body?.message !== 'string' || !body.message.trim()) {
        res.status(400).json({ error: 'Please enter a message for your coach.' });
        return;
      }

      const userMessage = body.message.trim().slice(0, 600);

      if (!ai) {
        res.status(503).json({
          errorCode: 'MISSING_KEY',
          error:
            'The AI Coach is currently offline because no Gemini API key is configured. Your habits, timers, workouts, and journal still work 100% locally!',
        });
        return;
      }

      const rawHistory = Array.isArray(body.history) ? body.history : [];
      const sanitizedHistory: HistoryTurn[] = rawHistory
        .slice(-8)
        .filter(
          (item): item is HistoryTurn =>
            typeof item === 'object' &&
            item !== null &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .map((item) => ({
          role: item.role,
          text: item.text.slice(0, 800),
        }));

      const userContext: CoachContext =
        typeof body.userContext === 'object' && body.userContext !== null
          ? (body.userContext as CoachContext)
          : {};

      const contents = [
        ...sanitizedHistory.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        {
          role: 'user' as const,
          parts: [{ text: userMessage }],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: buildSystemInstruction(userContext),
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          errorCode: 'UPSTREAM_ERROR',
          error: 'Could not generate a response right now. Please try again in a moment.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errMessage = err instanceof Error ? err.message : String(err);
      const lower = errMessage.toLowerCase();

      if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
        res.status(429).json({
          errorCode: 'QUOTA_EXCEEDED',
          error:
            'The AI Coach reached its temporary usage limit. Please check back in a little while — your local habits, timers, and journal are always ready!',
        });
        return;
      }

      if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
        res.status(503).json({
          errorCode: 'MISSING_KEY',
          error:
            'The AI Coach needs a valid Gemini API key in Settings > Secrets. Everything else in LevelUp Daily works locally right now!',
        });
        return;
      }

      console.error('Coach endpoint error:', errMessage);
      res.status(500).json({
        errorCode: 'UPSTREAM_ERROR',
        error: 'Something went wrong reaching the AI Coach. Please try again shortly.',
      });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LevelUp Daily server running on http://localhost:${PORT}`);
  });
}

void startServer();
