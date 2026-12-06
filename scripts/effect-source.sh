#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
version=$(node -p "require('./package.json').dependencies.effect")
tag="effect@$version"
repo=.agent-sources/effect
exclude=$(git rev-parse --git-path info/exclude)
mkdir -p "$(dirname "$exclude")"
grep -qxF '/.agent-sources/' "$exclude" 2>/dev/null || printf '\n/.agent-sources/\n' >> "$exclude"
if [[ ! -d "$repo/.git" ]]; then
  mkdir -p .agent-sources
  git clone --depth 1 --branch "$tag" --filter=blob:none https://github.com/Effect-TS/effect.git "$repo"
else
  if [[ -n "$(git -C "$repo" status --porcelain)" ]]; then
    echo "The Effect reference checkout has local changes. Leaving them intact." >&2
    exit 1
  fi
  git -C "$repo" fetch --depth 1 origin "refs/tags/$tag"
  git -C "$repo" checkout --detach FETCH_HEAD
fi
