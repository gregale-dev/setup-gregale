# `setup-gregale` GitHub Action

Install and configure the `gregale` CLI in GitHub Actions workflows for deploys,
application response verification, `gregale edge rule trace`, and rollbacks.

> **Using GitHub OIDC without storing `GREGALE_TOKEN`?** See
> [examples/oidc-deploy.yml](./examples/oidc-deploy.yml) using
> `poyrazK/faas/.github/actions/deploy@v0` (`permissions: id-token: write`),
> which exchanges a short-lived GitHub OIDC JWT without any long-lived repository secret.

## Usage

```yaml
- uses: gregale-dev/setup-gregale@v1
  with:
    token: ${{ secrets.GREGALE_TOKEN }}

- name: Deploy & verify
  run: |
    gregale --non-interactive --json deploy --name my-api
```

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
