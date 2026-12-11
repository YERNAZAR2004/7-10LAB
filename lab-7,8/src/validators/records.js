const AppError = require('../middleware/AppError');
const allowedStatuses = ['Жоспарда','Орындалуда','Аяқталды'];
const allowedPriorities = ['Төмен','Орташа','Жоғары'];
function text(value, field, { required=false, min=0, max=500, allowEmpty=true } = {}) {
  if (value === undefined || value === null) {
    if (required) throw new AppError(422, `${field}: бұл өріс міндетті.`, 'VALIDATION_FAILED');
    return;
  }
  if (typeof value !== 'string') throw new AppError(422, `${field}: мәтіндік мән болуы керек.`, 'INVALID_FIELD_TYPE');
  const v = value.trim();
  if (required && !v) throw new AppError(422, `${field}: бос қалдыруға болмайды.`, 'REQUIRED_FIELD');
  if (!allowEmpty && !v) throw new AppError(422, `${field}: бос мәнге рұқсат жоқ.`, 'EMPTY_FIELD');
  if (v.length < min && v.length) throw new AppError(422, `${field}: кемінде ${min} таңба болуы керек.`, 'MIN_LENGTH');
  if (v.length > max) throw new AppError(422, `${field}: ең көбі ${max} таңба болуы керек.`, 'MAX_LENGTH');
}
function validateMongo(body) {
  text(body.title, 'Тақырып', {required:true,min:3,max:120});
  text(body.category, 'Санат', {max:50}); text(body.content, 'Сипаттама', {max:2000});
  if (body.priority !== undefined && !allowedPriorities.includes(body.priority)) throw new AppError(422, 'Басымдық мәні Төмен, Орташа немесе Жоғары болуы керек.', 'INVALID_PRIORITY');
  if (body.completed !== undefined && typeof body.completed !== 'boolean') throw new AppError(422, 'Аяқталу күйі boolean болуы керек.', 'INVALID_COMPLETED_VALUE');
}
function validateTask(body) {
  text(body.title, 'Тапсырма атауы', {required:true,min:3,max:150});
  text(body.description, 'Сипаттама', {max:2000});
  if (body.status !== undefined && !allowedStatuses.includes(body.status)) throw new AppError(422, 'Күйі Жоспарда, Орындалуда немесе Аяқталды болуы керек.', 'INVALID_STATUS');
  if (body.dueDate && Number.isNaN(Date.parse(body.dueDate))) throw new AppError(422, 'Орындау мерзімінің күні дұрыс емес.', 'INVALID_DATE');
  if (body.categoryId !== undefined && body.categoryId !== null && body.categoryId !== '' && (!Number.isInteger(Number(body.categoryId)) || Number(body.categoryId) < 1)) throw new AppError(422, 'Санат идентификаторы оң бүтін сан болуы керек.', 'INVALID_CATEGORY_ID');
  if (body.tags !== undefined && (!Array.isArray(body.tags) || body.tags.some(t => typeof t !== 'string' || !t.trim() || t.trim().length > 30))) throw new AppError(422, 'Тегтер 1–30 таңбалық мәтіндер тізімі болуы керек.', 'INVALID_TAGS');
}
function validateId(id, type='number') {
  if (type === 'mongo' && !/^[a-f\d]{24}$/i.test(id)) throw new AppError(400, 'MongoDB идентификаторы 24 таңбалы ObjectId болуы керек.', 'INVALID_IDENTIFIER');
  if (type === 'number' && (!/^\d+$/.test(String(id)) || Number(id) < 1)) throw new AppError(400, 'ID оң бүтін сан болуы керек.', 'INVALID_IDENTIFIER');
}
module.exports = { validateMongo, validateTask, validateId };
