import { laterHeaven } from "./cosmology.js";

// Keep this illustration independent of the full calendar and chart engine.
// A render test checks its positions against the production Qimen grid.
export const digits = "〇一二三四五六七八九";
export const directions = [
  "南",
  "西南",
  "西",
  "西北",
  "北",
  "东北",
  "东",
  "东南",
];
export const palaces = [4, 9, 2, 3, 5, 7, 8, 1, 6].map((n, index) => {
  const name = "〇坎坤震巽中乾兑艮离"[n];
  const gua = laterHeaven.find((g) => g.name === name);
  const direction = gua?.direction ?? "中央";
  return {
    n,
    name: name + digits[n],
    direction,
    element: gua?.element ?? "土",
    image: gua?.image,
    bits: gua?.bits,
    angle: directions.indexOf(direction) * 45,
    index,
  };
});
