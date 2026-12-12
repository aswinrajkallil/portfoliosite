# SEO storage, API and rendering

|Surface|Current source and consumer|Effect|
|---|---|---|
|Configured title/description/OG image|Mongo SiteSettings.seo; GET /api/settings and /api/site.settings.seo; React admin Settings.jsx and backend-hosted JSON admin PATCH /api/admin/settings|Admin-editable settings, projected via legacyIdentity. PATCH validates title, optional detail text and HTTP(S) image URL and updates nested leaves.|
|Document title and social titles|frontend/src/lib/seo.js title imported by frontend/src/prerender.jsx renderSite|Uses build constant. Stored seo.title alone cannot change it.|
|Description|renderSite chooses settings.heroDescription, profile.introduction, profile.about then profile.name|Feeds meta, OG and Twitter descriptions; independent of configured seo.description.|
|OG/Twitter image and canonical|renderSite derives /og-image.jpg and page URL from configured frontend origin|Stored seo.ogImage alone does not change the emitted image.|
|Robots / structured data|Frontend prerender directives and generated Person/WebSite/CreativeWork graph; backend crawler middleware separately protects backend origin|No general database-backed robots or structured-data editor.|
|Build data feed|frontend/scripts/prerender.mjs reads /api/site or supplied snapshot, and has static fallback behavior|Express supplies data. The frontend build owns HTML generation.|

The shadow utility accepts independently observed title, description and ogImage for comparison; it never assumes that stored metadata was rendered. Future synchronization requires explicit frontend/build ownership, fallback policy and rendered HTML tests. No frontend changes were made here.
