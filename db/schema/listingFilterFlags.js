export const LISTING_FILTER_FLAGS_TABLE_SQL = `
CREATE TABLE IF NOT EXISTS listing_filter_flags (
    display_order INTEGER PRIMARY KEY,
    id INTEGER NOT NULL UNIQUE,
    FilterName TEXT NOT NULL,
    master_filter_id INTEGER NOT NULL,
    DisplayName TEXT NOT NULL,
    IsVisible INTEGER NOT NULL,
    Domain TEXT NOT NULL
);
`;
