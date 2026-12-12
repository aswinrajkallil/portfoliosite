# Release candidate verification

Decision: BLOCKED. The tested backend working copy and the Git index are different candidates. Both were exported into separate new directories. Index files came from stage-zero Git blobs; working files came from disk, including nonignored untracked backend paths. Neither copy included the private .env. The installed dependency tree was copied for offline use. Node v22.17.0 ran both candidates.

|Check|Working copy|Index|
|---|---|---|
|Export fingerprint (SHA-256 over path, NUL and raw file digest)|eb32256e2c6e8825f9fd6d6a62cc19ba5b8fb98344dddf32494b1555551ec51a (103 files)|5a507cff7a93576ed1927a2b85007da243df868702f7573fe8d35b28c96023d0 (86 files)|
|JS/MJS syntax|51/51 passed|48/49 passed|
|ESLint, entire candidate|Passed|Failed at adminStats.js:34:64|
|Vitest|83 passed, six suites; 5.71 s. Focused V2 run separately passed 13/13.|Two suites loaded, 14 tests passed; three suites failed to collect: compatibility, portfolio and media. V2 suite absent. Overall exit 1.|
|Package inventory|npm pack offline dry-run, lifecycle scripts disabled: 102 files, server.js present, private .env absent.|85 files; server.js present and private .env absent. Packaging did not detect the syntax error.|

The package is a private Node ESM application with no build script. No archive was published, dependencies installed, or backend startup directed at an existing DB. Fingerprints identify these exports before Phase 8 reporting, not a deployable Git commit.

### Tree differences with release consequences

- src/services/adminStats.js: staged blob 2169356, working blob d4928c3. The staged inline aggregation closes the pipeline array before closing its object. Working code constructs a valid group and passes [{$group:group}].
- src/services/publicContent.js: working copy adds publicListFields(name), including allowed fields and metadata; staged copy lacks it.
- src/routes/v2.js: working public list passes that selection into the DB query. Staged route only projects after retrieval. These two edits belong together.
- test/v2.spec.js and scripts/rehearseMigration.mjs are absent from the index, along with supporting Phase 6/7 reports. Legacy tests alone do not constitute release coverage.

**Final index inspection supersedes the initial findings above.** HEAD advanced concurrently to 262815d on main. Its backend tree equals the previous HEAD backend tree. The index now matches HEAD and omits the modernization, including the entire shared service directory. All 103 exported working files still match disk byte for byte. Updating the original five paths would produce an incomplete candidate. Review the complete backend working-tree manifest before authorizing any staging.
