# Reproduce Genesis publication

Start in a clean directory with anonymous GitHub read access.

```sh
git clone https://github.com/Apotheosys1982/barros-workforge.git workforge-recovered
cd workforge-recovered
git rev-parse HEAD
git ls-remote origin refs/heads/main
sha256sum -c verification/SHA256SUMS
```

Compare HEAD to the externally reported canonical publication commit (or verified version ref); if main has advanced, detach the exact historical commit before validating. Confirm `git ls-files` lists exactly the inventory paths plus `verification/SHA256SUMS`. Independently compare the inventory file bytes to the publication receipt. Hash inventory excludes itself and Git metadata only. The immutable Git commit supplies commit identity; do not write its own SHA into a hashed file. Validate JSON, stable IDs, prerequisites, source refs and status. Do not install software, download models or recover private artifacts for Genesis.

Public predecessor links are references, not vendored dependencies; recover their pinned source for inspection only. Any execution/adaptation requires applicable permissions and a separately authorized work order. Report unresolved access or mismatch; never silently overwrite or regenerate a receipt to make a failing check pass.
