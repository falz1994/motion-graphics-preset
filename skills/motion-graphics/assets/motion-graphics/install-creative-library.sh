#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: $0 [--force] [--contracts-only] <hyperframes-project>" >&2
}

force=0
contracts_only=0
while [[ "${1:-}" == --* ]]; do
  case "$1" in
    --force) force=1 ;;
    --contracts-only) contracts_only=1 ;;
    *) usage; exit 2 ;;
  esac
  shift
done

project_dir="${1:-}"
if [[ -z "$project_dir" || ! -d "$project_dir" ]]; then
  usage
  exit 2
fi

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source_dir="$script_dir/creative-library"
asset_dir="$project_dir/assets/hf-editorial-kit"
editorial_dir="$project_dir/editorial"
quality_dir="$editorial_dir/quality"

test -f "$source_dir/editorial-kit.js" || {
  echo "ERROR: creative library is incomplete at $source_dir" >&2
  exit 1
}

mkdir -p "$editorial_dir" "$quality_dir"
if [[ "$contracts_only" -ne 1 ]]; then
  mkdir -p "$asset_dir"
fi

copy_owned_file() {
  local source_file="$1"
  local target_file="$2"

  if [[ -f "$target_file" ]] && cmp -s "$source_file" "$target_file"; then
    echo "UNCHANGED $target_file"
    return
  fi
  if [[ -e "$target_file" && "$force" -ne 1 ]]; then
    echo "ERROR: $target_file differs; rerun with --force to replace this kit-owned file" >&2
    exit 1
  fi
  install -m 0644 "$source_file" "$target_file"
  echo "INSTALLED $target_file"
}

if [[ "$contracts_only" -ne 1 ]]; then
  copy_owned_file "$source_dir/editorial-kit.js" "$asset_dir/editorial-kit.js"
  copy_owned_file "$source_dir/editorial-kit.css" "$asset_dir/editorial-kit.css"
fi
copy_owned_file "$source_dir/scene-plan.schema.json" "$editorial_dir/scene-plan.schema.json"
copy_owned_file "$source_dir/registry-routing.json" "$editorial_dir/registry-routing.json"
copy_owned_file "$source_dir/validate-scene-plan.mjs" "$editorial_dir/validate-scene-plan.mjs"
copy_owned_file "$source_dir/narrative-map.schema.json" "$editorial_dir/narrative-map.schema.json"
copy_owned_file "$source_dir/validate-narrative-map.mjs" "$editorial_dir/validate-narrative-map.mjs"
copy_owned_file "$source_dir/intent-contract.schema.json" "$editorial_dir/intent-contract.schema.json"
copy_owned_file "$source_dir/validate-intent-contract.mjs" "$editorial_dir/validate-intent-contract.mjs"
copy_owned_file "$source_dir/quality-plan.schema.json" "$quality_dir/quality-plan.schema.json"
copy_owned_file "$source_dir/validate-quality-plan.mjs" "$quality_dir/validate-quality-plan.mjs"
copy_owned_file "$source_dir/change-contract.schema.json" "$quality_dir/change-contract.schema.json"
copy_owned_file "$source_dir/validate-change-contract.mjs" "$quality_dir/validate-change-contract.mjs"
copy_owned_file "$source_dir/verify-change-target.mjs" "$quality_dir/verify-change-target.mjs"
copy_owned_file "$source_dir/review-plan.schema.json" "$quality_dir/review-plan.schema.json"
copy_owned_file "$source_dir/validate-review-plan.mjs" "$quality_dir/validate-review-plan.mjs"
copy_owned_file "$source_dir/coverage-matrix.schema.json" "$quality_dir/coverage-matrix.schema.json"
copy_owned_file "$source_dir/validate-coverage-matrix.mjs" "$quality_dir/validate-coverage-matrix.mjs"
copy_owned_file "$source_dir/temporal-audit.schema.json" "$quality_dir/temporal-audit.schema.json"
copy_owned_file "$source_dir/validate-temporal-audit.mjs" "$quality_dir/validate-temporal-audit.mjs"
copy_owned_file "$source_dir/transform-map.schema.json" "$quality_dir/transform-map.schema.json"
copy_owned_file "$source_dir/validate-transform-map.mjs" "$quality_dir/validate-transform-map.mjs"

