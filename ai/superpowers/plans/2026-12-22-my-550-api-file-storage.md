# File storage of the API

MY-550, the first task of the file stage: an S3 client module, its environment, a storage container
for development and CI, the decision record. Avatars, attachments and backup copies build on it. No
spec: no route and no screen changes.

## Storage container

SeaweedFS `chrislusf/seaweedfs:4.59` (Apache-2.0), the default command `weed mini`. Tried in
throwaway containers with the SDK: a presigned POST over `content-length-range` is refused, a
preflight of another origin is refused, a lifecycle rule with the prefix `tmp/` expires only `tmp/`,
a missing key answers `NoSuchKey`, the default CRC32 checksum of the SDK is accepted.

- The bucket and the credentials come from `S3_BUCKET`, `AWS_ACCESS_KEY_ID` and
  `AWS_SECRET_ACCESS_KEY` of the container, so CI needs no command of its own.
- Garage: smaller, but AGPL, needs a config file, and Node's `fetch` never receives its refusal of a
  large body. RustFS: young, a past advisory of an unchecked POST policy, no bucket at start.
  LocalStack: asks for an account. MinIO: archived, no free images.

## Changes

- `apps/api/src/common/storage/`: a global `StorageModule` next to `RedisModule`; `getStorageConfig`
  builds the options of the `S3Client`; `StorageService` with `putObject`, `readObject` (`null` for
  a missing key) and `removeObject` (a missing key is not an error); `toTemporaryKey` builds
  `tmp/<uuid>`. The names avoid the repository prefixes (`delete…`) that ESLint keeps out of
  services.
- An SDK error carries fields such as the access key id and the signed string, and the error filter
  logs what it is given. The service rethrows a new error with the action and the error name only.
- `common/config`: `S3_ENDPOINT` (the key is required, empty means AWS, as an empty `ADMIN_EMAILS`
  means no admin), `S3_REGION`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`,
  `S3_FORCE_PATH_STYLE` (`true` or `false`). No defaults.
- `docker-compose.dev.yml`: the service `storage` on port 8333 with a health check that asks for the
  bucket, and a one-shot `storage-setup` of the same image that sets the CORS of the web app and
  expires `tmp/` after a day with `curl --aws-sigv4`.
- CI: the container is a service of the integration job. The browser job needs none: the API
  connects to the storage only when a file is touched, and Playwright passes it fixed variables.
- Docs: decision `s3-file-storage`, the Files row of `AGENTS.md`, the map, the READMEs, the manual
  check.

## Health check

`health()` stays as it is. The rule of the health decision is a dependency the API cannot serve
without: the database, and Redis, without which real-time cannot start. No route touches the storage
yet, and with files a dead storage breaks uploads while the rest keeps working; a `503` would report
the whole API as unavailable.

## Left to MY-551

Presigned POST, `head`, copying and reading the first bytes of an object; the builders of the keys
under `users/` and `workspaces/<workspace id>/`, with the routes that know their shape.

## Commits

1. `docs:` this plan.
2. `feat:` the variables of the storage, with the compose, CI and test settings that pass them.
3. `feat:` the storage module, its dependency and its specs.
4. `docs:` the decision, the map and the READMEs.

## Verification

- The specs of the config, the options and the keys without a container; the integration spec on a
  real one; the whole integration suite in two shards on own containers.
- By hand: the API starts, and without a variable stops and names it; compose brings the bucket,
  CORS and lifecycle up from nothing under its own project name and ports.
- `pnpm verify` on the last commit.
