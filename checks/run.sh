#!/usr/bin/env bash
# Checks every item here, with the code PCP itself reads a linked repository
# with. Needs git, Node.js 24 or later and the network; no secret, no login.
# See CONTRIBUTING.md.
set -euo pipefail

# The PCP whose rules count (v0.7.2-dev.94). An item that needs a newer PCP,
# for a new pcp_format say, moves this in the same pull request.
PCP_COMMIT="4061d180eb3c95dad8d61d1402c6dccb7e447824"
PNPM=pnpm@10.33.0
OPENAPI_VALIDATOR=@seriousme/openapi-schema-validator@2.12.0

here=$(cd "$(dirname "$0")" && pwd)
root=$(dirname "$here")
pcp=${XDG_CACHE_HOME:-$HOME/.cache}/pcp-gg-common/$PCP_COMMIT

# PCP is fetched and installed once per commit; .ready says it finished.
if [ ! -e "$pcp/.ready" ]; then
  echo "Getting PCP $PCP_COMMIT…"
  rm -rf "$pcp"
  mkdir -p "$pcp"
  git -C "$pcp" init --quiet
  git -C "$pcp" fetch --quiet --depth 1 https://github.com/kaperkunde/pcp "$PCP_COMMIT"
  git -C "$pcp" checkout --quiet FETCH_HEAD
  (
    cd "$pcp"
    npx --yes "$PNPM" install --frozen-lockfile --ignore-scripts --silent
    npx --yes "$PNPM" exec prisma generate
  )
  touch "$pcp/.ready"
fi

failed=0

# It imports PCP's modules, so it runs from inside PCP, by PCP's own runner.
cp "$here/items.test.ts" "$pcp/lib/core/repos/common-items.test.ts"
(
  cd "$pcp"
  COMMON_ROOT=$root NODE_USE_ENV_PROXY=1 npx --yes "$PNPM" exec \
    vitest run --reporter=verbose lib/core/repos/common-items.test.ts
) || failed=1

for spec in "$root"/endpoints/*/openapi.{json,yaml}; do
  [ -e "$spec" ] || continue
  echo "OpenAPI: ${spec#"$root"/}"
  npx --yes --package "$OPENAPI_VALIDATOR" validate-api "$spec" || failed=1
done

exit "$failed"
