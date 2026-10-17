/**
 * Quantas células cada aba ocupa. Cada aba tem pelo menos `min` células; as abas se distribuem em linhas
 * parecidas e cada linha usa as `total` células inteiras (ex.: 7 abas em 20 células = 5+5+5+5 e 7+7+6).
 */
export const tabSpans = (count: number, total: number, min: number): number[] => {
  const perRow = Math.max(1, Math.floor(total / min));
  const rows = Math.ceil(count / perRow);
  const spans: number[] = [];
  for (let r = 0; r < rows; r++) {
    const inRow = Math.floor(count / rows) + (r < count % rows ? 1 : 0);
    for (let k = 0; k < inRow; k++) spans.push(Math.floor(total / inRow) + (k < total % inRow ? 1 : 0));
  }
  return spans;
};
