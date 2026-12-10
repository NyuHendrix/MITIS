export function convertCurrencyAmount(amount, from, to, rates) {
  if (String(amount).trim() === '') return null;
  const value = Number(amount);
  const fromRate = rates?.[from];
  const toRate = rates?.[to];

  if (
    !Number.isFinite(value)
    || value < 0
    || !Number.isFinite(fromRate)
    || fromRate <= 0
    || !Number.isFinite(toRate)
    || toRate <= 0
  ) {
    return null;
  }

  return (value / fromRate) * toRate;
}

export function calculate(left, operator, right) {
  if (String(left).trim() === '' || String(right).trim() === '') {
    throw new Error('Ingresa dos valores numéricos válidos.');
  }
  const first = Number(left);
  const second = Number(right);
  if (!Number.isFinite(first) || !Number.isFinite(second)) {
    throw new Error('Ingresa dos valores numéricos válidos.');
  }

  switch (operator) {
    case '+': return first + second;
    case '-': return first - second;
    case '*': return first * second;
    case '/':
      if (second === 0) throw new Error('No es posible dividir entre cero.');
      return first / second;
    default: throw new Error('Selecciona una operación válida.');
  }
}
