const HEX_COLOR = /^#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})$/i;
const FONT_STACK = /^[\p{L}\p{N} _,.'"-]+$/u;

const TOKENS = [
  ["colors", "primaryBackground", "--storefront-color-primary-background", HEX_COLOR],
  ["colors", "secondaryBackground", "--storefront-color-secondary-background", HEX_COLOR],
  ["colors", "primaryText", "--storefront-color-primary-text", HEX_COLOR],
  ["colors", "secondaryText", "--storefront-color-secondary-text", HEX_COLOR],
  ["buttons", "bgColor", "--storefront-button-background", HEX_COLOR],
  ["buttons", "bgHoverColor", "--storefront-button-hover-background", HEX_COLOR],
  ["buttons", "textColor", "--storefront-button-text", HEX_COLOR],
  ["buttons", "textHoverColor", "--storefront-button-hover-text", HEX_COLOR],
  ["typography", "titleFont", "--storefront-font-title", FONT_STACK],
  ["typography", "subtitleFont", "--storefront-font-subtitle", FONT_STACK],
  ["typography", "primaryFont", "--storefront-font-primary", FONT_STACK],
];

export const THEME_TOKEN_NAMES = TOKENS.map(([, , name]) => name);

export function toThemeTokens(contentJson) {
  let settings = contentJson;
  if (typeof settings === "string") {
    try {
      settings = JSON.parse(settings);
    } catch {
      return {};
    }
  }

  const tokens = {};
  for (const [group, key, name, format] of TOKENS) {
    const value = settings?.[group]?.[key];
    if (typeof value !== "string") continue;

    const token = value.trim();
    if (format.test(token)) tokens[name] = token;
  }
  return tokens;
}
