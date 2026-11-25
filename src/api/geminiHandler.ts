import { GoogleGenAI } from '@google/genai';
import { IncomingMessage, ServerResponse } from 'http';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY ortam değişkeni tanımlı değil. Lütfen Ayarlar > Gizli Anahtarlar (Secrets) panelini kontrol edin.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseJsonBody<T>(req: IncomingMessage): Promise<T> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', chunk => {
      data += chunk;
    });
    req.on('end', () => {
      try {
        const parsed = data ? JSON.parse(data) : {};
        resolve(parsed as T);
      } catch (err) {
        reject(new Error('Geçersiz JSON verisi: ' + (err as Error).message));
      }
    });
    req.on('error', err => reject(err));
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-cache',
  });
  res.end(JSON.stringify(data));
}

export async function handleApiRequest(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
  const url = req.url || '';
  if (!url.startsWith('/api/gemini/')) {
    return false;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return true;
  }

  try {
    const ai = getAiClient();

    if (url === '/api/gemini/generate-outline') {
      const body = await parseJsonBody<{
        topic: string;
        targetAudience?: string;
        tone?: string;
        language?: string;
        chapterCount?: number;
      }>(req);

      if (!body.topic || !body.topic.trim()) {
        sendJson(res, 400, { error: 'Kitap konusu boş bırakılamaz.' });
        return true;
      }

      const chapterCount = Math.min(8, Math.max(2, body.chapterCount || 4));
      const language = body.language || 'tr';
      const langName = language === 'tr' ? 'Türkçe' : language === 'en' ? 'English' : language;

      const prompt = `Sen profesyonel bir kitap editörü ve çok satan yazarsın. Aşağıdaki konu için bir e-kitap taslağı hazırla:
Konu: ${body.topic}
Hedef Kitle: ${body.targetAudience || 'Genel okuyucular ve profesyoneller'}
Ton / Üslup: ${body.tone || 'Pratik, ilham verici, akıcı ve bilgilendirici'}
Bölüm Sayısı: ${chapterCount}
Dil: ${langName}

Lütfen yanıtını SADECE geçerli bir JSON nesnesi olarak döndür. JSON yapısı tam olarak şöyle olmalıdır:
{
  "title": "Çarpıcı ve profesyonel kitap başlığı",
  "subtitle": "Açıklayıcı alt başlık",
  "description": "Kitabın 2-3 cümlelik arka kapak / tanıtım bülteni",
  "suggestedAuthor": "Önerilen yazar adı veya unvanı",
  "tagline": "Kısa çarpıcı slogan (maks 5 kelime)",
  "chapters": [
    {
      "title": "Bölüm Başlığı",
      "subtitle": "Bölüm alt başlığı",
      "summary": "Bu bölümde ele alınacak ana fikirler ve hedefler (1-2 cümle)"
    }
  ]
}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });

      const responseText = response.text || '{}';
      const parsed = JSON.parse(responseText);
      sendJson(res, 200, parsed);
      return true;
    }

    if (url === '/api/gemini/generate-chapter') {
      const body = await parseJsonBody<{
        bookTitle: string;
        chapterTitle: string;
        chapterSubtitle?: string;
        summary?: string;
        language?: string;
        tone?: string;
      }>(req);

      const langName = (body.language === 'tr' || !body.language) ? 'Türkçe' : 'English';

      const prompt = `Sen alanında uzman bir yazarsın. Aşağıdaki kitap bölümünün tam içeriğini Markdown formatında yaz.
Kitap Adı: ${body.bookTitle}
Bölüm Adı: ${body.chapterTitle}
Bölüm Alt Başlığı: ${body.chapterSubtitle || ''}
Bölüm Özeti/Kapsamı: ${body.summary || ''}
Hedef Dil: ${langName}
Üslup: ${body.tone || 'Akıcı, derinlikli, pratik ve öğretici'}

Biçimlendirme Kuralları:
- Bölüm için güçlü bir giriş paragrafı yaz.
- 2-3 adet mantıksal alt başlık (## Başlık) kullan.
- Madde imleri (- Madde) ve önemli ipuçları ekle.
- En az bir adet alıntı veya vurgu kutusu (> [!NOTE] Önemli bilgi...) ekle.
- Bölüm sonunda pratik bir çıkarım veya kontrol listesi sun.
- İçerik yaklaşık 350-500 kelime civarında, somut ve doyurucu olsun.
- Başlangıçta Bölüm adını # ile tekrar yazma, doğrudan metne başla.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      const content = response.text || '';
      sendJson(res, 200, { content });
      return true;
    }

    if (url === '/api/gemini/enhance-text') {
      const body = await parseJsonBody<{
        text: string;
        action: 'expand' | 'summarize' | 'polish' | 'actionable';
        language?: string;
      }>(req);

      if (!body.text || !body.text.trim()) {
        sendJson(res, 400, { error: 'Geliştirilecek metin boş olamaz.' });
        return true;
      }

      let instruction = 'Metni daha akıcı ve profesyonel hale getir.';
      if (body.action === 'expand') {
        instruction = 'Metni daha detaylandır, somut örnekler ve açıklamalar ekleyerek zenginleştir.';
      } else if (body.action === 'summarize') {
        instruction = 'Metnin ana fikrini koruyarak daha kısa, öz ve net bir biçimde özetle.';
      } else if (body.action === 'actionable') {
        instruction = 'Metni doğrudan uygulanabilir adımlara ve pratik kontrol listesine dönüştür.';
      }

      const prompt = `${instruction}
Orijinal Metin:
${body.text}

Yanıtında sadece geliştirilmiş Markdown metnini döndür, ek açıklama ekleme.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
      });

      const enhancedText = response.text || '';
      sendJson(res, 200, { enhancedText });
      return true;
    }

    sendJson(res, 404, { error: 'Bilinmeyen endpoint' });
    return true;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Bilinmeyen hata';
    console.error('Gemini API Error:', message);
    sendJson(res, 500, { error: message });
    return true;
  }
}
