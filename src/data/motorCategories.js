const CATEGORY_RULES = [
  ["Elektrik/Hybrid", /\b(?:E-1|ELECTRIC|HYBRID)\b|^NINJA 7\b/i],
  [
    "ATV/UTV",
    /^(?:SXS|TRX|KFX|RAPTOR|YFZ|YXZ)\d|^(?:MULE|TERYX|RIDGE|BRUTE FORCE|GRIZZLY|KODIAK|VIKING|WOLVERINE|KINGQUAD|QUADSPORT|FOREMAN|RANCHER|RECON|RINCON|RUBICON)\b/i,
  ],
  [
    "Matic",
    /^(?:ADV\d*|PCX\d*|ZUMA\b|METROPOLITAN\b|NAVI\b|GIORNO\b|NPS50\b|NSS\d*|BURG(?:MAN)?\b|XMAX\b|SILVERWING\b)/i,
  ],
  [
    "Sport",
    /^(?:CBR|YZF-R|R[137]\b|NINJA\b|GSX-R|GSX250R\b|GSX-8R\b|HAYABUSA\b|KATANA\b)/i,
  ],
  [
    "Trail/Adventure",
    /^(?:AFRICA TWIN|TRANSALP|CRF|XR\d|KLX|KLR|KX\d|WR\d|XT\d|TENERE|SUPER TENERE|V-STROM|DR-Z|DR\d|RM-Z|RM\d|YZ\d|TT-R|TW\d|CB500X|NC\d+X|NX\d+|VERSYS|COTA|TRAIL|ADVENTURE)/i,
  ],
  [
    "Cruiser",
    /^(?:REBEL|SHADOW|VULCAN|BOULEVARD|BOLT\b|XV\d|VT\d|ELIMINATOR\b)/i,
  ],
  [
    "Touring",
    /^(?:GOLD WING|ST\d|FJR|TRACER|GSX-S1000GT|K1600|R\d+RT|CONCOURS\b)/i,
  ],
  [
    "Naked/Standard",
    /^(?:CB\d|CB\d+R|MT-\d|Z\d|GSX-S|SV\d|XSR|GROM\b|MONKEY\b|SUPER CUB\b|SCL500\b|W800\b)/i,
  ],
];

export const categorizeMotorcycle = (modelName = "") => {
  const rule = CATEGORY_RULES.find(([, pattern]) => pattern.test(modelName));
  return rule?.[0] || "Lainnya";
};
