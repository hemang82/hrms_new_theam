import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/config/site';

export interface PageSeoInput {
  title: string;
  description: string;
  path: string;
  siteName?: string;
  siteUrl?: string;
  image?: string;
  noIndex?: boolean;
  type?: 'website' | 'article';
}

export function buildPageMetadata({
  title,
  description,
  path,
  siteName = SITE_CONFIG.name,
  siteUrl = SITE_CONFIG.url,
  image = SITE_CONFIG.defaultOgImage,
  noIndex = false,
  type = 'website',
}: PageSeoInput): Metadata {
  const normalizedBase = siteUrl.replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${normalizedBase}${normalizedPath}`;
  const ogImages = image
    ? [
        {
          url: image.startsWith('http') ? image : `${normalizedBase}${image}`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ]
    : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? { index: false, follow: false }
      : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName,
      type,
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ogImages ? ogImages.map((img) => img.url) : undefined,
    },
  };
}

/**
 * Serialize JSON-LD structured data safely for `<script type="application/ld+json">`.
 * Escapes `<` so embedded values cannot prematurely close the script tag.
 */
export function safeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
