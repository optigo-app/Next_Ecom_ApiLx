import { sanitizeSqlIdentifier, PRICE_BREAKUP_COLUMNS } from "./dynamicDesigns.js";

/**
 * Standard prefixes for dynamic article and material detail tables:
 * - ArticleManagement_DesignInfo_Web_{Laboursetid}_{diamondpricelistname}_{colorstonepricelistname}_{SettingPriceUniqueNo}
 * - ArticleManagement_DesignMaterialDetail_Web_{Laboursetid}_{diamondpricelistname}_{colorstonepricelistname}_{SettingPriceUniqueNo}
 */
export const ARTICLE_INFO_PREFIX = "ArticleManagement_DesignInfo_Web_";
export const ARTICLE_MATERIAL_PREFIX = "ArticleManagement_DesignMaterialDetail_Web_";
export const ARTICLE_TABLE_PREFIX = ARTICLE_INFO_PREFIX;

/**
 * Generates standardized dynamic article table name from policy configuration parameters.
 * Example:
 * { Laboursetid: 1, diamondpricelistname: "DeePolicy", colorstonepricelistname: "ColorStonePrice", SettingPriceUniqueNo: 1 }
 * -> "ArticleManagement_DesignInfo_Web_1_DeePolicy_ColorStonePrice_1"
 * 
 * @param {object} [config={}]
 * @param {string} [prefix=ARTICLE_INFO_PREFIX]
 * @returns {string}
 */
export function getDynamicArticleTableName(config = {}, prefix = ARTICLE_INFO_PREFIX) {
  const labour = sanitizeSqlIdentifier(
    config.Laboursetid ?? config.laboursetid ?? config.pricemanagement_laboursetid ?? "0",
    "0"
  );
  const dia = sanitizeSqlIdentifier(
    config.diamondpricelistName ?? config.diamondpricelistname ?? config.Diamondpricelistname ?? "default",
    "default"
  );
  const cs = sanitizeSqlIdentifier(
    config.colorstonepricelistName ?? config.colorstonepricelistname ?? config.Colorstonepricelistname ?? "default",
    "default"
  );
  const setting = sanitizeSqlIdentifier(
    config.SettingPriceUniqueNo ?? config.settingpriceuniqueno ?? "0",
    "0"
  );

  return `${prefix}${labour}_${dia}_${cs}_${setting}`;
}

/**
 * Generates standardized dynamic article material detail table name from policy configuration parameters.
 * Example:
 * -> "ArticleManagement_DesignMaterialDetail_Web_1_DeePolicy_ColorStonePrice_1"
 * 
 * @param {object} [config={}]
 * @param {string} [prefix=ARTICLE_MATERIAL_PREFIX]
 * @returns {string}
 */
export function getDynamicArticleMaterialTableName(config = {}, prefix = ARTICLE_MATERIAL_PREFIX) {
  return getDynamicArticleTableName(config, prefix);
}

function ensureArticleIdColumn(db, tableName) {
  const cleanTable = sanitizeSqlIdentifier(tableName, "");
  if (!cleanTable) throw new Error("Invalid article table name");
  const columns = new Set(db.prepare(`PRAGMA table_info("${cleanTable}")`).all().map((column) => column.name.toLowerCase()));
  if (!columns.has("articleid")) {
    db.exec(`ALTER TABLE "${cleanTable}" ADD COLUMN ArticleId INTEGER`);
  }
  if (!columns.has("isdesignbaseweb")) {
    db.exec(`ALTER TABLE "${cleanTable}" ADD COLUMN IsDesignBaseWeb INTEGER DEFAULT 0`);
  }
}

function ensureArticlePriceColumns(db, tableName) {
  const cleanTable = sanitizeSqlIdentifier(tableName, "");
  if (!cleanTable) throw new Error("Invalid article table name");
  const columns = new Set(db.prepare(`PRAGMA table_info("${cleanTable}")`).all().map((column) => column.name.toLowerCase()));
  for (const column of PRICE_BREAKUP_COLUMNS) {
    if (!columns.has(column.name.toLowerCase())) {
      db.exec(`ALTER TABLE "${cleanTable}" ADD COLUMN "${column.name}" ${column.type}`);
    }
  }
}

