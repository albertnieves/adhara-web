export {
  productStructuredData,
  serializeJsonLd,
} from './domain/structured-data';
export {
  GOOGLE_PERFUME_CATEGORY,
  googleCategory,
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
  PRODUCT_STATUSES,
  availableFirst,
  groupByBrand,
  heroMedia,
  mainMedia,
  isAudience,
  isConcentration,
  lowestPrice,
  slugify,
  soldOutProductIds,
  productDetails,
  productHref,
  variantLabel,
} from './domain/product';
export type {
  Audience,
  Availability,
  Concentration,
  MediaOrigin,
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
  CATEGORY_NAMES,
  COSMETIC_ORIGINS,
  COSMETIC_TYPES,
  COSMETIC_TYPE_NAMES,
  ORIGIN_NAMES,
  PRODUCT_CATEGORIES,
  ROUTINE_STEPS,
  ROUTINE_STEP_NAMES,
  SKIN_TYPES,
  SKIN_TYPE_NAMES,
  isCosmetic,
  isCosmeticOrigin,
  isCosmeticType,
  missingCosmeticData,
  isSkinType,
  matchesRoutine,
  routineCompanions,
  routineStep,
  toCosmeticProfile,
} from './domain/cosmetics';
export type {
  Cosmetic,
  CosmeticOrigin,
  CosmeticProfile,
  LabelText,
  CosmeticType,
  ProductCategory,
  RoutineFilter,
  RoutineStep,
  SkinType,
} from './domain/cosmetics';
