export function currentMonthRange(today = new Date()) {
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const lastDay = String(new Date(year, today.getMonth() + 1, 0).getDate()).padStart(2, '0');
  return { desde: `${year}-${month}-01`, hasta: `${year}-${month}-${lastDay}` };
}
