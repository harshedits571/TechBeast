import React from 'react';
import { Helmet } from 'react-helmet-async';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  ogImage?: string;
  schema?: Record<string, any>;
}

const SITE_URL = 'https://www.techbeasthubli.in';

export default function SEO({
  title = 'Tech Beast Hubli | Laptops, Custom PCs & Hardware Repairs',
  description = 'Tech Beast Hubli offers tested new and refurbished laptops, custom Intel & AMD PC builds, prebuilt gaming rigs, genuine components, and board-level repairs at Shinde Complex, Hubballi.',
  keywords = 'tech beast, tech beast hubli, laptops hubli, second hand laptops hubli, custom pc builder hubli, gaming pc hubli, computer repair hubli, refurbished laptops hubballi',
  canonical,
  ogImage = `${SITE_URL}/logo2.jpeg`,
  schema,
}: SEOProps) {
  const currentPath =
    typeof window !== 'undefined' && window.location?.pathname
      ? window.location.pathname
      : '/';
  const resolvedCanonical =
    canonical || `${SITE_URL}${currentPath === '/' ? '/' : currentPath}`;

  const defaultStoreSchema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ComputerStore',
        '@id': `${SITE_URL}/#store`,
        name: 'Tech Beast Hubli',
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}/logo.png`,
        image: `${SITE_URL}/hero-studio.jpg`,
        telephone: '+91-9535225266',
        priceRange: '₹₹',
        foundingDate: '2018',
        description,
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Ground Floor, Shinde Complex, No. 183 C Block',
          addressLocality: 'Hubballi',
          addressRegion: 'Karnataka',
          postalCode: '580029',
          addressCountry: 'IN',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: 15.3647,
          longitude: 75.124,
        },
        areaServed: ['Hubli', 'Hubballi', 'Dharwad', 'North Karnataka'],
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
            opens: '11:00',
            closes: '20:00',
          },
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: 'Tech Beast Hubli',
        publisher: { '@id': `${SITE_URL}/#store` },
        potentialAction: {
          '@type': 'SearchAction',
          target: `${SITE_URL}/products?search={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };

  const finalSchema = schema || defaultStoreSchema;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
      <link rel="canonical" href={resolvedCanonical} />

      {/* Open Graph */}
      <meta property="og:site_name" content="Tech Beast Hubli" />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:url" content={resolvedCanonical} />

      {/* Twitter / X */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Structured Data (JSON-LD) */}
      <script type="application/ld+json">{JSON.stringify(finalSchema)}</script>
    </Helmet>
  );
}
