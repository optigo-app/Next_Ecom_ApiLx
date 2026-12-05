const { test } = require("node:test");
const assert = require("node:assert/strict");

const loadGrouping = () => import("../app/(core)/utils/product/diamondPriceList.js");
const wildcard = {
  TypeId: -1, TypeName: "Any", ShapeId: 20, QualityId: 12, Quality: "VVS-VS", ColorId: 7, color: "EF",
  PointersFrom: 0, PointersTo: 0.003,
};
const natural = { TypeId: 66, TypeName: "Natural", QualityId: 15, Quality: "MIX", ColorId: 4, color: "BLK" };
const labgrown = { TypeId: 69, TypeName: "Labgrown-2", QualityId: 3, Quality: "VVS1", ColorId: 5, color: "RED" };
const labgrownOtherColor = { ...labgrown, ColorId: 7, color: "EF" };

test("only named origins make the origin selector visible", async () => {
  const { groupDiamondPriceList, resolveDiamondPriceSelection, getDiamondOriginPayload } = await loadGrouping();
  const any = resolveDiamondPriceSelection(groupDiamondPriceList([wildcard]));
  assert.equal(any.showOrigin, false);
  assert.equal(any.originLabel, "");
  assert.equal(any.origin.value, "-1");
  assert.equal(any.quality.value, "12,7");

  const mixed = resolveDiamondPriceSelection(groupDiamondPriceList([wildcard, natural]), { originId: "-1" });
  assert.equal(mixed.showOrigin, true);
  assert.equal(mixed.originLabel, "");
  assert.deepEqual(getDiamondOriginPayload(mixed.origin.value), { DiaTypeId: 0, MaterialTypeId: 0 });
  assert.equal(resolveDiamondPriceSelection(groupDiamondPriceList([natural, wildcard]), {
    originId: 0, originName: "Natural",
  }).origin.value, "-1");
  const named = resolveDiamondPriceSelection(groupDiamondPriceList([natural]));
  assert.equal(named.showOrigin, true);
  assert.equal(named.originLabel, "Natural");
});

test("article quality still resolves against the exact SQLite quality and color", async () => {
  const { selectCustomizationArticle } = await import("../app/(core)/utils/product/articleSelection.js");
  const articles = [
    { ArticleId: 1, Size: "7", MaterialTypeName: "Natural" },
    { ArticleId: 2, Size: "7", MaterialTypeName: "Natural" },
  ];
  const stones = [
    { ArticleId: 1, StoneTypeid: 1, Quality: "VVS", Color: "EF" },
    { ArticleId: 2, StoneTypeid: 1, Quality: "VVS-VS", Color: "EF" },
  ];
  assert.equal(selectCustomizationArticle({
    articles, stones, size: "7", origin: "Natural", diamondQuality: "VVS-VS-EF",
  })?.ArticleId, 2);
});

test("groups price rows by origin and deduplicates shape, size, and pointer rows by quality and color", async () => {
  const { groupDiamondPriceList, resolveDiamondPriceSelection } = await loadGrouping();
  const groups = groupDiamondPriceList([
    wildcard, { ...wildcard, PointersFrom: 0.0031, PointersTo: 0.004 },
    { ...wildcard, TypeId: 0, TypeName: " any ", ColorId: 5, Color: "RED", color: undefined },
    natural, labgrown, labgrownOtherColor, null,
  ]);
  assert.deepEqual(groups.map(({ value, label, qualities }) => [value, label, qualities.map((entry) => entry.value)]), [
    ["-1", "Any", ["12,7", "12,5"]],
    ["66", "Natural", ["15,4"]],
    ["69", "Labgrown-2", ["3,5", "3,7"]],
  ]);
  assert.equal(resolveDiamondPriceSelection(groups, { qualityValue: "3,7" }).origin.label, "Labgrown-2");
  assert.equal(resolveDiamondPriceSelection(groups, { originId: "69", qualityValue: "3,7" }).quality.label, "VVS1 · EF");
  assert.equal(resolveDiamondPriceSelection(groups, { originId: "66", qualityValue: "3,7" }).quality.value, "15,4");
  assert.equal(resolveDiamondPriceSelection([]), null);
});