const ARTICLE_MATERIAL_DETAIL_COLUMNS = [
  { name: "IsMrpBase", type: "INTEGER" },
  { name: "Metal_Type", type: "TEXT" },
  { name: "Org_metaltypename", type: "TEXT" },
  { name: "OrgWeight", type: "DECIMAL(18,3)" },
  { name: "MetalPriceRatio", type: "DECIMAL(18,3)" },
  { name: "MetalWastage", type: "DECIMAL(18,3)" },
  { name: "IsPrimaryMetal", type: "INTEGER" },
];

function ensureArticleMaterialDetailColumns(db, tableName) {
  const cleanTable = sanitizeSqlIdentifier(tableName, "");
  if (!cleanTable) throw new Error("Invalid article material table name");
  const columns = new Set(db.prepare(`PRAGMA table_info("${cleanTable}")`).all().map((column) => column.name.toLowerCase()));
  for (const column of ARTICLE_MATERIAL_DETAIL_COLUMNS) {
    if (!columns.has(column.name.toLowerCase())) {
      db.exec(`ALTER TABLE "${cleanTable}" ADD COLUMN "${column.name}" ${column.type}`);
    }
  }
}

/**
 * Ensures the dynamic article table and corresponding performance indexes exist in the tenant SQLite database.
 * 
 * @param {import('better-sqlite3').Database} db 
 * @param {string} tableName 
 */
