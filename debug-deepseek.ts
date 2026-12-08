import { procesarConDeepSeekWeb } from './scripts/deepseek-web';

procesarConDeepSeekWeb("Responde únicamente con la palabra: HOLA")
  .then(r => {
    console.log('--- TEXTO CRUDO DEVUELTO POR DEEPSEEK ---');
    console.log(r);
    console.log('-----------------------------------------');
  })
  .catch(e => console.error('❌ FALLÓ EL TEST:', e));
