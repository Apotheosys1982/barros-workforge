# Recover WorkForge Preview 4.1

For immediate use, [open the hosted studio](https://barros-workforge.netlify.app/). For source review, use the [versioned release](https://github.com/Apotheosys1982/barros-workforge/releases/tag/v0.1.0-preview.4.1). Verify the attached ZIP against its companion SHA-256 file before extracting it. Alternatively, recover the exact tag.

~~~sh
git clone --branch v0.1.0-preview.4.1 --single-branch https://github.com/Apotheosys1982/barros-workforge.git
cd barros-workforge
git rev-parse HEAD
shasum -a 256 -c verification/SHA256SUMS
~~~

The inventory excludes only itself and Git metadata. Compare the tag with the release revision. A missing or modified file requires investigation.

## Local build for authorized developers

Review [the rights notice](../NOTICE.md) before recovering dependencies. The build uses Node 22.22.3, npm, Git and the exact [owner locks](../owners.json). Use a clean workspace. The recovery command creates adjacent checkouts in workforge-owners and stops on revision drift. The flag records that the caller already has permission. It grants none.

~~~sh
node recovery/local.mjs --authorized-owners
npm ci --ignore-scripts --no-fund --no-audit
npm test
mkdir -p evidence
node tests/inheritance.mjs
npm run build
node tests/deployment.mjs
npm start
~~~

The deployment test compares dist with the public demo and records observed hashes. Review any difference against [the release inventory](../verification/served.json). The application starts locally at http://127.0.0.1:4191. The local build and server do not initiate a model download.

The public executive test writes evidence/ops.json and exits with status 2 if only the previous Netlify frame contrast finding returns. Keep that result visible. An application failure stops the test separately. Run the remaining suites individually if needed.

## Browser checks

Install compatible Chrome and Playwright WebKit first. In a separate shell, in the same checkout, run the following checks sequentially with synthetic fixtures. Keep one tab at a time. Unset WF_URL to use the local preview for browser and council tests. The phone test defaults to the public demo.

~~~sh
export WF_URL=http://127.0.0.1:4191
node tests/participation.mjs
node tests/operations.mjs
node tests/dispatch.mjs
node tests/access.mjs
export WF_URL=https://barros-workforge.netlify.app
node tests/netlify-badge.mjs
node tests/operations.mjs
node tests/workshop.mjs
node tests/academy.mjs
npm run browser
node tests/phone.mjs
node tests/council.mjs --cycle
~~~

Run node tests/access.mjs locally with WF_URL set to your loopback server. Only run the local substitution test against loopback. Inspect every violation in evidence/access.json. The hosted URL may advance. For this exact deployment use [the Netlify snapshot](https://6b3243050274df5ac41bd9b9--barros-workforge.netlify.app/) while available. Its canonical sharing URL points to the primary demo. Neither snapshots nor other devices share the same storage. Do not acquire additional model copies to check a release.