export function ensureDynamicArticleTable(db, tableName) {
  const cleanTable = sanitizeSqlIdentifier(tableName, "articles");

  // 1. DDL for dynamic article table matching GETPRODUCTFULLARTICLE payload (rd)
  const createTableSql = `
    CREATE TABLE IF NOT EXISTS "${cleanTable}" (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      autocode TEXT,
      designno TEXT NOT NULL,
      ArticleId INTEGER,
      ArticleNo TEXT UNIQUE NOT NULL,
      MetalWeight DECIMAL(18,3),
      FindingWeight DECIMAL(18,3),
      NetWeight DECIMAL(18,3),
      TotalDiamondPcs INTEGER DEFAULT 0,
      ActualDiamondWeight DECIMAL(18,3) DEFAULT 0,
      DiamondWeightWithLoss DECIMAL(18,3) DEFAULT 0,
      TotalColorStonePcs INTEGER DEFAULT 0,
      ActualColorStoneWeight DECIMAL(18,3) DEFAULT 0,
      CsaddinnetWeight DECIMAL(18,3) DEFAULT 0,
      CsappliedWeight DECIMAL(18,3) DEFAULT 0,
      TotalMiscPcs INTEGER DEFAULT 0,
      TotalMiscWeight DECIMAL(18,3) DEFAULT 0,
      TotalMiscWeight_addingrossWeight DECIMAL(18,3) DEFAULT 0,
      MiscaddinnetWeight DECIMAL(18,3) DEFAULT 0,
      MiscappliedWeight DECIMAL(18,3) DEFAULT 0,
      ActualGrossWeight DECIMAL(18,3),
      GrossWeightWithLoss DECIMAL(18,3),
      IsMrpBase INTEGER DEFAULT 0,
      MetalRateOnId INTEGER DEFAULT 0,
      MakingChargeOnId INTEGER DEFAULT 0,
      Metalrate DECIMAL(18,2) DEFAULT 0,
      MakingCharge DECIMAL(18,2) DEFAULT 0,
      TotalMetalCost DECIMAL(18,2) DEFAULT 0,
      TotalDiamondCost DECIMAL(18,2) DEFAULT 0,
      TotalColorStoneCost DECIMAL(18,2) DEFAULT 0,
      TotalMiscCost DECIMAL(18,2) DEFAULT 0,
      TotalMakingCost DECIMAL(18,2) DEFAULT 0,
      TotalOtherCost DECIMAL(18,2) DEFAULT 0,
      TotalSettingCost DECIMAL(18,2) DEFAULT 0,
      TotalDiamondhandlingCost DECIMAL(18,2) DEFAULT 0,
      CurrencyRate DECIMAL(18,4),
      TotalUnitCost DECIMAL(18,2) DEFAULT 0,
      MarkUp DECIMAL(18,2),
      UnitCostWithmarkup DECIMAL(18,2) DEFAULT 0,
      Discount DECIMAL(18,2) DEFAULT 0,
      MRP DECIMAL(18,2) DEFAULT 0,
      ToolItemId INTEGER DEFAULT 0,
      TotalCSSettingCost DECIMAL(18,2) DEFAULT 0,
      TotalDiaSettingCost DECIMAL(18,2) DEFAULT 0,
      MetalTypeId INTEGER,
      MetalType TEXT,
      MetalColorId INTEGER,
      MetalColor TEXT,
      Size TEXT,
      CartId INTEGER DEFAULT 0,
      IsInWish INTEGER DEFAULT 0,
      IsInCart INTEGER DEFAULT 0,
      CartQuantity INTEGER DEFAULT 0,
      Remarks TEXT,
      InStock INTEGER DEFAULT 0,
      StockBarcode TEXT,
      IsDesignBaseWeb INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT uq_${cleanTable}_article UNIQUE (ArticleNo)
    );
  `;

  // 2. High-performance composite indexes for instant PDP variant matching and lookups
  const indexSql = `
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_designno ON "${cleanTable}"(designno);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_autocode ON "${cleanTable}"(autocode);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_article_no ON "${cleanTable}"(ArticleNo);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_article_id ON "${cleanTable}"(ArticleId);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_combo ON "${cleanTable}"(designno, MetalTypeId, MetalColorId);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_size ON "${cleanTable}"(designno, Size);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_cost ON "${cleanTable}"(UnitCostWithmarkup ASC);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_designno_nc ON "${cleanTable}"(designno COLLATE NOCASE, ArticleId ASC);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_autocode_art ON "${cleanTable}"(autocode, ArticleId ASC);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_articleno_nc ON "${cleanTable}"(ArticleNo COLLATE NOCASE, ArticleId ASC);
  `;

  db.exec(createTableSql);
  // Older tenant databases may have article tables created before ArticleId
  // was part of the schema. Add it before creating indexes that use it.
  ensureArticleIdColumn(db, cleanTable);
  ensureArticlePriceColumns(db, cleanTable);
  db.exec(indexSql);
}

/**
 * Ensures the dynamic article material detail table and corresponding indexes exist in SQLite.
 * Matches GETPRODUCTFULLARTICLE payload (rd1).
 * 
 * @param {import('better-sqlite3').Database} db 
 * @param {string} tableName 
 */
