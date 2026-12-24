# SOTA: the dashboard and the landing page

What the clinics' staff and administrators use, in Spanish, over the Python API of the
appointment scheduling platform. Also the public page at `/`.

Separate from the API's repository on purpose: it deploys on its own, and nothing here is
imported by the Python code.

## Running it

The API has to be running first (`python main.py` in its repository).

```bash
npm install
cp .env.example .env.local     # the default is right for a local API
npm run dev                    # http://localhost:3000
```

Nobody can sign in until the first account is activated. `python main.py` prints a link for
the demo clinic's administrator: open it, choose a password and add the second factor to an
authenticator app. That person creates the other accounts under *Usuarios*.

```bash
npm test          # copy, dates and the failure path; no server needed
npx tsc --noEmit  # types
npm run lint
npm run build
npm run e2e       # everything in a browser, both services running
```

## The browser tests

They drive a real browser against both services, because a Server Action is invoked over
React's own protocol and cannot be tested as a form post.

```bash
python main.py --reset-db                      # in the API's repository; note the link it prints
npm run build && npm start                     # here
E2E_LINK='http://localhost:3000/activate#…' npm run e2e
```

The first run activates the administrator's account with the link, creates one for a member of
staff, and keeps both, with their made-up passwords and second factors, in `e2e/.auth/`, which
git ignores. Later runs need no link. After another `--reset-db`, delete `e2e/.auth/` and use
the new one. `E2E_BASE_URL` and `E2E_API_URL` are for a dashboard and an API on other ports.

**`npm start` serves the build it started with.** After a new build, start it again.

## Who sees what

| | Staff | Administrator |
|---|---|---|
| Overview, appointments, month of each doctor, patients, cases, follow-up | yes | yes |
| The report figures and reports, shared phones, imports, data exports, audit log, users, settings | no | yes |

The API decides, on every call. The dashboard only avoids showing doors that are closed.
Identifiers arrive masked. *Mostrar contacto*, on a case or on a patient (administrators), shows one patient's and leaves an entry in the
audit log; only a data export has everybody's.

## How it talks to the API

Every request is made in the Node process, never from the browser: `src/lib/api.ts` is marked
`server-only`, so importing it from a client component is a build error. The API sends no CORS
headers, and on a server it is not reachable from outside at all. Each call carries the
session cookie of the person and their address, which the API uses for its limits and its
audit log.

Every write is a Server Action, which returns a result instead of throwing, because the answer
is usually what the user needs to see. A 409 when booking means that another patient took that
time first: the request was fine, and the screen says so in Spanish.

## The conversation simulator

`/conversation` drives the real conversation graph and shows, beside each reply, every draft
with its verdict, the text that caused each refusal, and the verified facts the reply was
allowed to state. It exists only with invented data: once real patients are allowed, the API
answers that it is not there.

## On a server

`Dockerfile` builds the image and `server-tls.mjs` starts it behind TLS. The two workflows in
`.github/workflows/` publish it, put `main` in staging and, by hand, in production. The
servers, and what to do with them, are in the API's repository, in `deploy/RUNBOOK.md`.

## Conventions

- **Spanish on screen, English in the code.** Anything a person at the clinic reads is Spanish,
  every error included. The technical detail goes to the server's log. `npm test` fails if an
  English message or an internal address reaches a screen, or if a text used by a page has no
  words.
- **Every page is `force-dynamic`.** The data is a live clinic, so a cached render would show
  one person what another person saw.
- **No personal data in an address.** Searches are posted, because addresses end in histories
  and logs.
