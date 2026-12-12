# Read-only media reconciliation

Work off the restored snapshot. Iterate every document, including drafts and historical profiles. Emit one private row per occurrence: snapshot, collection, typed _id, field path/index, source shape, original URL, stored public ID, inferred account/type/delivery type, evidence source, normalized match key, verification state. Retain the original unchanged. Strip credentials/signatures from any shared report.

|Source paths|Shapes and interpretation|
|---|---|
|projects.coverImage; projects.gallery[i]|Image object {url,publicId?}; galleries also accept bare URL strings. Retain duplicates and position. Include old imageUrl aliases when present.|
|certificates.coverImage and legacy imageUrl|Usually image, preserve key/URL separately.|
|profile.imageUrl + imagePublicId|Pair in every profile, including inactive IDs. An unpaired field is evidence, not proof of an orphan.|
|profile.resumeUrl; Settings.resumeUrl|URL only. Current uploader creates raw PDFs whose public ID includes .pdf. External and old delivery types are possible. Record bundled frontend fallback separately.|
|Settings.seo.ogImage|URL only. The prerender also references a separate bundled OG asset. Neither proves Cloudinary ownership.|

1. Classify external URLs, known Cloudinary delivery URLs, custom CDN aliases, malformed entries and missing URLs separately. Do not assume default account, derive ownership from folder name, strip extensions universally, or reverse-engineer transformed/signed URLs as definitive public IDs. Version and transformations can create multiple URLs for one asset.
2. Prefer verified identity (cloud/account, resource_type, delivery type, public_id), optionally provider asset_id for stable tracking. Group identical occurrences within one record separately from shared references across records/fields. Same public ID in another account or under raw vs image is a different candidate. Preserve ambiguous candidates pending review.
3. Only an authorized read-only, fully paginated provider inventory per approved account/type/delivery namespace can identify provider assets lacking DB references. Capture export time, cursor completion, account coverage and versions. Compare from a consistent reference window and account for pending uploads, static HTML, CSS, checked-in assets, archived records and external consumers.
4. Output categories: verified attached, shared, repeated slot, URL-only/external, unresolved, DB reference missing from verified export, provider-only candidate, and unassessed accounts. Without export, provider-only status is **unknown**. Keep restricted manifests outside Git. No deletion, upload, credential acquisition or provider lookup is part of this phase.
