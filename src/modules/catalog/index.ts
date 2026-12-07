export {
  productStructuredData,
  serializeJsonLd,
} from './domain/structured-data';
export {
  GOOGLE_PERFUME_CATEGORY,
  merchantFeedItems,
  merchantFeedXml,
} from './domain/merchant-feed';
export type { FeedItem } from './domain/merchant-feed';
export { EMPTY_SEARCH, searchCatalog, searchTerms } from './domain/search';
export type { SearchDocument, SearchResult } from './domain/search';
export {
  answersFromSearch,
  answersToSearch,
  hasAnswers,
  journeyOptions,
  JOURNEY_WEIGHTS,
  MAX_FAMILIES,
  NO_ANSWERS,
  recommend,
} from './domain/journey';
export type {
  JourneyAnswers,
  JourneyDocument,
  JourneyMatch,
} from './domain/journey';
export {
  AUDIENCES,
  AVAILABILITY,
  CONCENTRATIONS,
  CONCENTRATION_NAMES,
  MEDIA_ORIGINS,
  PRODUCT_KINDS,
  PRODUCT_STATUSES,
  availableFirst,
  groupByBrand,
  heroMedia,
  isAudience,
  isConcentration,
  isProductKind,
  lowestPrice,
  productHref,
  slugify,
  soldOutProductIds,
  productDetails,
  variantLabel,
} from './domain/product';
export type {
  Audience,
  Availability,
  Concentration,
  MediaOrigin,
  ProductKind,
  ProductMedia,
  ProductStatus,
  ProductVariant,
  StorefrontBrand,
  StorefrontProduct,
} from './domain/product';
export {
  NOTES,
  NOTE_GROUPS,
  SCENT_FAMILIES,
  SCENT_FAMILY_NAMES,
  SEASONS,
  SEASON_NAMES,
  TIMES_OF_DAY,
  TIME_OF_DAY_NAMES,
  allNotes,
  hasNotes,
  isNoteKey,
  noteName,
  normalizeSearch,
  parseNoteList,
  profileMatchesNote,
  toScentProfile,
} from './domain/scent';
export type {
  NoteGroup,
  NoteKey,
  ScentFamily,
  ScentProfile,
  Season,
  TimeOfDay,
} from './domain/scent';
export {
  COSMETIC_CATEGORIES,
  COSMETIC_CATEGORY_NAMES,
  ORIGIN_COUNTRIES,
  ORIGIN_COUNTRY_NAMES,
  ROUTINE_STEPS,
  ROUTINE_STEP_NAMES,
  SKIN_TYPES,
  SKIN_TYPE_NAMES,
  filterCosmetics,
  isCosmeticCategory,
  isOriginCountry,
  isRoutineStep,
  isSkinType,
  parseCosmeticDetails,
  routineCompanions,
} from './domain/cosmetic';
export type {
  CosmeticCategory,
  CosmeticDetails,
  CosmeticDetailsRow,
  CosmeticFilters,
  CosmeticTexts,
  OriginCountry,
  RoutineStep,
  SkinType,
  StorefrontCosmetic,
} from './domain/cosmetic';
