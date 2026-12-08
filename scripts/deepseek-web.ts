import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

chromium.use(StealthPlugin());

export async function procesarConDeepSeekWeb(prompt: string): Promise<string> {
  console.log('🤖 Abriendo Chrome (Invisible)...');
  
  const userDataDir = './data/browser-profile';
  
  const context = await chromium.launchPersistentContext(userDataDir, {
    headless: true, // Volvemos a invisible
    channel: 'chrome',
    viewport: { width: 1280, height: 800 },
    args: [
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage'
    ]
  });

  const page = context.pages()[0] || await context.newPage();
  
  try {
    if (!page.url().includes('deepseek.com')) {
      await page.goto('https://chat.deepseek.com/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    }

    await page.waitForTimeout(2000); 

    const inputSelector = 'textarea:not([name="g-recaptcha-response"])';
    await page.waitForSelector(inputSelector, { state: 'visible', timeout: 15000 });

    console.log('✍️ Escribiendo el prompt...');
    await page.fill(inputSelector, prompt);
    await page.keyboard.press('Enter');

    console.log('⏳ Esperando a que DeepSeek termine...');
    
    // Espera inteligente: esperamos a que el botón de "Detener generación" desaparezca
    // O a que el texto deje de cambiar. Por ahora, esperamos 15 segundos fijos.
    await page.waitForTimeout(15000); 

    const respuesta = await page.evaluate(() => {
      const mensajes = document.querySelectorAll('.ds-markdown, .markdown-body');
      if (mensajes.length > 0) {
        return mensajes[mensajes.length - 1].textContent || '';
      }
      return '';
    });

    console.log(`✅ Texto extraído (${respuesta.length} caracteres).`);
    return respuesta;

  } catch (error: any) {
    console.error('❌ Error en DeepSeek Web:', error.message);
    throw error;
  } finally {
    await context.close();
  }
}
