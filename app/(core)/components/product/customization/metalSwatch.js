const metalSwatches = [
  [/\brose\b|\bpink\b|^rg$/, "linear-gradient(165deg, #fff0e9, #e4a994 56%, #db9a82)"],
  [/\bwhite\b|\bsilver\b|\bplatinum\b|^w$/, "linear-gradient(165deg, #fafbfc, #d8dde3 54%, #bdc6d0)"],
  [/\bgreen\b/, "linear-gradient(165deg, #f0f1d6, #b9c299 58%, #a3af83)"],
  [/\bblack\b|\bgunmetal\b/, "linear-gradient(165deg, #787d85, #49505b 58%, #363c45)"],
  [/\byellow\b|\bgold\b|^y$/, "linear-gradient(165deg, #fff3d3, #ebcc87 56%, #d9b76b)"],
];
const neutralSwatch = "linear-gradient(165deg, #f7f5f1, #dbd8d2 55%, #c6c1ba)";

export function getMetalSwatch(label) {
  const color = label.trim().toLowerCase();
  return metalSwatches.find(([match]) => match.test(color))?.[1] ?? neutralSwatch;
}
