export const DEFAULT_BUSINESS_AVATAR = "/images/default-business-avatar.svg";
export const DEFAULT_BUSINESS_COVER = "/images/default-business-cover.svg";

function hasValue(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function ensureBusinessImageFallback<T extends {
  profileImage?: string | null;
  avatar?: string | null;
  avatar_url?: string | null;
  logo_url?: string | null;
  image?: string | null;
  cover_url?: string | null;
  coverImage?: string | null;
  backgroundImage?: string | null;
}>(business: T): T {
  const fallbackCover = hasValue(business.coverImage)
    ? business.coverImage
    : hasValue(business.backgroundImage)
      ? business.backgroundImage
      : hasValue(business.image)
        ? business.image
        : hasValue(business.cover_url)
          ? business.cover_url
          : DEFAULT_BUSINESS_COVER;

  const fallbackImage = hasValue(business.image)
    ? business.image
    : hasValue(business.cover_url)
      ? business.cover_url
      : DEFAULT_BUSINESS_COVER;

  const fallbackAvatar = hasValue(business.profileImage)
    ? business.profileImage
    : hasValue(business.avatar)
      ? business.avatar
      : hasValue(business.avatar_url)
        ? business.avatar_url
        : hasValue(business.logo_url)
          ? business.logo_url
          : DEFAULT_BUSINESS_AVATAR;

  return {
    ...business,
    coverImage: hasValue(business.coverImage) ? business.coverImage : fallbackCover,
    backgroundImage: hasValue(business.backgroundImage) ? business.backgroundImage : fallbackCover,
    profileImage: hasValue(business.profileImage) ? business.profileImage : fallbackAvatar,
    avatar: hasValue(business.avatar) ? business.avatar : hasValue(business.avatar_url) ? business.avatar_url : fallbackAvatar,
    logo_url: hasValue(business.logo_url) ? business.logo_url : hasValue(business.avatar_url) ? business.avatar_url : fallbackAvatar,
    image: hasValue(business.image) ? business.image : fallbackImage,
    cover_url: hasValue(business.cover_url) ? business.cover_url : fallbackCover,
  };
}

export function profileImageFor(business: { profileImage?: string | null; avatar?: string | null; avatar_url?: string | null; logo_url?: string | null; image?: string | null; cover_url?: string | null; coverImage?: string | null; backgroundImage?: string | null; }) {
  return ensureBusinessImageFallback(business).profileImage || DEFAULT_BUSINESS_AVATAR;
}

export function logoFor(business: { logo_url?: string | null; profileImage?: string | null; avatar?: string | null; avatar_url?: string | null; image?: string | null; cover_url?: string | null; coverImage?: string | null; backgroundImage?: string | null; }) {
  return ensureBusinessImageFallback(business).logo_url || DEFAULT_BUSINESS_AVATAR;
}
