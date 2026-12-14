const STOPWORDS = new Set([
  'a', 'al', 'algo', 'algunas', 'algunos', 'ante', 'antes', 'ayuda', 'ayudame', 'como', 'con',
  'contra', 'cual', 'cuales', 'cuando', 'cuanto', 'cuanta', 'cuantos', 'cuantas', 'de', 'del',
  'desde', 'dame', 'dime', 'donde', 'dos', 'el', 'ella', 'ellas', 'ellos', 'en', 'entre', 'era',
  'es', 'esa', 'esas', 'ese', 'eso', 'esos', 'esta', 'estas', 'este', 'esto', 'estos', 'explicame',
  'favor', 'fue', 'gracias', 'ha', 'hace', 'hacia', 'hasta', 'hay', 'hola', 'la', 'las', 'le',
  'les', 'lo', 'los', 'mas', 'me', 'mi', 'mis', 'mucho', 'muy', 'necesito', 'no', 'nos', 'o',
  'otra', 'otras', 'otro', 'otros', 'para', 'pero', 'poco', 'podes', 'poder', 'podria', 'podrias',
  'por', 'porfavor', 'porque', 'puede', 'pueden', 'puedes', 'puedo', 'que', 'quiero', 'quien',
  'sabes', 'se', 'ser', 'si', 'sin', 'sobre', 'son', 'su', 'sus', 'te', 'tengo', 'tiene',
  'tienen', 'todo', 'tu', 'tus', 'un', 'una', 'unas', 'uno', 'unos', 'usted', 'ustedes', 'y', 'ya',
]);

function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function raiz(palabra) {
  let resultado = palabra;
  if (resultado.length > 4 && resultado.endsWith('es')) {
    resultado = resultado.slice(0, -2);
  } else if (resultado.length > 3 && resultado.endsWith('s')) {
    resultado = resultado.slice(0, -1);
  }
  if (resultado.length > 5
    && resultado.endsWith('e')
    && !/[aeiou]/.test(resultado[resultado.length - 2])) {
    resultado = resultado.slice(0, -1);
  }
  return resultado;
}

function tokenizar(texto) {
  return normalizar(texto)
    .split(' ')
    .filter(Boolean)
    .filter((token) => !/^\d+$/.test(token))
    .filter((token) => token.length >= 3)
    .filter((token) => !STOPWORDS.has(token))
    .map(raiz);
}

module.exports = { normalizar, raiz, tokenizar, STOPWORDS };
