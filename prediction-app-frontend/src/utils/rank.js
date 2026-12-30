// Adds a `rank` to a list already sorted best-first. Players level on points
// share a rank, and the next player skips past them: 1, 2, 2, 4.
export function withRanks(list, pointsOf) {
  let rank = 0;
  return list.map((entry, i) => {
    if (i === 0 || pointsOf(entry) !== pointsOf(list[i - 1])) rank = i + 1;
    return { ...entry, rank };
  });
}
