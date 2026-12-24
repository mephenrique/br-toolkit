# Releasing

Pushing a tag runs [`release.yml`](.github/workflows/release.yml), which validates and packs the package, then
stages it on npm through trusted publishing (OIDC) with provenance. **Nothing goes live until a maintainer approves
it with 2FA**, and the repository holds no npm token.

## Release a package

1. Set the new `version` in the package's `package.json` and merge it to `main`.
2. Tag that commit as `<package name>@<version>` and push the tag:

   ```sh
   git tag "@br-toolkit/core@1.0.0-alpha.0"
   git push origin "@br-toolkit/core@1.0.0-alpha.0"
   ```

3. Approve the `npm` environment deployment on GitHub, if reviewers are configured.
4. Review the staged package on npmjs.com (**Staged Packages**) and approve it.

Release `core` before `cep-lookup` when both change, because `cep-lookup` depends on it. Prereleases must be `alpha`,
`beta` or `rc`, and use that name as the npm dist-tag. Stable versions use `latest`.

Always publish through this workflow. Running `npm publish` in a package directory ships broken `exports` and
`workspace:` ranges, which only pnpm rewrites when packing.

## One-time setup

**GitHub**

- Create an environment named `npm`, add a required reviewer, and limit it to tags matching `@br-toolkit/*@*`.
- Add a tag ruleset for `@br-toolkit/*@*` that restricts who can create, update and delete release tags.

**npm** (needs npm 11.15.0 or newer and 2FA on your account)

1. Create the `br-toolkit` organization, then run `npm login`.
2. Publish the first version by hand, because a trusted publisher can only be added to a package that already exists.
   From an up-to-date `main`:

   ```sh
   pnpm --filter @br-toolkit/core run build
   pnpm --filter @br-toolkit/core pack --pack-destination /tmp/br-toolkit
   npm stage publish /tmp/br-toolkit/br-toolkit-core-<version>.tgz --access public --tag alpha
   ```

   npm requires `--tag` for a prerelease. Match it to the version: `alpha`, `beta` or `rc`.

3. Approve that version, then wait until `npm view` lists it, which can take a few minutes. Do not reject it: the package
   would not exist, and the next step would fail with a 404.

   ```sh
   npm stage list @br-toolkit/core
   npm stage approve <stage-id>
   npm view @br-toolkit/core versions
   ```

   This version has no provenance, and its number cannot be reused. Bump `version` before the first release from CI.

4. Add the trusted publisher with permission to stage only. It expires unless a release from CI is published within 2
   days, so do this when you are ready to release and approve:

   ```sh
   npm trust github @br-toolkit/core --repo mephenrique/br-toolkit --file release.yml --env npm --allow-stage-publish
   ```

5. On npmjs.com, open the package's **Settings** tab. Under **Publishing access**, select "Require two-factor
   authentication and disallow bypass 2fa tokens (recommended)". Releases from CI keep working.

6. After the first release from CI, point `latest` to it:

   ```sh
   npm dist-tag add @br-toolkit/core@<version> latest
   npm dist-tag ls @br-toolkit/core
   ```

   Until then, `latest` is npm's empty `0.0.0-stage` placeholder, and a plain `npm install` gets that. CI moves only the
   prerelease tag, so `latest` stays on this version until you move it or release a stable version.

Repeat steps 2 to 6 for `@br-toolkit/cep-lookup` once `core` is live.
