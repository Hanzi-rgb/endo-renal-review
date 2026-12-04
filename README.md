# The Endocrine & Renal Review

An independent educational journal covering endocrinology, nephrology and South African clinical practice. The site uses HTML, CSS and JavaScript with no build step. Instrument Serif and DM Sans are served locally under the SIL Open Font License.

## Run locally

From the repository root, run `python3 -m http.server 3000` and visit `http://localhost:3000`. Use an HTTP server so the browser can load edition data. Run `node scripts/validate-editions.mjs` with Node.js 22 or later to check the content before opening a pull request.

## Deploy on GitHub Pages

1. Merge the website pull request into `main`.
2. In **Settings → Pages**, choose **Deploy from a branch**, select **main** and **/ (root)**, then save.
3. Once deployment completes, open the link shown in the GitHub Pages settings.

Relative asset paths and hash-based navigation work on project Pages URLs such as `https://hanzi-rgb.github.io/endo-renal-review/`. Pages on GitHub Free requires a public repository. Check the repository's visibility before enabling publication.

## Add a Friday edition

1. Copy the structure of an existing file in `editions/` to a new `YYYY-MM-DD.json` using the Friday publication date in South Africa. Keep the earlier edition files.
2. Set the edition's `date`, display `number` and `featured` article ID. Give every brief a unique, stable slug. Set its specialty to `endocrinology`, `nephrology` or `multidisciplinary`, and its type to `research` or `guideline`. Add the nine structured sections, references with DOI values, and a `southAfrica` note where relevant.
3. Add the date to `editions/index.json` with `status` set to `published` when approved. The homepage selects the newest published edition whose date has arrived in Africa/Johannesburg. The archive retains earlier published issues and article links.
4. Run the validation script, preview the edition locally, and open a pull request with the new file and manifest update. CI checks the data structure. The reviewer should verify each cited publication, study population, endpoint, numerical result and limitation against the original source.

Use `draft` to exclude an entry from navigation and search. A draft JSON file committed to a public Pages site is still publicly accessible by URL. Keep unpublished material outside the deployment branch if it needs to remain private.

## Future automation

A weekly publisher can run before Friday in the Africa/Johannesburg time zone, collect verified primary sources, generate a new edition JSON file, update the manifest, run the validator and open a pull request for editorial review. Reject duplicate dates and keep existing article IDs and files stable. Keep automation credentials in repository secrets. This repository includes content validation in CI. A scheduled generation or publishing job has yet to be configured.

The validator checks required fields, publication dates, stable IDs and DOI syntax. Editorial review must confirm that each source resolves and supports the brief. AI-assisted content is educational and should not replace clinical judgment, current guidelines or local protocols.
