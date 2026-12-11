const express = require('express');
const AppError = require('../middleware/AppError');
const router = express.Router();
const attempts = new Map();

// Оқу мақсатындағы endpoint: HTTP қателерін браузерден тексеруге арналған.
router.get('/errors/:code', (req, res, next) => {
  const code = Number(req.params.code);
  const examples = {
    400: 'Сұраныс деректері қате немесе міндетті өріс толтырылмаған.',
    401: 'Бұл әрекетті орындау үшін жүйеге кіру қажет.',
    403: 'Бұл ресурсқа кіруге рұқсат жоқ.',
    404: 'Сұралған жазба немесе ресурс табылмады.',
    409: 'Мұндай жазба бұрыннан бар немесе деректер арасында қайшылық бар.',
    422: 'Деректер форматы дұрыс, бірақ бизнес-ережелерге сәйкес емес.',
    429: 'Сұраныс саны шектен асты. Кейінірек қайталап көріңіз.',
    500: 'Сервер ішінде күтпеген қате пайда болды.',
    503: 'Қызмет уақытша қолжетімсіз.'
  };
  if (!examples[code]) return next(new AppError(400, 'Қолдау көрсетілетін кодты таңдаңыз.', 'UNKNOWN_DEMO_CODE'));
  if (code === 429) {
    const key = req.ip; const count = (attempts.get(key) || 0) + 1; attempts.set(key, count);
    if (count > 3) { attempts.delete(key); return next(new AppError(429, examples[429], 'TOO_MANY_REQUESTS')); }
    return next(new AppError(429, `${examples[429]} (Демо: ${count}/3)`, 'TOO_MANY_REQUESTS'));
  }
  next(new AppError(code, examples[code], `DEMO_${code}`));
});
module.exports = router;
