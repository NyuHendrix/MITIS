const MODELO = 'local:regresion-lineal-v1';

function redondear(valor, decimales = 2) {
  if (!Number.isFinite(valor)) return null;
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
}

function regresionLineal(valores = []) {
  const datos = valores.map((valor) => Number(valor)).filter((valor) => Number.isFinite(valor));
  const n = datos.length;
  if (n < 2) {
    return { valido: false, n, pendiente: null, intercepto: null, r2: null };
  }

  const mediaX = (n - 1) / 2;
  const mediaY = datos.reduce((total, valor) => total + valor, 0) / n;
  let sumaXY = 0;
  for (let indice = 0; indice < n; indice += 1) sumaXY += indice * datos[indice];
  const sumaX2 = (n * (n - 1) * (2 * n - 1)) / 6;
  const numerador = sumaXY - n * mediaX * mediaY;
  const denominador = sumaX2 - n * mediaX * mediaX;
  if (denominador === 0) {
    return { valido: false, n, pendiente: null, intercepto: null, r2: null };
  }

  const pendiente = numerador / denominador;
  const intercepto = mediaY - pendiente * mediaX;
  let sumaCuadradosTotal = 0;
  let sumaCuadradosResidual = 0;
  for (let indice = 0; indice < n; indice += 1) {
    const estimado = intercepto + pendiente * indice;
    sumaCuadradosTotal += (datos[indice] - mediaY) ** 2;
    sumaCuadradosResidual += (datos[indice] - estimado) ** 2;
  }
  const r2 = sumaCuadradosTotal === 0
    ? 1
    : 1 - sumaCuadradosResidual / sumaCuadradosTotal;

  return { valido: true, n, pendiente, intercepto, r2 };
}

function pronosticarSerie(valores = [], { horizonte = 3 } = {}) {
  const datos = valores.map((valor) => Number(valor));
  if (datos.some((valor) => !Number.isFinite(valor))) {
    throw new Error('La serie contiene valores no numéricos.');
  }

  const modelo = regresionLineal(datos);
  const pasos = Math.max(1, Math.min(Math.trunc(horizonte) || 1, 24));
  const pronostico = [];
  let tendencia = 'indeterminada';
  let confiable = false;

  if (modelo.valido) {
    if (modelo.pendiente > 0.01) tendencia = 'creciente';
    else if (modelo.pendiente < -0.01) tendencia = 'decreciente';
    else tendencia = 'estable';
    confiable = modelo.n >= 3 && modelo.r2 >= 0.5;
    for (let paso = 1; paso <= pasos; paso += 1) {
      const valor = modelo.intercepto + modelo.pendiente * (modelo.n - 1 + paso);
      pronostico.push({ paso, valor: redondear(Math.max(valor, 0)) });
    }
  }

  return {
    modelo: MODELO,
    valido: modelo.valido,
    n: modelo.n,
    tendencia,
    pendiente: redondear(modelo.pendiente, 4),
    intercepto: redondear(modelo.intercepto, 2),
    r2: redondear(modelo.r2, 3),
    confiable,
    horizonte: pasos,
    pronostico,
  };
}

module.exports = { MODELO, redondear, regresionLineal, pronosticarSerie };
