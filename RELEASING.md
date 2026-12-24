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

1. Create the `br-toolkit` organization.
2. A trusted publisher can only be added to a package that already exists. Staging a package for the first time creates
   it with a public `0.0.0-stage` placeholder:

   ```sh
   pnpm --filter @br-toolkit/core run build
   pnpm --filter @br-toolkit/core pack --pack-destination /tmp/br-toolkit
   npm stage publish /tmp/br-toolkit/br-toolkit-core-*.tgz --access public
   ```

   Then reject that staged version, so the first real release comes from CI.

3. Add the trusted publisher with permission to stage only. It expires unless it is used within 2 days, so do this just
   before the first release:

   ```sh
   npm trust github @br-toolkit/core --repo mephenrique/br-toolkit --file release.yml --env npm --allow-stage-publish
   ```

4. In the package's **Publishing access** settings, select "Require two-factor authentication and disallow tokens".

Repeat steps 2 to 4 for `@br-toolkit/cep-lookup`.
