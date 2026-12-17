#!/usr/bin/env bash
# Native (non-browser) memory-safety test for the generated bindings.
#
# Builds raylib with its headless software-renderer platform (PLATFORM_MEMORY)
# plus AddressSanitizer, includes bindings.cpp with a tiny mock of embind that
# records every bound function, then drives the same call sequences a user
# script would (create -> in-place edit -> Unload* -> ResetSandboxResources).
# Any double free / use-after-free is reported by ASan and fails the run.
#
# Needs: g++ (C++17), gcc, libasan.  No Emscripten required.
# Run from the project root:   bash tests/native/run.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
OUT="$ROOT/tests/native/_build"
mkdir -p "$OUT"
cd "$ROOT"

# bindings.cpp is generated (the CMake build does the same into build/generated/)
mkdir -p "$OUT/generated"
node generate_bindings.js "$ROOT/deps/raylib/tools/rlparser/output/raylib_api.json" "$OUT/generated/bindings.cpp" "$OUT/generated/api_catalog.json" > /dev/null

RL="$ROOT/deps/raylib/src"
CFLAGS="-g -O0 -fsanitize=address -DPLATFORM_MEMORY -DGRAPHICS_API_OPENGL_SOFTWARE -D_DEFAULT_SOURCE -I$RL"
for f in rcore rshapes rtextures rtext rmodels raudio; do
  [ -f "$OUT/$f.o" ] || gcc -c -w $CFLAGS "$RL/$f.c" -o "$OUT/$f.o" &
done
wait

g++ -std=c++17 -g -O0 -fsanitize=address -w \
    -DPLATFORM_MEMORY -DGRAPHICS_API_OPENGL_SOFTWARE \
    -I"$ROOT/tests/native/mock" -I"$OUT/generated" -I"$ROOT" -I"$RL" -I"$ROOT/deps/raygui/src" \
    tests/native/test.cpp "$OUT"/*.o -o "$OUT/test" -lm -lpthread -ldl

export ASAN_OPTIONS=detect_leaks=0
for sc in image_inplace_unload image_inplace_leak model_mesh anims shader_font sound_alias; do
  echo "--- $sc"
  "$OUT/test" "$sc" 2> >(grep -v "^ALSA lib" >&2)
done
echo "ALL NATIVE TESTS PASSED"
