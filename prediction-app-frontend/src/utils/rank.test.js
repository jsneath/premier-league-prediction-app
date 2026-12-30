import { withRanks } from "./rank";

const ranks = (points) => withRanks(points.map((p) => ({ p })), (e) => e.p).map((e) => e.rank);

test("players level on points share a rank", () => {
  expect(ranks([30, 25, 25, 10])).toEqual([1, 2, 2, 4]);
  expect(ranks([0, 0, 0])).toEqual([1, 1, 1]);
  expect(ranks([])).toEqual([]);
});
