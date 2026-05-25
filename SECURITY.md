# Security Policy

Agent QA is currently an MVP that uses secret collection tokens instead of user accounts or role-based permissions.

## Supported Versions

Security fixes are handled on the main branch until versioned releases exist.

## Reporting A Vulnerability

Please report security issues privately to the repository owner before opening a public issue.

Include:

- A short description of the issue.
- Reproduction steps or proof of impact.
- Whether a collection token, database credential, or hosted deployment is involved.

## Current Security Model

- Anyone with a collection token can read and mutate that collection through the hosted API.
- Local agent config may contain collection tokens and should stay in `.agent-qa/`, which is ignored by Git.
- `.env`, `.env.local`, and other `.env.*` files must not be committed.
- Rotate any database credential or collection token that may have been exposed.

Accounts, permissions, token revocation, and scoped read/write tokens are not implemented yet.
