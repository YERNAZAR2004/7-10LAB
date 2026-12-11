// Сыртқы веб-қызметтермен интеграция (External API)
// 1) Open-Meteo — қаладағы ауа райы (API кілті қажет емес)  https://open-meteo.com
// 2) ExchangeRate-API (open.er-api.com) — валюта бағамы (API кілті қажет емес)

const WEATHER_URL = process.env.WEATHER_API_URL || 'https://api.open-meteo.com/v1/forecast';
const RATES_URL = process.env.RATES_API_URL || 'https://open.er-api.com/v6/latest';
const TIMEOUT_MS = Number(process.env.EXTERNAL_TIMEOUT_MS || 5000);

// Рейс қалаларының координаттары
const CITIES = {
  'Алматы': { lat: 43.238, lon: 76.946 },
  'Астана': { lat: 51.169, lon: 71.449 },
  'Атырау': { lat: 47.094, lon: 51.924 },
  'Ақтау': { lat: 43.651, lon: 51.198 },
  'Түркістан': { lat: 43.297, lon: 68.251 },
  'Шымкент': { lat: 42.341, lon: 69.590 },
  'Қарағанды': { lat: 49.806, lon: 73.085 },
  'Қызылорда': { lat: 44.853, lon: 65.509 },
  'Өскемен': { lat: 49.948, lon: 82.628 }
};

const WEATHER_CODES = {
  0: 'Ашық аспан', 1: 'Негізінен ашық', 2: 'Ішінара бұлтты', 3: 'Бұлтты', 45: 'Тұман', 48: 'Қырау тұман',
  51: 'Әлсіз сіркіреме', 53: 'Сіркіреме', 55: 'Күшті сіркіреме', 61: 'Әлсіз жаңбыр', 63: 'Жаңбыр', 65: 'Нөсер',
  71: 'Әлсіз қар', 73: 'Қар', 75: 'Қалың қар', 80: 'Жауын', 81: 'Күшті жауын', 82: 'Өте күшті жауын',
  85: 'Қар жауыны', 86: 'Күшті қар жауыны', 95: 'Найзағай', 96: 'Бұршақты найзағай', 99: 'Күшті бұршақ'
};

const fail = (status, message) => Object.assign(new Error(message), { status });

async function getJson(url) {
  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    // Желі жоқ, DNS қатесі немесе timeout
    throw fail(503, 'Сыртқы сервис қолжетімсіз: ' + (e.name === 'TimeoutError' ? 'жауап күту уақыты өтті' : 'байланыс орнатылмады'));
  }
  if (!response.ok) throw fail(502, 'Сыртқы сервис қате жауап қайтарды (HTTP ' + response.status + ')');
  try { return await response.json(); } catch { throw fail(502, 'Сыртқы сервистің жауабы JSON емес'); }
}

async function getWeather(city) {
  const c = CITIES[city];
  if (!c) throw fail(404, 'Бұл қала үшін координаттар жоқ: ' + city);
  const url = `${WEATHER_URL}?latitude=${c.lat}&longitude=${c.lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;
  const data = await getJson(url);
  if (!data.current) throw fail(502, 'Ауа райы деректері табылмады');
  return {
    city,
    temperature: data.current.temperature_2m,
    humidity: data.current.relative_humidity_2m,
    wind_speed: data.current.wind_speed_10m,
    description: WEATHER_CODES[data.current.weather_code] || 'Белгісіз',
    observed_at: data.current.time,
    source: 'open-meteo.com'
  };
}

async function convertPrice(amountKzt, currency) {
  const code = String(currency || 'USD').toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) throw fail(400, 'Валюта коды 3 әріптен тұруы керек (мысалы USD, EUR, RUB)');
  const data = await getJson(`${RATES_URL}/KZT`);
  if (data.result !== 'success' || !data.rates) throw fail(502, 'Валюта бағамы алынбады');
  const rate = data.rates[code];
  if (!rate) throw fail(400, 'Белгісіз валюта: ' + code);
  return {
    price_kzt: amountKzt,
    currency: code,
    rate,
    converted: Math.round(amountKzt * rate * 100) / 100,
    updated_at: data.time_last_update_utc,
    source: 'open.er-api.com'
  };
}

module.exports = { getWeather, convertPrice, CITIES };