copy_owned_file "$source_dir/scene-plan.example.json" "$editorial_dir/scene-plan.example.json"
copy_owned_file "$source_dir/narrative-map.example.json" "$editorial_dir/narrative-map.example.json"
copy_owned_file "$source_dir/intent-contract.example.json" "$editorial_dir/intent-contract.example.json"
copy_owned_file "$source_dir/quality-plan.example.json" "$quality_dir/quality-plan.example.json"
copy_owned_file "$source_dir/change-contract.example.json" "$quality_dir/change-contract.example.json"
copy_owned_file "$source_dir/review-plan.example.json" "$quality_dir/review-plan.example.json"
copy_owned_file "$source_dir/coverage-matrix.example.json" "$quality_dir/coverage-matrix.example.json"
copy_owned_file "$source_dir/temporal-audit.example.json" "$quality_dir/temporal-audit.example.json"
copy_owned_file "$source_dir/transform-map.example.json" "$quality_dir/transform-map.example.json"

for template in STYLE FACTCHECK CREDITS EVALUACION-CALIDAD; do
  target="$quality_dir/$template.template.md"
  if [[ ! -e "$target" ]]; then
    install -m 0644 "$source_dir/quality/$template.template.md" "$target"
    echo "INSTALLED $target"
  else
    echo "PRESERVED $target"
  fi
done

if [[ "$contracts_only" -ne 1 ]]; then
  echo
  echo "Add to the composition head:"
  echo '  <link rel="stylesheet" href="./assets/hf-editorial-kit/editorial-kit.css">'
  echo '  <script src="./assets/hf-editorial-kit/editorial-kit.js"></script>'
fi
echo
echo "Validate a scene plan with:"
echo "  node editorial/validate-scene-plan.mjs editorial/scene-plan.example.json"
echo
echo "For a multi-scene explanatory script, map and validate its pedagogical continuity with:"
echo "  cp editorial/narrative-map.example.json editorial/narrative-map.json"
echo "  node editorial/validate-narrative-map.mjs editorial/narrative-map.json"
echo
echo "Before material work, create and confirm the phase-zero intent contract:"
echo "  cp editorial/intent-contract.example.json editorial/intent-contract.json"
echo "  node editorial/validate-intent-contract.mjs editorial/intent-contract.json --require-confirmed"
echo
echo "Create and validate the quality plan with:"
echo "  cp editorial/quality/quality-plan.example.json editorial/quality/quality-plan.json"
echo "  node editorial/quality/validate-quality-plan.mjs editorial/quality/quality-plan.json"
echo
echo "For a user-provided plan or multi-change request, create and validate the binding change contract:"
echo "  cp editorial/quality/change-contract.example.json editorial/quality/change-contract.json"
echo "  node editorial/quality/validate-change-contract.mjs editorial/quality/change-contract.json"
echo "  node editorial/quality/verify-change-target.mjs editorial/quality/change-contract.json --workspace <workspace-resuelto> --write editorial/quality/target-verification.json"
echo
echo "For a bounded change or production, create and validate the independent review plan:"
echo "  cp editorial/quality/review-plan.example.json editorial/quality/review-plan.json"
echo "  node editorial/quality/validate-review-plan.mjs editorial/quality/review-plan.json --stage pre-edit"
echo "  node editorial/quality/validate-review-plan.mjs editorial/quality/review-plan.json --stage close --require-approved"
echo
echo "For a multi-scene production, validate requirement and time coverage with:"
echo "  cp editorial/quality/coverage-matrix.example.json editorial/quality/coverage-matrix.json"
echo "  node editorial/quality/validate-coverage-matrix.mjs editorial/quality/coverage-matrix.json editorial/quality/change-contract.json"
echo "  cp editorial/quality/temporal-audit.example.json editorial/quality/temporal-audit.json"
echo "  node editorial/quality/validate-temporal-audit.mjs editorial/quality/temporal-audit.json"
echo
echo "For an aggressive visual overhaul, plan and gate the pilot before scene fan-out:"
echo "  cp editorial/quality/transform-map.example.json editorial/quality/transform-map.json"
echo "  node editorial/quality/validate-transform-map.mjs editorial/quality/transform-map.json --stage plan"
echo "  node editorial/quality/validate-transform-map.mjs editorial/quality/transform-map.json --stage fanout"
echo "  node editorial/quality/validate-transform-map.mjs editorial/quality/transform-map.json --stage close"
