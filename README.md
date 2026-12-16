<p align="center">
  <a href="https://gregale.dev"><img src="https://raw.githubusercontent.com/gregale-dev/setup-gregale/main/assets/gregale-logo.png" alt="Gregale" width="96" height="96"></a>
</p>

# `setup-gregale` GitHub Action

Install the `gregale` CLI on a GitHub Actions runner so a workflow can deploy
an app, verify the release, run `gregale edge rule trace`, and roll back.

[Gregale](https://gregale.dev) is a backend cloud for APIs, jobs, Postgres and
MCP servers. You deploy an existing app without rewriting it. Each app runs in
its own Firecracker microVM and scales to zero when idle.

> **Using GitHub OIDC without storing `GREGALE_TOKEN`?** See
> [examples/oidc-deploy.yml](./examples/oidc-deploy.yml) using
> `poyrazK/faas/.github/actions/deploy@v0` (`permissions: id-token: write`),
> which exchanges a short-lived GitHub OIDC JWT without any long-lived repository secret.

## Usage

1. Create a deploy key and save it as the `GREGALE_TOKEN` repository secret
   ([API keys and scopes](https://gregale.dev/docs/api-keys)):

   ```bash
   gregale key create ci-deploy --scopes deploy:write
   ```

2. Add `.github/workflows/deploy.yml`:

   ```yaml
   name: Deploy to Gregale

   on:
     push:
       branches: [main]

   jobs:
     deploy:
       runs-on: ubuntu-24.04
       steps:
         - uses: actions/checkout@v4

         - uses: gregale-dev/setup-gregale@v1
           with:
             token: ${{ secrets.GREGALE_TOKEN }}

         - name: Deploy
           run: gregale --non-interactive --json deploy --name my-api
   ```

Every push to `main` now deploys `my-api`. To deploy without a stored secret,
use GitHub OIDC as described above.

New to Gregale? Create an account at [gregale.dev](https://gregale.dev) and see
[plans and limits](https://gregale.dev/pricing).

## Inputs

| Input | Description | Required | Default |
|---|---|---|---|
| `version` | Version tag to install, or `latest` | no | `latest` |
| `token` | Optional `GREGALE_TOKEN` exported to `GITHUB_ENV` (masked via `::add-mask::`) | no | `""` |
| `api-url` | Optional `GREGALE_API_URL` override exported to `GITHUB_ENV` | no | `""` |
| `install-url` | Installer script URL | no | `https://get.gregale.dev` |

## Outputs

| Output | Description |
|---|---|
| `version` | Output of `gregale --version` |
| `bin-path` | Full path to the installed `gregale` executable |

## Examples

- [examples/deploy-and-verify.yml](./examples/deploy-and-verify.yml) — deploy from `main` and verify `/healthz` with `gregale release verify`
- [examples/edge-rule-trace.yml](./examples/edge-rule-trace.yml) — run `gregale edge rule trace` scenarios on pull requests
- [examples/oidc-deploy.yml](./examples/oidc-deploy.yml) — zero-secret GitHub OIDC deploy with safe canary rollout

## License

MIT — see [LICENSE](./LICENSE).