test("solitaire keeps the flag and article context while using price-list origin and quality options", async () => {
  const { groupDiamondPriceList } = await loadGrouping();
  const { getSolitaireOptions, getSolitairePayload } = await import("../app/(core)/utils/product/solitaireCustomization.js");
  const props = {
    enabled: 1,
    articleId: 7,
    rd2: [{ ArticleId: 7, IsCenterStone: 1, MaterialTypeId: 66, MaterialTypeName: "Natural", Quality: "MIX", Color: "BLK", Weight: 0.5 }],
    master: [{ WT: 1 }],
    diamondPriceGroups: groupDiamondPriceList([wildcard, natural, labgrown, labgrownOtherColor]),
  };
  assert.equal(getSolitaireOptions({ ...props, enabled: 0 }), null);
  assert.equal(getSolitaireOptions({ ...props, articleId: 8 }), null);
  assert.equal(getSolitaireOptions({ ...props, diamondPriceGroups: [] }).selection.SolitaireQuality, "MIX");
  const any = getSolitaireOptions({ ...props, diamondPriceGroups: groupDiamondPriceList([wildcard]) });
  assert.deepEqual(any.originOptions, []);
  assert.equal(any.qualityOptions[0].value, "12,7");
  assert.equal(any.selection.SolitaireOrigin, "Any");
  const options = getSolitaireOptions({
    ...props,
    selection: { ArticleId: 7, originId: "69", qualityValue: "3,7" },
  });
  assert.deepEqual(options.originOptions.map((item) => item.label), ["Any", "Natural", "Labgrown-2"]);
  assert.deepEqual(options.weights, ["0.500", "1.000"]);
  assert.deepEqual(getSolitairePayload(options.selection, 7), {
    SolTypeId: 69, SolQCid: "3,7", SolWt: "0.500",
  });
  assert.deepEqual(getSolitairePayload(options.selection, 8), { SolTypeId: 0, SolQCid: 0, SolWt: 0 });
  assert.deepEqual(getSolitairePayload(getSolitaireOptions({ ...props, enabled: 0 })?.selection), {
    SolTypeId: 0, SolQCid: 0, SolWt: 0,
  });
});

test("cart article edits serialize diamond MaterialTypeId and the selected solitaire IDs", async () => {
  const { buildArticleCartSelection } = await import("../app/(core)/utils/product/articleCartSelection.js");
  const { getSavedSolitaireSelection, getSolitairePayload } = await import("../app/(core)/utils/product/solitaireCustomization.js");
  const saved = { SolTypeId: "69", SolQCid: "7,14", SolWt: 0.35 };
  const solitaire = getSavedSolitaireSelection(saved, 7);
  const result = buildArticleCartSelection({
    article: { ArticleId: 7, ArticleNo: "7-001" },
    diamond: { MaterialTypeId: 66, QualityId: 12, ColorId: 5 },
    solitaire,
  });
  assert.equal(result.diaQc, "12,5");
  const { DiaTypeId, MaterialTypeId, SolTypeId, SolQCid, SolWt } = result.articleSelection;
  assert.deepEqual({ DiaTypeId, MaterialTypeId, SolTypeId, SolQCid, SolWt }, {
    DiaTypeId: 66, MaterialTypeId: 66, SolTypeId: 69, SolQCid: "7,14", SolWt: "0.350",
  });
  assert.equal(result.articleSelection.SolitaireOrigin, undefined);
  assert.deepEqual(getSolitairePayload(solitaire, 8), { SolTypeId: 0, SolQCid: 0, SolWt: 0 });
  assert.equal(getSavedSolitaireSelection({ ...saved, isSolitairealterinweb: 0 }, 7), null);
  assert.equal(getSavedSolitaireSelection({ SolTypeId: 0, SolQCid: 0, SolWt: 0 }, 7), null);
});
