// OpenAPI 3.0 сипаттамасы — /api-docs адресінде Swagger UI ретінде ашылады
const err = (description, example) => ({ description, content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' }, example: { error: example } } } });
const ok = (description, schemaRef, example) => ({ description, content: { 'application/json': { schema: schemaRef, ...(example ? { example } : {}) } } });
const R401 = err('Токен жоқ немесе жарамсыз', 'Токен берілмеген. Authorization: Bearer <token> қажет');
const R403 = err('Рөлге рұқсат жоқ', 'Рұқсат жоқ: бұл әрекет тек admin рөліне рұқсат етілген');
const idParam = (name = 'id', d = 'Ресурс ID') => ({ name, in: 'path', required: true, description: d, schema: { type: 'integer', example: 1 } });
const bearer = [{ bearerAuth: [] }];
const ref = n => ({ $ref: '#/components/schemas/' + n });

const flightExample = { id: 1, airline_id: 1, flight_number: 'SF101', origin: 'Алматы', destination: 'Астана', departure_date: '2026-12-20', departure_time: '10:30', price: 25000, seats: 59, status: 'Scheduled', airline: 'SkyFlight' };
const bookingExample = { id: 1, booking_code: 'SF-3A9C11F0', passenger_id: 1, flight_id: 1, user_id: 2, booking_date: '2026-12-02 10:00:00', seat_number: 'S60', status: 'Confirmed', total_price: 25000, full_name: 'Аружан Ермекова', email: 'aruzhan@example.com', passport_number: 'N12345678', phone: '+77771234567', flight_number: 'SF101', origin: 'Алматы', destination: 'Астана', departure_date: '2026-12-20', departure_time: '10:30' };
const userExample = { id: 2, full_name: 'Аружан Ермекова', email: 'aruzhan@example.com', role: 'user', created_at: '2026-12-02 10:00:00' };
const authExample = { message: 'Жүйеге кіру сәтті', token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...', user: userExample };
const flightBody = { flight_number: 'SF500', origin: 'Алматы', destination: 'Шымкент', departure_date: '2027-01-15', departure_time: '08:00', price: 30000, seats: 60 };
const bookingBody = { flight_id: 1, full_name: 'Аружан Ермекова', email: 'aruzhan@example.com', passport_number: 'N12345678', phone: '+77771234567' };

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'SkyFlight REST API',
    version: '2.0.0',
    description: 'Әуе рейстерін іздеу және брондау веб-қызметі (СӨЖ №2). JWT аутентификациясы, Admin/User рөлдері, сыртқы API интеграциясы (Open-Meteo, ExchangeRate-API).\n\n**Қалай тексеру:** `/auth/login` арқылы токен алыңыз → жоғарыдағы **Authorize** батырмасын басып, токенді қойыңыз.'
  },
  servers: [{ url: '/', description: 'Ағымдағы сервер' }],
  tags: [
    { name: 'Auth', description: 'Тіркелу және жүйеге кіру (JWT)' },
    { name: 'Flights', description: 'Рейстер: оқу — барлығына, басқару — тек Admin' },
    { name: 'Integration', description: 'Сыртқы API: ауа райы және валюта бағамы' },
    { name: 'Bookings', description: 'Брондаулар: User — өзінікі, Admin — барлығы' },
    { name: 'Users', description: 'Пайдаланушылар мен рөлдер (тек Admin)' }
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: { type: 'object', properties: { error: { type: 'string' } } },
      User: { type: 'object', properties: { id: { type: 'integer' }, full_name: { type: 'string' }, email: { type: 'string' }, role: { type: 'string', enum: ['admin', 'user'] }, created_at: { type: 'string' } }, example: userExample },
      AuthResponse: { type: 'object', properties: { message: { type: 'string' }, token: { type: 'string' }, user: ref('User') }, example: authExample },
      RegisterRequest: { type: 'object', required: ['full_name', 'email', 'password'], properties: { full_name: { type: 'string' }, email: { type: 'string', format: 'email' }, password: { type: 'string', minLength: 6 } }, example: { full_name: 'Аружан Ермекова', email: 'aruzhan@example.com', password: 'Secret123' } },
      LoginRequest: { type: 'object', required: ['email', 'password'], properties: { email: { type: 'string' }, password: { type: 'string' } }, example: { email: 'aruzhan@example.com', password: 'Secret123' } },
      Flight: { type: 'object', properties: { id: { type: 'integer' }, airline_id: { type: 'integer' }, flight_number: { type: 'string' }, origin: { type: 'string' }, destination: { type: 'string' }, departure_date: { type: 'string', format: 'date' }, departure_time: { type: 'string' }, price: { type: 'number' }, seats: { type: 'integer' }, status: { type: 'string' }, airline: { type: 'string' } }, example: flightExample },
      FlightInput: { type: 'object', required: ['flight_number', 'origin', 'destination', 'departure_date', 'departure_time', 'price'], properties: { flight_number: { type: 'string' }, origin: { type: 'string' }, destination: { type: 'string' }, departure_date: { type: 'string', format: 'date' }, departure_time: { type: 'string', example: '08:00' }, price: { type: 'number' }, seats: { type: 'integer' } }, example: flightBody },
      Booking: { type: 'object', example: bookingExample, properties: { id: { type: 'integer' }, booking_code: { type: 'string' }, flight_id: { type: 'integer' }, user_id: { type: 'integer' }, status: { type: 'string', enum: ['Confirmed', 'Cancelled'] }, seat_number: { type: 'string' }, total_price: { type: 'number' }, full_name: { type: 'string' }, email: { type: 'string' }, passport_number: { type: 'string' } } },
      BookingInput: { type: 'object', required: ['flight_id', 'full_name', 'email', 'passport_number'], properties: { flight_id: { type: 'integer' }, full_name: { type: 'string' }, email: { type: 'string' }, passport_number: { type: 'string' }, phone: { type: 'string' } }, example: bookingBody },
      Weather: { type: 'object', example: { flight_id: 1, flight_number: 'SF101', destination: 'Астана', weather: { city: 'Астана', temperature: -12.4, humidity: 78, wind_speed: 14.2, description: 'Бұлтты', observed_at: '2026-12-02T21:30', source: 'open-meteo.com' } } },
      Price: { type: 'object', example: { flight_id: 1, flight_number: 'SF101', price_kzt: 25000, currency: 'USD', rate: 0.00193, converted: 48.25, updated_at: 'Wed, 02 Dec 2026 00:02:31 +0000', source: 'open.er-api.com' } }
    }
  },
  paths: {
    '/auth/register': { post: { tags: ['Auth'], summary: 'Жаңа пайдаланушыны тіркеу (рөлі: user)', requestBody: { required: true, content: { 'application/json': { schema: ref('RegisterRequest') } } }, responses: { 201: ok('Тіркелді, JWT қайтарылады', ref('AuthResponse'), { ...authExample, message: 'Тіркелу сәтті өтті' }), 400: err('Жарамсыз дерек', 'Құпиясөз кемінде 6 таңба болуы керек'), 409: err('Email бос емес', 'Бұл email бұрын тіркелген') } } },
    '/auth/login': { post: { tags: ['Auth'], summary: 'Жүйеге кіру, JWT алу', requestBody: { required: true, content: { 'application/json': { schema: ref('LoginRequest'), examples: { user: { summary: 'User', value: { email: 'aruzhan@example.com', password: 'Secret123' } }, admin: { summary: 'Admin', value: { email: 'admin@skyflight.kz', password: 'Admin12345' } } } } } }, responses: { 200: ok('Сәтті', ref('AuthResponse')), 400: err('Дерек жетіспейді', 'Email және құпиясөз міндетті'), 401: err('Қате email/құпиясөз', 'Email немесе құпиясөз қате') } } },
    '/auth/me': { get: { tags: ['Auth'], summary: 'Ағымдағы пайдаланушы', security: bearer, responses: { 200: ok('Пайдаланушы', ref('User')), 401: R401 } } },

    '/api/flights': {
      get: { tags: ['Flights'], summary: 'Рейстер тізімі (сүзгілермен)', parameters: [{ name: 'from', in: 'query', schema: { type: 'string' }, example: 'Алматы' }, { name: 'to', in: 'query', schema: { type: 'string' }, example: 'Астана' }, { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } }], responses: { 200: ok('Рейстер', { type: 'array', items: ref('Flight') }) } },
      post: { tags: ['Flights'], summary: 'Рейс қосу (Admin)', security: bearer, requestBody: { required: true, content: { 'application/json': { schema: ref('FlightInput') } } }, responses: { 201: ok('Қосылды', ref('Flight')), 400: err('Жарамсыз дерек', 'Баға оң сан болуы керек'), 401: R401, 403: R403, 409: err('Рейс нөмірі бос емес', 'UNIQUE constraint failed: flights.flight_number') } }
    },
    '/api/flights/xml': { get: { tags: ['Flights'], summary: 'Рейстер XML форматында', responses: { 200: { description: 'XML', content: { 'application/xml': { example: '<?xml version="1.0" encoding="UTF-8"?><flights><flight><id>1</id><number>SF101</number><origin>Алматы</origin><destination>Астана</destination></flight></flights>' } } } } } },
    '/api/flights/{id}': {
      get: { tags: ['Flights'], summary: 'Бір рейс', parameters: [idParam()], responses: { 200: ok('Рейс', ref('Flight')), 404: err('Табылмады', 'Рейс табылмады') } },
      put: { tags: ['Flights'], summary: 'Рейсті өзгерту (Admin)', security: bearer, parameters: [idParam()], requestBody: { required: true, content: { 'application/json': { schema: ref('FlightInput') } } }, responses: { 200: ok('Өзгертілді', ref('Flight')), 400: err('Жарамсыз дерек', 'Баға оң сан болуы керек'), 401: R401, 403: R403, 404: err('Табылмады', 'Рейс табылмады') } },
      delete: { tags: ['Flights'], summary: 'Рейсті жою (Admin)', security: bearer, parameters: [idParam()], responses: { 200: ok('Жойылды', { type: 'object' }, { message: 'Рейс жойылды', id: 5 }), 401: R401, 403: R403, 404: err('Табылмады', 'Рейс табылмады'), 409: err('Брондаулар бар', 'Бұл рейске брондаулар бар, алдымен оларды жойыңыз') } }
    },
    '/api/airlines': { get: { tags: ['Flights'], summary: 'Әуекомпаниялар', responses: { 200: ok('Тізім', { type: 'array', items: { type: 'object' } }, [{ id: 1, name: 'SkyFlight', code: 'SF', country: 'Қазақстан' }]) } } },

    '/api/flights/{id}/weather': { get: { tags: ['Integration'], summary: 'Бару қаласындағы ауа райы (Open-Meteo)', parameters: [idParam('id', 'Рейс ID')], responses: { 200: ok('Ауа райы', ref('Weather')), 404: err('Рейс табылмады', 'Рейс табылмады'), 502: err('Сыртқы сервис қате жауап берді', 'Сыртқы сервис қате жауап қайтарды (HTTP 500)'), 503: err('Сыртқы сервис қолжетімсіз', 'Сыртқы сервис қолжетімсіз: байланыс орнатылмады') } } },
    '/api/flights/{id}/price': { get: { tags: ['Integration'], summary: 'Билет бағасын басқа валютаға аудару (ExchangeRate-API)', parameters: [idParam('id', 'Рейс ID'), { name: 'currency', in: 'query', schema: { type: 'string', default: 'USD' }, example: 'USD' }], responses: { 200: ok('Бағасы', ref('Price')), 400: err('Белгісіз валюта', 'Белгісіз валюта: XYZ'), 404: err('Рейс табылмады', 'Рейс табылмады'), 502: err('Сыртқы сервис қате жауап берді', 'Валюта бағамы алынбады'), 503: err('Сыртқы сервис қолжетімсіз', 'Сыртқы сервис қолжетімсіз: жауап күту уақыты өтті') } } },

    '/api/bookings': {
      get: { tags: ['Bookings'], summary: 'Брондаулар: User — өзінікі, Admin — барлығы', security: bearer, responses: { 200: ok('Тізім', { type: 'array', items: ref('Booking') }), 401: R401 } },
      post: { tags: ['Bookings'], summary: 'Билет брондау (тіркелген пайдаланушы)', security: bearer, requestBody: { required: true, content: { 'application/json': { schema: ref('BookingInput') } } }, responses: { 201: ok('Брондау жасалды', ref('Booking')), 400: err('Жарамсыз дерек', 'Рейс, аты-жөні, email және құжат нөмірі міндетті'), 401: R401, 404: err('Рейс табылмады', 'Рейс табылмады'), 409: err('Қайталану/орын жоқ', 'Бос орын қалмады') } }
    },
    '/api/bookings/{id}': {
      get: { tags: ['Bookings'], summary: 'Бір брондау (иесі немесе Admin)', security: bearer, parameters: [idParam()], responses: { 200: ok('Брондау', ref('Booking')), 401: R401, 403: err('Басқа біреудің брондауы', 'Рұқсат жоқ: бұл брондау сізге тиесілі емес'), 404: err('Табылмады', 'Брондау табылмады') } },
      put: { tags: ['Bookings'], summary: 'Жолаушы деректерін өзгерту (иесі немесе Admin)', security: bearer, parameters: [idParam()], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object' }, example: { full_name: 'Аружан Ермекова', email: 'aruzhan@example.com', passport_number: 'N87654321', phone: '+77770000000' } } } }, responses: { 200: ok('Өзгертілді', ref('Booking')), 400: err('Жарамсыз дерек', 'Аты-жөні, email немесе құжат нөмірі қате'), 401: R401, 403: err('Басқа біреудің брондауы', 'Рұқсат жоқ: бұл брондау сізге тиесілі емес'), 404: err('Табылмады', 'Брондау табылмады') } },
      delete: { tags: ['Bookings'], summary: 'Брондауды біржола жою (тек Admin)', security: bearer, parameters: [idParam()], responses: { 200: ok('Жойылды', { type: 'object' }, { message: 'Брондау жойылды', id: 1 }), 401: R401, 403: R403, 404: err('Табылмады', 'Брондау табылмады') } }
    },
    '/api/bookings/{id}/cancel': { patch: { tags: ['Bookings'], summary: 'Брондауды болдырмау (иесі немесе Admin)', security: bearer, parameters: [idParam()], responses: { 200: ok('Болдырылмады', ref('Booking'), { ...bookingExample, status: 'Cancelled' }), 401: R401, 403: err('Басқа біреудің брондауы', 'Рұқсат жоқ: бұл брондау сізге тиесілі емес'), 404: err('Табылмады', 'Брондау табылмады') } } },

    '/api/users': { get: { tags: ['Users'], summary: 'Барлық пайдаланушылар (Admin)', security: bearer, responses: { 200: ok('Тізім', { type: 'array', items: ref('User') }), 401: R401, 403: R403 } } },
    '/api/users/{id}/role': { patch: { tags: ['Users'], summary: 'Пайдаланушыға рөл тағайындау (Admin)', security: bearer, parameters: [idParam()], requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { role: { type: 'string', enum: ['admin', 'user'] } } }, example: { role: 'admin' } } } }, responses: { 200: ok('Рөл өзгерді', ref('User'), { ...userExample, role: 'admin' }), 400: err('Жарамсыз рөл', "Рөл 'admin' немесе 'user' болуы керек"), 401: R401, 403: R403, 404: err('Табылмады', 'Пайдаланушы табылмады') } } },
    '/api/admin/error-test': { get: { tags: ['Users'], summary: '500 қатесін тексеруге арналған демо (Admin)', security: bearer, responses: { 500: err('Сервер қатесі', 'Сервер қатесі'), 401: R401, 403: R403 } } }
  }
};
