#!/bin/sh
set -eu
source_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
scratch=$(mktemp -d)
echo "Probe consumers: $scratch"
for mode in syntax go rust; do
  dir="$scratch/$mode"
  mkdir "$dir"
  cp "$source_dir"/*.ts "$source_dir"/*.mts "$source_dir/tsconfig.json" "$source_dir/verify.mjs" "$dir/"
  (
    cd "$dir"
    case "$mode" in
      syntax) packages='"oxlint":"1.96.0"' ;;
      go) packages='"oxlint":"1.96.0","oxlint-tsgolint":"7.0.2009","typescript":"7.0.2"' ;;
      rust) packages='"oxlint":"1.96.0","tsrs":"7.1.0-beta.tsrs6","typescript":"7.0.2"' ;;
    esac
    printf '{"name":"probe-%s","private":true,"type":"module","devDependencies":{%s}}\n' "$mode" "$packages" > package.json
    pnpm install --ignore-scripts --config.auto-install-peers=false --config.minimum-release-age=0
    PATH="$PWD/node_modules/.bin:$PATH" node verify.mjs "$mode"
  )
done
