# Canonical ownership and the legacy boundary

P denotes each Profile document. S denotes fixed SiteSettings. Canonical ownership is logical and runs in shadow; physical writes continue to use the current schemas. The active public identity projection is shared by site and individual reads. Admin reads retain full authorized records and writes retain their original strict allowlists, dotted updates and responses.

|Field|Current source|Canonical owner|Legacy compatibility source|Conflict policy|
|---|---|---|---|---|
|name|P.name; S.heroTitle and footerName can differ|Profile|P.name in header and Person schema; S supplies branded surfaces|Retain every brand and identity separately; never infer personal name from brand|
|title, headline|P.title, historical P.headline, S.heroSubtitle|Profile role and historical alias|Hero uses S subtitle, then headline/title; accessible heading has its own fallback|Different title/headline requires review; never fabricate a writable headline|
|introduction, about|P.introduction, P.about, S.heroDescription|Profile short/long biography|Hero/prerender prefer hero description then profile text|Keep short, long and editorial copy|
|imageUrl, imagePublicId|P pair|Profile portrait|P pair; header/preload use URL|Retain asset identity and URL for every profile|
|email, location, resumeUrl|P and S independent keys|Profile|Each v1 response returns its own stored value; public contact/résumé consumers prefer S|Shadow fills a missing alias only from one valid nonblank source. Unequal, invalid, null or blank pairs require review|
|socialLinks, socials|P ordered URLs; S keyed URLs|Profile public links, unresolved representation|P array and S map preserved; Contact/Footer/prerender read S|Keep both including unknown providers and ordering; no automatic union|
|heroTitle, heroSubtitle, heroDescription|S fields|Site content|Hero applies existing truthy fallback to P|Explicit editorial values retained even if different|
|availability|S.availability|Site content display preference in this phase|S boolean|Keep false distinct from missing. Phase 2 suggested moving work availability to Profile; no equivalent P field exists and this phase preserves the display flag|
|footerName, footerTagline, copyrightText|S fields|Site content|Footer uses them; name fallback to P|Brand and personal identity may differ|
|contactTitle, contactDescription, connectTitle|S fields|Site content|Section copy and existing label fallbacks|No inference from identity or inbox data|
|roadmapTitle, roadmapDescription, techStackTitle, technologiesTitle, technologiesDescription|S fields|Site content|Existing public settings projection|Keep independent strings, including explicit empty values|
|seo.title, seo.description, seo.ogImage|S.seo object|SEO|S.seo with exactly these allowed children; frontend build has independent sources|Keep configured and observed rendered values distinct|
|chatbotGreeting|S legacy greeting, ChatConfig.greeting|ChatConfig|Existing resolver prefers config and uses legacy greeting/default|No rewrite; out of scope for identity migration|
|_id, createdAt, updatedAt, __v|Mongo metadata|Originating record|Existing allowed metadata|Identity mapping keeps source collection and ID|

Missing, null, empty and false retain their existing wire semantics. No new API field for section visibility, keywords, canonical URL, Twitter settings, robots directives or page-level overrides was introduced. Conflicting identity values, historical selector ties, social provider mappings and renderer differences remain open for owner review.
