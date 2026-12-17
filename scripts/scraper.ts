import * as cheerio from 'cheerio';
import { chromium } from 'playwright';

export async function extraerTextoDeUrl(url: string): Promise<{ texto: string, metodo: 'rapido' | 'navegador' }> {
  
  // ─── PLAN A: Intento Rápido (Fetch + Cheerio) ───────────────────
  try {
    console.log(`⚡ [Scraper] Intento rápido (Fetch) para: ${url}`);
    const res = await fetch(url, { 
      headers: { 
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' 
      } 
    });
    const html = await res.text();
    const $ = cheerio.load(html);
    
    let texto = '';
    $('p').each((_, el) => { texto += $(el).text().trim() + '\n'; });
    
    // Si extrajimos más de 300 caracteres, asumimos que no hay paywall
    if (texto.length > 300) {
      return { texto, metodo: 'rapido' };
    }
    console.log(`⚠️ [Scraper] Texto muy corto (${texto.length} chars). Posible Paywall. Pasando a Plan B...`);
  } catch (e) {
    console.log(`⚠️ [Scraper] Fetch bloqueado o fallido. Pasando a Plan B...`);
  }

  // ─── PLAN B: Navegador Invisible (Playwright) ───────────────────
  console.log(`🕵️‍♂️ [Scraper] Abriendo navegador invisible para evadir bloqueos: ${url}`);
  
  // Nota para Servidor: Los argumentos '--no-sandbox' son necesarios si corres esto como root en un VPS Linux
  const browser = await chromium.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });
  
  const page = await context.newPage();
  
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    
    // Esperamos 2 segundos extra por si el JavaScript de la página inyecta el texto
    await page.waitForTimeout(2000);

    const texto = await page.evaluate(() => {
      const articulos = document.querySelectorAll('article p, main p, .article-body p, p');
      let contenido = '';
      articulos.forEach(p => {
        const t = (p as HTMLElement).innerText.trim();
        if (t.length > 20) contenido += t + '\n';
      });
      return contenido;
    });

    await browser.close();
    
    if (!texto || texto.length < 100) {
      throw new Error('El navegador cargó la página, pero no encontró párrafos de texto suficientes.');
    }
    
    return { texto, metodo: 'navegador' };
    
  } catch (error: any) {
    await browser.close();
    throw new Error(`Fallo total de extracción: ${error.message}`);
  }
}
