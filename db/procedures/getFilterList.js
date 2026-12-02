import { isPackageFilterDisabled } from "../packageScope.js";
import { getDynamicDesignTableName, sanitizeSqlIdentifier } from "../schema/dynamicDesigns.js";
import { resolveArticleTableName } from "../schema/dynamicArticles.js";
import { buildAlbumCondition } from "./albumScope.js";

/**
 * Clean & Ultra-Fast SQLite Query Procedure for Dynamic Filter Lists (GETFILTERLIST)
 * Generates facet options and ranges directly from matching products in SQLite.
 * Matches exact SQL Server GETFILTERLIST structure and response schema.
 *
 * @param {import('better-sqlite3').Database} db
 * @param {object|string} [filtersOrMenu={}]
 * @param {object} [extraFilters={}]
 * @returns {Array<object>} - Array matching the GETFILTERLIST 'rd' response structure
 */
export function getFilterList(db, filtersOrMenu = {}, extraFilters = {}) {
  if (!db) {
    return [];
  }
  let filters = {};

  if (Array.isArray(filtersOrMenu) && filtersOrMenu.length >= 2) {
    const keys = Array.isArray(filtersOrMenu[0]) ? filtersOrMenu[0] : [];
    const vals = Array.isArray(filtersOrMenu[1]) ? filtersOrMenu[1] : [];
    keys.forEach((k, idx) => {
      if (k && String(k).toLowerCase() !== "auto") {
        const v = vals[idx];
        if (v) filters[k] = v;
      }
    });
    filters = { ...filters, ...extraFilters };
  } else if (typeof filtersOrMenu === "string") {
    let str = filtersOrMenu;
    if (str.startsWith("M=")) str = str.slice(2);
    try {
      if (!str.includes("/") && /^[A-Za-z0-9+/=]+$/.test(str)) {
        str = Buffer.from(str, "base64").toString("utf-8");
      }
    } catch (_) {}
    if (str.includes("/")) {
      const [valPart, keyPart] = str.split("/");
      const keys = keyPart
        .split(",")
        .map((s) => s.trim().replace(/[^a-zA-Z0-9_]/g, ""));
      const vals = valPart.split(",").map((s) => s.trim().replace(/%20/g, " "));
      keys.forEach((k, idx) => {
        const v = vals[idx] ? vals[idx].trim() : "";
        if (k && k.toLowerCase() !== "auto" && v) {
          filters[k] = v;
        }
      });
    }
    filters = { ...filters, ...extraFilters };
  } else if (typeof filtersOrMenu === "object" && filtersOrMenu !== null) {
    filters = { ...filtersOrMenu, ...extraFilters };
    if (filters.M && typeof filters.M === "string") {
      try {
        let rawB64 = filters.M.startsWith("M=")
          ? filters.M.slice(2)
          : filters.M;
        let decoded = Buffer.from(rawB64, "base64").toString("utf-8");
        if (decoded.includes("/")) {
          const [valPart, keyPart] = decoded.split("/");
          const keys = keyPart
            .split(",")
            .map((s) => s.trim().replace(/[^a-zA-Z0-9_]/g, ""));
          const vals = valPart
            .split(",")
            .map((s) => s.trim().replace(/%20/g, " "));
          keys.forEach((k, idx) => {
            const v = vals[idx] ? vals[idx].trim() : "";
            if (k && k.toLowerCase() !== "auto" && v) {
              filters[k] = v;
            }
          });
        }
      } catch (_) {}
    }
  }

  // Column mapping for exact match
  const COLUMN_MAP = {
    collection: { nameCol: "collection", idCol: "collectionid" },
    collectionid: { nameCol: "collection", idCol: "collectionid" },
    sub_category: { nameCol: "sub_category", idCol: "sub_categoryid" },
    subcategory: { nameCol: "sub_category", idCol: "sub_categoryid" },
    subcategoryid: { nameCol: "sub_category", idCol: "sub_categoryid" },
    brand: { nameCol: "brand", idCol: "brandid" },
    brandid: { nameCol: "brand", idCol: "brandid" },
    style: { nameCol: "style", idCol: "Styleid" },
    styleid: { nameCol: "style", idCol: "Styleid" },
    product_type: { nameCol: "product_type", idCol: "product_typeid" },
    producttype: { nameCol: "product_type", idCol: "product_typeid" },
    producttypeid: { nameCol: "product_type", idCol: "product_typeid" },
    occasion: { nameCol: "occasion", idCol: "occasionid" },
    ocassion: { nameCol: "occasion", idCol: "occasionid" },
    occasionid: { nameCol: "occasion", idCol: "occasionid" },
    ocassionid: { nameCol: "occasion", idCol: "occasionid" },
    make_type: { nameCol: "make_type", idCol: "make_typeid" },
    maketype: { nameCol: "make_type", idCol: "make_typeid" },
    maketypeid: { nameCol: "make_type", idCol: "make_typeid" },
    category: { nameCol: "category", idCol: "categoryid" },
    categoryid: { nameCol: "category", idCol: "categoryid" },
    gender: { nameCol: "gender", idCol: "genderid" },
    genderid: { nameCol: "gender", idCol: "genderid" },
  };

  const normalizeKey = (key) => {
    if (!key || typeof key !== "string") return null;
    const clean = key
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "");
    return COLUMN_MAP[clean] || null;
  };

  const extractValues = (val) => {
    if (val == null || val === "") return [];
    if (Array.isArray(val)) {
      return val.map((v) => String(v).trim()).filter(Boolean);
    }
    if (typeof val === "string") {
      return val
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
    }
    return [String(val).trim()];
  };

  const collectedAttributes = {};

  // 1. Process FilterKey / FilterVal pairs (e.g. from Menu)
  for (let i = 0; i <= 10; i++) {
    const kName = i === 0 ? "FilterKey" : `FilterKey${i}`;
    const vName = i === 0 ? "FilterVal" : `FilterVal${i}`;

    const rawKey = filters[kName];
    const rawVal = filters[vName];

    if (rawKey && rawVal && String(rawKey).toLowerCase() !== "auto") {
      const colCfg = normalizeKey(rawKey);
      if (colCfg) {
        const keyId = colCfg.nameCol;
        if (!collectedAttributes[keyId]) collectedAttributes[keyId] = { config: colCfg, values: [] };
        collectedAttributes[keyId].values.push(...extractValues(rawVal));
      }
    }
  }

  // 2. Direct attribute keys
  const directKeys = [
    "collection",
    "Collection",
    "Collectionid",
    "sub_category",
    "SubCategory",
    "SubCategoryid",
    "subcategory",
    "brand",
    "Brand",
    "Brandid",
    "style",
    "Style",
    "Styleid",
    "product_type",
    "ProductType",
    "Producttypeid",
    "producttype",
    "occasion",
    "Occasion",
    "Ocassionid",
    "occasionid",
    "ocassionid",
    "make_type",
    "MakeType",
    "Maketypeid",
    "maketype",
    "category",
    "Category",
    "Categoryid",
    "gender",
    "Gender",
    "Genderid",
  ];

  for (const dKey of directKeys) {
    if (filters[dKey] != null && filters[dKey] !== "") {
      const colCfg = normalizeKey(dKey);
      if (colCfg) {
        const keyId = colCfg.nameCol;
        if (!collectedAttributes[keyId]) collectedAttributes[keyId] = { config: colCfg, values: [] };
        collectedAttributes[keyId].values.push(...extractValues(filters[dKey]));
      }
    }
  }

  // 2b. Top-level Menu Slug Mapping (e.g. /p/New Collection)
  const menuCandidate = filters.menuSlug || filters.menuname || filters.menuName;
  if (menuCandidate && Object.keys(collectedAttributes).length === 0) {
    try {
      const menuRows = db.prepare("SELECT DISTINCT param1name, param1dataname, param2name, param2dataname FROM menus WHERE menuname = ? COLLATE NOCASE").all(menuCandidate);
      if (menuRows && menuRows.length > 0) {
        for (const r of menuRows) {
          if (r.param1name && r.param1dataname && r.param1name.toLowerCase() !== "auto") {
            const c1 = normalizeKey(r.param1name);
            if (c1) {
              if (!collectedAttributes[c1.nameCol]) collectedAttributes[c1.nameCol] = { config: c1, values: [] };
              collectedAttributes[c1.nameCol].values.push(r.param1dataname);
            }
          }
          if (r.param2name && r.param2dataname && r.param2name.toLowerCase() !== "auto") {
            const c2 = normalizeKey(r.param2name);
            if (c2) {
              if (!collectedAttributes[c2.nameCol]) collectedAttributes[c2.nameCol] = { config: c2, values: [] };
              collectedAttributes[c2.nameCol].values.push(r.param2dataname);
            }
          }
        }
      } else {
        const catCfg = normalizeKey("category");
        collectedAttributes[catCfg.nameCol] = { config: catCfg, values: [menuCandidate] };
      }
    } catch (_) {
      const catCfg = normalizeKey("category");
      collectedAttributes[catCfg.nameCol] = { config: catCfg, values: [menuCandidate] };
    }
  }

  const conditions = [];
  const params = [];

  // 3. Package Filtering Support
  const rawPkgId =
    filters.PackageId ??
    filters.packageId ??
    filters.PackageID ??
    filters.packageid ??
    null;
  const rawPkgName = filters.PackageName ?? filters.packageName ?? null;
  const pkgIdParam =
    rawPkgId != null && rawPkgId !== "" ? Number(rawPkgId) : null;
  const pkgNameParam =
    rawPkgName != null && rawPkgName !== "" ? String(rawPkgName).trim() : null;

  const ctePrefix = `
WITH RECURSIVE
TargetPackage AS (
    SELECT CAST(COALESCE(
        ?,
        (SELECT id FROM packagemaster WHERE LOWER(asPackageName) = LOWER(?) LIMIT 1),
        (SELECT PackageId FROM storeinit LIMIT 1)
    ) AS INTEGER) AS base_id
),
ResolvedPackages(package_id) AS (
    SELECT base_id
    FROM TargetPackage
    WHERE base_id IS NOT NULL AND base_id > 0
    
    UNION
    
    SELECT CAST(TRIM(item.value) AS INTEGER)
    FROM packagemaster p
    JOIN ResolvedPackages rp ON (p.id = rp.package_id)
    JOIN json_each(
        CASE 
            WHEN p.IncludePackageid IS NOT NULL AND TRIM(p.IncludePackageid) != ''
            THEN '["' || REPLACE(TRIM(p.IncludePackageid), ',', '","') || '"]'
            ELSE '[]'
        END
    ) item
    WHERE TRIM(item.value) != '' AND CAST(TRIM(item.value) AS INTEGER) > 0
)
`;

  // Package condition (skipped for procatalog page tenants)
  if (!isPackageFilterDisabled(db)) conditions.push(`(
        NOT EXISTS (SELECT 1 FROM ResolvedPackages)
        OR PackageIdList IS NULL 
        OR TRIM(PackageIdList) = ''
        OR EXISTS (
            SELECT 1 FROM ResolvedPackages rp
            WHERE (',' || REPLACE(COALESCE(PackageIdList, ''), ' ', '') || ',') 
                  LIKE ('%,' || rp.package_id || ',%')
        )
    )`);

  // 3b. Product Status Flags
  if (
    filters.isNewArrival ||
    filters.IsNewArrival === 1 ||
    filters.IsNewArrival === "1" ||
    filters.N === 1 ||
    filters.N === "1" ||
    filters.newArrival ||
    filters.newarrival
  ) {
    conditions.push(
      `IsNewArrival = 1 AND (FrontEnd1_newArrivalsto IS NULL OR TRIM(FrontEnd1_newArrivalsto) = '' OR DATE(FrontEnd1_newArrivalsto) >= DATE('now', 'localtime'))`
    );
  }
  if (filters.isTrending || filters.IsTrending === 1 || filters.IsTrending === "1") {
    conditions.push(`IsTrending = 1`);
  }
  if (filters.isBestSeller || filters.IsBestSeller === 1 || filters.IsBestSeller === "1") {
    conditions.push(`IsBestSeller = 1`);
  }
  if (filters.isInReadyStock || filters.IsInReadyStock === 1 || filters.IsInReadyStock === "1") {
    conditions.push(`IsInReadyStock = 1`);
  }

  // 4. Strict exact matching for attributes
  for (const { config, values } of Object.values(collectedAttributes)) {
    const uniqueValues = Array.from(new Set(values.filter(Boolean)));
    if (uniqueValues.length === 0) continue;

    const orClauses = [];
    for (const v of uniqueValues) {
      const cleanVal = String(v).trim();
      if (!cleanVal) continue;

      if (/^\d+$/.test(cleanVal)) {
        orClauses.push(`("${config.idCol}" = ? OR "${config.nameCol}" = ? COLLATE NOCASE)`);
        params.push(Number(cleanVal), cleanVal);
      } else {
        orClauses.push(`"${config.nameCol}" = ? COLLATE NOCASE`);
        params.push(cleanVal);
      }
    }

    if (orClauses.length === 1) {
      conditions.push(orClauses[0]);
    } else if (orClauses.length > 1) {
      conditions.push(`(${orClauses.join(" OR ")})`);
    }
  }

  // 5. SearchKey / designno / autocode / ArticleNo
  const searchKey = filters.SearchKey ?? filters.searchKey ?? filters.Search ?? filters.search ?? null;
  const directArticleNo = filters.ArticleNo ?? filters.articleno ?? filters.article_no ?? filters.Article ?? filters.article ?? null;
  const directDesignNo = filters.designno ?? filters.DesignNo ?? filters.dno ?? null;
  const directAutoCode = filters.autocode ?? filters.AutoCode ?? null;

  let articleTable = null;
  try {
    const candidateArt = resolveArticleTableName(db, { ...filters, tableName: filters.articleTableName, table: undefined });
    if (candidateArt && db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name = ? COLLATE NOCASE").get(candidateArt)) {
      articleTable = candidateArt;
    }
  } catch (_) {}
  if (!articleTable) {
    try {
      const fallbackArt = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND (name LIKE 'ArticleManagement_DesignInfo_Web_%' OR name LIKE 'article_DesignInfo_Web_%') ORDER BY name DESC LIMIT 1").get();
      if (fallbackArt?.name) {
        articleTable = fallbackArt.name;
      }
    } catch (_) {}
  }

  if (searchKey && typeof searchKey === "string" && searchKey.trim() !== "") {
    const cleanSearch = searchKey.trim();
    const sParam = `%${cleanSearch}%`;
    const normalized = cleanSearch.replace(/[-\s_]/g, "");
    const nParam = `%${normalized}%`;

    const searchClauses = [
      `ArticleNo LIKE ?`,
      `designno LIKE ?`,
      `autocode LIKE ?`,
      `TitleLine LIKE ?`,
      `description LIKE ?`,
      `category LIKE ?`,
      `collection LIKE ?`,
      `brand LIKE ?`,
    ];
    
    params.push(sParam, sParam, sParam, sParam, sParam, sParam, sParam, sParam);

    if (normalized && normalized !== cleanSearch) {
      searchClauses.push(`REPLACE(REPLACE(COALESCE(ArticleNo, ''), '-', ''), ' ', '') LIKE ?`);
      searchClauses.push(`REPLACE(REPLACE(COALESCE(designno, ''), '-', ''), ' ', '') LIKE ?`);
      params.push(nParam, nParam);
    }

    if (articleTable) {
      searchClauses.push(`autocode IN (SELECT autocode FROM "${articleTable}" WHERE ArticleNo LIKE ? OR designno LIKE ?)`);
      searchClauses.push(`designno IN (SELECT designno FROM "${articleTable}" WHERE ArticleNo LIKE ? OR designno LIKE ?)`);
      params.push(sParam, sParam, sParam, sParam);

      if (normalized && normalized !== cleanSearch) {
        searchClauses.push(`autocode IN (SELECT autocode FROM "${articleTable}" WHERE REPLACE(REPLACE(COALESCE(ArticleNo, ''), '-', ''), ' ', '') LIKE ?)`);
        searchClauses.push(`designno IN (SELECT designno FROM "${articleTable}" WHERE REPLACE(REPLACE(COALESCE(ArticleNo, ''), '-', ''), ' ', '') LIKE ?)`);
        params.push(nParam, nParam);
      }
    }

    conditions.push(`(${searchClauses.join(" OR ")})`);
  }

  if (directArticleNo && typeof directArticleNo === "string" && directArticleNo.trim() !== "") {
    const cleanArt = directArticleNo.trim();
    if (articleTable) {
      conditions.push(`(ArticleNo = ? COLLATE NOCASE OR autocode IN (SELECT autocode FROM "${articleTable}" WHERE ArticleNo = ? COLLATE NOCASE) OR designno IN (SELECT designno FROM "${articleTable}" WHERE ArticleNo = ? COLLATE NOCASE))`);
      params.push(cleanArt, cleanArt, cleanArt);
    } else {
      conditions.push(`ArticleNo = ? COLLATE NOCASE`);
      params.push(cleanArt);
    }
  }

  if (directDesignNo && typeof directDesignNo === "string" && directDesignNo.trim() !== "") {
    conditions.push(`(designno = ? OR autocode = ?)`);
    params.push(directDesignNo.trim(), directDesignNo.trim());
  }

  if (directAutoCode && typeof directAutoCode === "string" && directAutoCode.trim() !== "") {
    conditions.push(`autocode = ?`);
    params.push(directAutoCode.trim());
  }

  const albumCondition = buildAlbumCondition(filters);
  if (albumCondition) conditions.push(albumCondition);

  const whereClause = conditions.length > 0 ? conditions.join(" AND ") : "1=1";
  const queryParams = [pkgIdParam, pkgNameParam, ...params];

  // Dynamic Table Routing based on Policy or explicit parameter
  const rawTableName =
    filters.tableName ||
    filters.targetTable ||
    filters.TableName ||
    filters.TargetTable;
  let candidateTable = "";

  if (rawTableName) {
    candidateTable = sanitizeSqlIdentifier(rawTableName);
  } else {
    const hasPolicy =
      filters.Laboursetid != null ||
      filters.laboursetid != null ||
      filters.pricemanagement_laboursetid != null ||
      filters.diamondpricelistname != null ||
      filters.diamondpricelistName != null ||
      filters.colorstonepricelistname != null ||
      filters.colorstonepricelistName != null ||
      filters.SettingPriceUniqueNo != null ||
      filters.settingpriceuniqueno != null;

    if (hasPolicy) {
      candidateTable = getDynamicDesignTableName(filters);
    }
  }

  let targetTable = null;
  if (candidateTable) {
    try {
      const match = db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name = ? COLLATE NOCASE"
        )
        .get(candidateTable);
      if (match && match.name) {
        targetTable = match.name;
      }
    } catch (_) {}
  }

  if (!targetTable) return [];

  // Common CTE table alias
  const fromClause = `${ctePrefix} SELECT * FROM "${targetTable}" WHERE ${whereClause}`;

  // Helper to query distinct attribute options
  const fetchAttributeOptions = (idCol, nameCol) => {
    try {
      const sql = `
        WITH FilteredDesigns AS (${fromClause})
        SELECT 
          COALESCE(CAST("${idCol}" AS INTEGER), 0) AS id,
          TRIM("${nameCol}") AS Name
        FROM FilteredDesigns
        WHERE "${nameCol}" IS NOT NULL AND TRIM("${nameCol}") != ''
        GROUP BY TRIM("${nameCol}")
        ORDER BY TRIM("${nameCol}") ASC
      `;
      const rows = db.prepare(sql).all(...queryParams);
      return rows;
    } catch (_) {
      return [];
    }
  };

  // Helper to query min/max ranges
  const fetchRange = (column) => {
    try {
      const sql = `
        WITH FilteredDesigns AS (${fromClause})
        SELECT 
          COALESCE(MIN("${column}"), 0) AS Min,
          COALESCE(MAX("${column}"), 0) AS Max
        FROM FilteredDesigns
        WHERE "${column}" IS NOT NULL AND "${column}" > 0
      `;
      const row = db.prepare(sql).get(...queryParams);
      return row ? [{ Min: row.Min || 0, Max: row.Max || 0 }] : [{ Min: 0, Max: 0 }];
    } catch (_) {
      return [{ Min: 0, Max: 0 }];
    }
  };

  // Standard Price brackets
  const rawPriceBrackets = [
    { Minval: 0, Maxval: 5000 },
    { Minval: 5001, Maxval: 10000 },
    { Minval: 10001, Maxval: 15000 },
    { Minval: 15001, Maxval: 20000 },
    { Minval: 20001, Maxval: 30000 },
    { Minval: 30001, Maxval: 40000 },
    { Minval: 40001, Maxval: 50000 },
    { Minval: 50001, Maxval: 75000 },
    { Minval: 75001, Maxval: 100000 },
    { Minval: 100001, Maxval: 150000 },
    { Minval: 150001, Maxval: 200000 },
    { Minval: 200001, Maxval: 250000 },
    { Minval: 250001, Maxval: 0 },
  ];

  const METAL_COLOR_NAMES = {
    1: "Yellow Gold",
    2: "Yellow",
    7: "P-W",
    8: "RG",
    13: "P",
    14: "White Gold",
    15: "Yellow Gold",
    17: "White G",
    19: "Yellow Gold",
    23: "Rose Gold",
    24: "White Gold",
    26: "FYellow1",
    33: "YELLOW-PH",
    35: "silver",
    36: "Green Gold",
  };

  // Helper to query distinct metal colors
  const fetchMetalColors = () => {
    try {
      const sql = `
        WITH FilteredDesigns AS (${fromClause})
        SELECT DISTINCT CAST(MetalColorid AS INTEGER) AS id
        FROM FilteredDesigns
        WHERE MetalColorid IS NOT NULL AND MetalColorid > 0
        ORDER BY MetalColorid ASC
      `;
      const rows = db.prepare(sql).all(...queryParams);
      if (rows.length === 0) {
        return [];
      }
      return rows.map((r) => ({
        id: r.id,
        Name: METAL_COLOR_NAMES[r.id] || `Color ${r.id}`,
      }));
    } catch (_) {
      return [];
    }
  };

  // Build filter list definitions matching exact GETFILTERLIST and nxtjulian
  const filterDefinitions = [
    {
      id: "collection",
      Name: "Collection",
      Fil_DisName: "Collection",
      Fil_No: 15,
      FilDisNo: 1,
      fetch: () => fetchAttributeOptions("collectionid", "collection"),
    },
    {
      id: "category",
      Name: "Category",
      Fil_DisName: "Category",
      Fil_No: 1,
      FilDisNo: 2,
      fetch: () => fetchAttributeOptions("categoryid", "category"),
    },
    {
      id: "subcategory",
      Name: "SubCategory",
      Fil_DisName: "Subcategory",
      Fil_No: 10,
      FilDisNo: 3,
      fetch: () => fetchAttributeOptions("sub_categoryid", "sub_category"),
    },
    {
      id: "brand",
      Name: "Brand",
      Fil_DisName: "Brands",
      Fil_No: 7,
      FilDisNo: 4,
      fetch: () => fetchAttributeOptions("brandid", "brand"),
    },
    {
      id: "gender",
      Name: "Gender",
      Fil_DisName: "Gender",
      Fil_No: 8,
      FilDisNo: 5,
      fetch: () => fetchAttributeOptions("genderid", "gender"),
    },
    {
      id: "ocassion",
      Name: "Ocassion",
      Fil_DisName: "Occasion",
      Fil_No: 9,
      FilDisNo: 6,
      fetch: () => fetchAttributeOptions("occasionid", "occasion"),
    },
    {
      id: "theme",
      Name: "Theme",
      Fil_DisName: "Style",
      Fil_No: 3,
      FilDisNo: 7,
      fetch: () => fetchAttributeOptions("Styleid", "style"),
    },
    {
      id: "producttype",
      Name: "Producttype",
      Fil_DisName: "Product Type",
      Fil_No: 2,
      FilDisNo: 8,
      fetch: () => fetchAttributeOptions("product_typeid", "product_type"),
    },
    {
      id: "metalcolor",
      Name: "MetalColor",
      Fil_DisName: "Metal color",
      Fil_No: 6,
      FilDisNo: 9,
      fetch: () => fetchMetalColors(),
    },
    {
      id: "Price",
      Name: "Price",
      Fil_DisName: "Price",
      Fil_No: 12,
      FilDisNo: 10,
      fetch: () => rawPriceBrackets,
    },
    {
      id: "Gross_Weight_Range",
      Name: "Gross",
      Fil_DisName: "GrossWt",
      Fil_No: 21,
      FilDisNo: 11,
      fetch: () => fetchRange("Gwt"),
    },
    {
      id: "Net_Weight_Range",
      Name: "NetWt",
      Fil_DisName: "NetWt",
      Fil_No: 22,
      FilDisNo: 12,
      fetch: () => fetchRange("Nwt"),
    },
    {
      id: "Metal_Wastage_Range",
      Name: "Wastage",
      Fil_DisName: "Wastage",
      Fil_No: 25,
      FilDisNo: 15,
      fetch: () => fetchRange("MetalWastage"),
    },
    {
      id: "Diamond_Weight_Range",
      Name: "Diamond",
      Fil_DisName: "DiamondWt",
      Fil_No: 23,
      FilDisNo: 13,
      fetch: () => fetchRange("Dwt"),
    },
    {
      id: "Colorstone_Weight_Range",
      Name: "Colorstone",
      Fil_DisName: "StoneWt",
      Fil_No: 24,
      FilDisNo: 14,
      fetch: () => fetchRange("CSwt"),
    },
  ];

  // Execute and format result matching GETFILTERLIST
  const result = [];

  for (const def of filterDefinitions) {
    const opts = def.fetch();
    if (!opts || !Array.isArray(opts)) continue;

    // For range filters, only include if there is a valid non-zero range
    if (def.id && def.id.includes("Range")) {
      const r = opts[0];
      if (!r || (Number(r.Min || 0) === 0 && Number(r.Max || 0) === 0)) {
        continue;
      }
    }

    // Keep configured facet headings even when the current query has no choices.
    // The UI uses these rows to show the available filter sections without
    // displaying stale options from a different product set.

    result.push({
      id: def.id,
      Name: def.Name,
      Fil_DisName: def.Fil_DisName,
      Fil_No: def.Fil_No,
      FilDisNo: def.FilDisNo,
      options: JSON.stringify(opts),
    });
  }

  // Sort by FilDisNo matching SQL Server stored procedure
  result.sort((a, b) => a.FilDisNo - b.FilDisNo);

  return result;
}

export default getFilterList;