export function ensureDynamicArticleMaterialTable(db, tableName) {
  const cleanTable = sanitizeSqlIdentifier(tableName, "article_materials");

  const createTableSql = `
    CREATE TABLE IF NOT EXISTS "${cleanTable}" (
      row_id INTEGER PRIMARY KEY AUTOINCREMENT,
      id INTEGER UNIQUE,
      DesignId INTEGER,
      autocode TEXT,
      designno TEXT NOT NULL,
      ArticleId INTEGER,
      ArticleNo TEXT NOT NULL,
      MaterialTypeId INTEGER,
      MaterialTypeName TEXT,
      StoneTypeid INTEGER,
      StoneTypeName TEXT,
      Shapeid INTEGER,
      Shape TEXT,
      QualityId INTEGER,
      Quality TEXT,
      ColorId INTEGER,
      Color TEXT,
      SizeId INTEGER,
      MMsize TEXT,
      Supplier TEXT,
      IsCenterStone INTEGER DEFAULT 0,
      Pointer DECIMAL(18,3) DEFAULT 0,
      Pieces INTEGER DEFAULT 0,
      Weight DECIMAL(18,3) DEFAULT 0,
      GrossDiamondWeight DECIMAL(18,3) DEFAULT 0,
      Settingid INTEGER DEFAULT 0,
      IsMiscwtAddinGrossWeight INTEGER DEFAULT 0,
      MiscCeilling_IsPercentage DECIMAL(18,2),
      MiscAppliedPercentage DECIMAL(18,2),
      MiscAppliedWeight DECIMAL(18,3),
      MiscaddinnetWeight DECIMAL(18,3),
      isRateOnPcs INTEGER,
      Rate DECIMAL(18,2),
      TotalAmount DECIMAL(18,2) DEFAULT 0,
      IsSettingFix INTEGER,
      SettingRate DECIMAL(18,2),
      TotalSetting DECIMAL(18,2) DEFAULT 0,
      FinalAmount DECIMAL(18,2) DEFAULT 0,
      findingtypeid INTEGER DEFAULT 0,
      findingAccessoriesId INTEGER DEFAULT 0,
      findingtypename TEXT,
      findingAccessories TEXT,
      IsMrpBase INTEGER,
      Metal_Type TEXT,
      Org_metaltypename TEXT,
      OrgWeight DECIMAL(18,3),
      MetalPriceRatio DECIMAL(18,3),
      MetalWastage DECIMAL(18,3),
      IsPrimaryMetal INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `;

  const indexSql = `
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_article_no ON "${cleanTable}"(ArticleNo);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_designno ON "${cleanTable}"(designno);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_article_id ON "${cleanTable}"(ArticleId);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_design_id ON "${cleanTable}"(DesignId);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_autocode ON "${cleanTable}"(autocode);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_stone_type ON "${cleanTable}"(StoneTypeid);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_combo ON "${cleanTable}"(designno, StoneTypeid, Shapeid);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_des_stone_nc ON "${cleanTable}"(designno COLLATE NOCASE, StoneTypeid, ArticleId);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_auto_stone ON "${cleanTable}"(autocode, StoneTypeid, ArticleId);
    CREATE INDEX IF NOT EXISTS idx_${cleanTable}_artno_nc ON "${cleanTable}"(ArticleNo COLLATE NOCASE, ArticleId);
  `;

  db.exec(createTableSql);
  // Keep legacy material tables compatible with ArticleId-based joins and indexes.
  ensureArticleIdColumn(db, cleanTable);
  ensureArticleMaterialDetailColumns(db, cleanTable);
  db.exec(indexSql);
}

/**
 * Intelligently resolves the dynamic article info table name for a tenant database.
 * Supports both new ArticleManagement_DesignInfo_Web_ and legacy article_DesignInfo_Web_ tables.
 * 
 * @param {import('better-sqlite3').Database} db
 * @param {object} [options={}]
 * @returns {string}
 */
