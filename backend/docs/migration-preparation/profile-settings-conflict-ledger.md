# Profile and Settings conflict ledger

This field map is for an offline restore. P = each profile, S = fixed SiteSettings, C = ChatConfig. Each cell in “keep” identifies separate values to retain, including absent/null/empty distinctions. Live values are unknown. No winner has been selected. Recommended owner describes future responsibility; the legacy view must preserve each current surface.

The checked-in seeds supply a concrete example: P.name and S.heroTitle are “Aswin Raj K C”, while S.footerName is “Aswin Raj”. Both strings serve public surfaces. Seed professional title and hero subtitle match; seed introduction and hero description match. Matching seed text cannot establish equality of database records. Capture each source independently.

|Field|Current and competing source|Current consumer and legacy projection|Future owner; values to keep|
|---|---|---|---|
|Name|P.name; S.heroTitle/footerName|Header and prerender Person use P; Hero/Footer prefer their own S overrides.|Profile; retain full name, short footer brand and hero brand.|
|Professional title|P.title; P.headline; S.heroSubtitle|Hero role prefers subtitle → headline → title → default.|Profile; retain all three independently.|
|Headline|Historical P.headline; no current writable field; title/subtitle compete|Hero accessible heading uses headline or static default. Preserve stored field where present.|Profile alias after review; keep original headline or absence.|
|Introduction|P.introduction; S.heroDescription|Hero and prerender prefer hero copy, then introduction, then about.|Profile introduction; retain both independent texts.|
|Biography|P.about; introduction|Long-bio fallback in Hero and prerender.|Profile; preserve entire about text incl. intentional blank.|
|Email|P.email; S.email|Contact/Footer and Social component read S.email. Keep old keys and public mailto.|Profile public contact; retain both addresses privately; mail delivery settings are separate.|
|Location|P.location; S.location; static SEO text|Both admin fields editable, no direct public profile location consumer confirmed.|Profile; retain both spellings and contexts.|
|Social links|P.socialLinks array; S.socials keyed map|Contact/Footer and prerender sameAs use named keys. Keep array order and legacy named projections.|Profile links; retain duplicates, unknown providers, extra URLs and ordering.|
|Profile image|P.imageUrl + P.imagePublicId; SEO image may reuse URL|Header and prerender preload use portrait.|Profile selection/media registry; keep both fields for each historical ID.|
|Résumé URL|P.resumeUrl; S.resumeUrl; bundled PDF|Header uses safe S URL or static PDF; retain both JSON keys and fallback.|Profile résumé; preserve both URLs and external/raw upload identity if known.|
|Hero title|S.heroTitle; P.name|Hero displays S override or P name.|Site copy override; preserve divergent display name.|
|Hero subtitle|S.heroSubtitle; P.headline/title|Hero displays independent role copy.|Site copy override; preserve subtitle even if duplicate today.|
|Hero description|S.heroDescription; P.introduction/about|Hero and prerender description precedence.|Site copy override; preserve full excerpt.|
|Availability|S.availability; no P equivalent|Hero indicator uses boolean. Preserve false versus absent.|Profile work status; project old S key.|
|Footer name|S.footerName; P.name|Footer prefers S, falls back to P.|Site footer override; preserve distinct seed brand above.|
|Footer tagline|S.footerTagline; conceptual overlap with title|Footer reads S directly.|Site footer; retain tagline and professional title separately.|
|Contact section copy|S.contactTitle/contactDescription; section label fallback|Contact uses S copy and fallback label.|Site copy; retain both keys independently; no merging with email.|
|SEO title|S.seo.title; static frontend/src/lib/seo.js title|Admin edits S; prerender uses static title.|SEO; preserve configured and rendered values separately.|
|SEO description|S.seo.description; hero/bio-derived description|Admin edits S; prerender derives text.|SEO; retain configured value and derivation inputs.|
|SEO image|S.seo.ogImage; OG asset selected in prerender|Admin uploads/edits S; prerender uses bundled OG URL.|SEO selection/media; keep original URL and fallback.|
|Chatbot greeting|C.greeting; S.chatbotGreeting; defaults|Public chat prefers resolved chat config greeting. Preserve legacy S key, C projection and fallback.|Chat config; retain all sources, including line breaks.|

Private ledger record for later population: snapshot/revision, collection, typed record ID, field path, presence and BSON type, encrypted original or protected archive pointer, keyed digest, competing record/path, current per-surface outputs, status, owner decision and reversible projection. Capture all profiles including older IDs. Flag timestamp ties and deliberate editorial differences for review. Keep personal values outside shared reports. Verify the old public, React-admin and static-admin projections before accepting any change.
