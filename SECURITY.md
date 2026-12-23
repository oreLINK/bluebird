# Security policy

Bluebird is a free, non-commercial static website (GitHub Pages) and the
data pipeline that feeds it (GitHub Actions). It has no server, no
database, no account and no form, but a flaw can still matter: a way to run
code on the site, to change what it publishes, or to reach the
repository's secrets. Thank you for reporting one privately.

## Reporting a vulnerability

**Do not open a public issue, discussion or pull request.** Use GitHub's
private vulnerability reporting instead:

1. Go to the repository's **Security** tab, then **Report a vulnerability**
   (direct link: <https://github.com/oreLINK/bluebird/security/advisories/new>).
2. Describe the problem, the page or file involved, how to reproduce it and
   what an attacker could do with it. A proof of concept helps; a
   screenshot or a short video is enough.

Only the maintainer sees the report. Reports can be written in English or
French.

## What happens next

This is a personal project maintained on free time, so these are aims, not
guarantees:

- an acknowledgement within **7 days**;
- a first assessment (accepted, needs more detail, out of scope) within
  **14 days**;
- a fix through a pull request as soon as it is ready, then a published
  GitHub security advisory crediting you, unless you prefer to stay
  anonymous.

Please keep the details private until the fix is deployed, or until 90 days
have passed, whichever comes first.

## Scope

In scope:

- the website served from this repository (`web/`, the `gh-pages` branch);
- the data pipeline (`pipeline/`) and the configuration (`config/`);
- the GitHub Actions workflows and scripts (`.github/`, `scripts/`), for
  example a way to run code with the deploy key or a write token.

Out of scope:

- the third-party services the site relies on: GitHub Pages, GoatCounter,
  Météo-France, Open-Meteo, OpenStreetMap and Skaping (report to them
  directly);
- HTTP headers that GitHub Pages does not let the site set
  (`X-Frame-Options`, `frame-ancestors`, HSTS settings and the like);
- wrong or late forecasts and avalanche levels: not a security problem,
  please open a normal issue (the official Météo-France bulletin always
  prevails);
- reports from automated scanners without a demonstrated impact.

## Testing guidelines

Good-faith research within these rules is welcome. The code is all
rights reserved, but [LICENSE](LICENSE) allows downloading and running it on
your own computer for this purpose:

- test against your own copy of the site (`npm run build` and
  `npx vite preview`, see README.md) whenever you can;
- no denial of service, no load testing, no automated crawling of the
  published site;
- never send requests to the data sources in Bluebird's name or beyond
  their rate limits;
- do not try to access, change or delete anything that is not yours
  (repository settings, secrets, other people's accounts).

## Supported versions

Only the live site and the current `main` branch are maintained; there are
no released versions to patch.

## What is already in place

For context, so you can focus on what matters: dependencies audited in CI
(pip-audit, npm audit) and watched by Dependabot, third-party actions
pinned by commit SHA, no write credential in jobs that install packages, a
strict Content-Security-Policy on the built pages (scripts from the site
only), a self-hosted copy of the GoatCounter script, and branch rulesets
on `main` and `gh-pages`. README.md "Dependency updates and audits" and
"Content-Security-Policy" give the details.
