import { PlatformApp } from '@/components/platform/platform-app';

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'LivetOS',
  description:
    'Editor-verified step-by-step guides, smart productivity tools and community wisdom to fix, save and live better.',
  inLanguage: 'en',
};

export default function Page() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PlatformApp />
    </>
  );
}
