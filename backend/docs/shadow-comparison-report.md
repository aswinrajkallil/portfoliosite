# Shadow comparison

Before uses the same public identity allowlist as /api/site, /api/profile and /api/settings, including nested SEO and social fields and metadata. The active backend still queries latest updated profile and fixed-ID settings. The offline planner accepts that selected ID explicitly and never calls the API or writes its decision into the cache.

Canonical output splits profile facts, presentation and SEO. The legacy-shaped candidate maps unambiguous shared identity values back to both aliases. Conflicted values remain independent in the comparable output and produce review findings. Social links retain both originals pending review. Comparing key presence and values on both documents produces field paths with before/after slots. Nested values are compared by deep equality at their owning field. Historical differences and invalid values are reported independently, even if a wire projection would look identical.

In the regression fixture the sole wire change is profile.location, absent → “Kerala”. Settings already contained that value. Conflict findings still include distinct emails, an invalid portrait URL and a rendered SEO discrepancy. The tested active before-view has no profile.location. No shadow output is published, stored or served through an endpoint.