export function resolveArticleTableName(db, options = {}, { forWrite = false } = {}) {
  if (!db) return null;
  const existingTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ? COLLATE NOCASE");
  // 1. Explicit table name provided
  const rawSpecified = options.tableName || options.table;
  if (rawSpecified) {
    const specified = sanitizeSqlIdentifier(rawSpecified, "");
    return forWrite ? (specified || null) : (existingTable.get(specified)?.name ?? null);
  }

  // 2. Policy configuration explicitly passed in options
  const hasLabour =
    (options.Laboursetid != null && String(options.Laboursetid).trim() !== "") ||
    (options.laboursetid != null && String(options.laboursetid).trim() !== "") ||
    (options.pricemanagement_laboursetid != null && String(options.pricemanagement_laboursetid).trim() !== "");
  const hasDia =
    (options.diamondpricelistName != null && String(options.diamondpricelistName).trim() !== "") ||
    (options.diamondpricelistname != null && String(options.diamondpricelistname).trim() !== "") ||
    (options.Diamondpricelistname != null && String(options.Diamondpricelistname).trim() !== "");

  if (hasLabour && hasDia) {
    const candidateNew = getDynamicArticleTableName(options, ARTICLE_INFO_PREFIX);
    const existingNew = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ? COLLATE NOCASE").get(candidateNew);
    if (existingNew) {
      ensureArticleIdColumn(db, existingNew.name);
      return candidateNew;
    }
    const candidateOld = getDynamicArticleTableName(options, "article_DesignInfo_Web_");
    const existingOld = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ? COLLATE NOCASE").get(candidateOld);
    if (existingOld) {
      ensureArticleIdColumn(db, existingOld.name);
      return candidateOld;
    }
    return forWrite ? candidateNew : null;
  }

  // 3. Check storeinit in DB for default policy table
  let storeInitCandidate = null;
  try {
    const sInit = db.prepare("SELECT * FROM storeinit LIMIT 1").get();
    if (String(sInit?.pricemanagement_laboursetid ?? "").trim() && String(sInit?.diamondpricelistname ?? "").trim()) {
      storeInitCandidate = getDynamicArticleTableName(sInit, ARTICLE_INFO_PREFIX);
      const exists = db
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ? COLLATE NOCASE")
        .get(storeInitCandidate);
      if (exists) {
        ensureArticleIdColumn(db, exists.name);
        return exists.name;
      }
    }
  } catch (_) {}

  if (forWrite) return storeInitCandidate;

  // 4. Check for any existing modern dynamic article table in sqlite_master
  try {
    const modernCandidate = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'ArticleManagement_DesignInfo_Web_%' ORDER BY name DESC LIMIT 1")
      .get();
    if (modernCandidate?.name) {
      ensureArticleIdColumn(db, modernCandidate.name);
      return modernCandidate.name;
    }
  } catch (_) {}

  // 5. Fallback to legacy article_DesignInfo_Web_ tables if present
  try {
    const legacyCandidate = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'article_DesignInfo_Web_%' ORDER BY name DESC LIMIT 1")
      .get();
    if (legacyCandidate?.name) {
      ensureArticleIdColumn(db, legacyCandidate.name);
      return legacyCandidate.name;
    }
  } catch (_) {}

  return null;
}

/**
 * Intelligently resolves the dynamic material detail table name for a tenant database.
 * 
 * @param {import('better-sqlite3').Database} db
 * @param {object} [options={}]
 * @param {string} [infoTableName]
 * @returns {string}
 */
export function resolveArticleMaterialTableName(db, options = {}, infoTableName = "", { forWrite = false } = {}) {
  if (!db) return null;
  const resolve = (name) => forWrite ? name : db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ? COLLATE NOCASE").get(name)?.name ?? null;
  // If explicitly provided
  if (options.materialTableName || options.matTable) {
    const specified = sanitizeSqlIdentifier(options.materialTableName || options.matTable, "");
    if (specified) {
      return resolve(specified);
    }
  }

  // If infoTableName was provided, map it directly
  if (infoTableName) {
    if (infoTableName.startsWith(ARTICLE_INFO_PREFIX)) {
      const matName = infoTableName.replace(ARTICLE_INFO_PREFIX, ARTICLE_MATERIAL_PREFIX);
      return resolve(matName);
    }
    if (infoTableName.startsWith("article_DesignInfo_Web_")) {
      const matName = infoTableName.replace("article_DesignInfo_Web_", ARTICLE_MATERIAL_PREFIX);
      return resolve(matName);
    }
  }

  return null;
}

export default {
  ARTICLE_INFO_PREFIX,
  ARTICLE_MATERIAL_PREFIX,
  ARTICLE_TABLE_PREFIX,
  getDynamicArticleTableName,
  getDynamicArticleMaterialTableName,
  ensureDynamicArticleTable,
  ensureDynamicArticleMaterialTable,
  resolveArticleTableName,
  resolveArticleMaterialTableName,
};
