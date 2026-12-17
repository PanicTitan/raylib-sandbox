# Raylib Web Sandbox - Proof of Concept

Edit and run raylib in the browser. Real raylib (+ raymath + raygui) is compiled to WebAssembly with
Emscripten and exposed to JavaScript through Embind, so scripts call native code directly: no backend
server, no install, no JS re-implementation of raylib.

<p align="center">
  <img src="raylib-sandbox-showcase.gif" alt="Raylib Web Sandbox demo" width="720" />
</p>

```js
function main() {
    InitWindow(800, 450, "hello");
    while (!WindowShouldClose()) {          // runs once per frame
        BeginDrawing();
            ClearBackground(RAYWHITE);
            DrawText("Hello raylib!", 190, 200, 20, MAROON);
        EndDrawing();
    }
    CloseWindow();                          // runs when the script is stopped
}
```

## Build and run

Needs [Emscripten](https://emscripten.org/docs/getting_started/downloads.html) (emsdk, a recent version — includes Node.js),
CMake 3.16+, and a static web server. Make sure submodules are initialized (`git clone --recursive` or
`git submodule update --init`).

```bash
emcmake cmake -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build                         # also copies the web files into build/
python3 -m http.server 8080 --directory build
```

Open http://localhost:8080. Ctrl/Cmd+Enter runs the script, **Reset State** boots a fresh WASM instance.

## Writing scripts

Two styles work; use whichever you like.

| raylib-C style | Lifecycle hooks style |
| --- | --- |
| `function main() { ...; while (!WindowShouldClose()) { ... } }` | `function setup() { ... }`, `function update(dt) { ... }`, `function draw() { ... }` |

- Uses raylib's standard PascalCase API (`InitWindow`, `DrawText`, ...).
- Structs are plain objects: `{ x: 10, y: 20 }`, `{ r: 255, g: 0, b: 0, a: 255 }`; colors (`RED`, `RAYWHITE`...) are predefined.
- Out-pointer wrappers return the updated value or an object (e.g., `camera = UpdateCamera(camera, CAMERA_ORBITAL)`);
  in-place handle functions (`Image*`, `Wave*`, `Mesh*`, `Model*`) mutate the handle directly.
- Raygui controls with pointer parameters return `{ result, <paramName> }` (omitting `result` for `void` controls);
  controls without pointer parameters return their normal value directly.
- Arrays come back as JS arrays (`LoadModelAnimations`, `LoadDirectoryFiles`...).
- Resources are freed automatically on every re-run, so a missing `UnloadTexture()` is harmless.
- A loop that runs longer than 3 s without finishing a frame is aborted ("Infinite loop?"); see `LOOP_LIMIT_MS` in `main.js`.

## Project layout

| File | What it is |
| --- | --- |
| `index.html`, `style.css` | Page layout (editor, toolbar, console, canvas). Ace is loaded from a CDN. |
| `main.js` | Browser controller: engine lifecycle, the API scope scripts see, editor, script runner, loop guard. Organized in numbered sections. |
| `examples.js` | The examples in the dropdown (data only). Add one object to add an example. |
| `generate_bindings.js` | Run by CMake: generates `bindings.cpp` (Embind glue, ~830 functions, ~660 constants) and `api_catalog.json` (autocomplete) **into the build directory**, from raylib's own `deps/raylib/tools/rlparser/output/raylib_api.json` (override with `-DRAYLIB_API_JSON=<path>`) and the `raymath.h` / `raygui.h` headers. |
| `globals.d.ts`, `jsconfig.json` | Editor-only: type declarations for `ace` / `createSandboxModule` so the JSDoc type check (VS Code) stays quiet. Not served, no runtime effect. |
| `sandbox_runtime.hpp` | Hand-written C++ behind the bindings: handle registry (frees each resource exactly once), safe window wrappers, runtime lifecycle. |
| `CMakeLists.txt` | Emscripten build; embeds `resources/` into the build output. |
| `resources/`, `deps/` | Sample assets; raylib and raygui sources (git submodules). |
| `tests/` | Native memory-safety test (AddressSanitizer) and script-preparation unit tests. |

## Updating raylib

```bash
# 1. update deps/raylib (its tools/rlparser/output/raylib_api.json ships with it; re-run rlparser if it is stale)
# 2. rebuild (see above): CMake regenerates the glue automatically (uses Node.js)
```

How a function is bound is explained at the top of `generate_bindings.js` (skip / override / unloader /
custom / generic). Anything raylib-specific that needs hand-written C++ goes in `sandbox_runtime.hpp`.

## Tests

```bash
node tests/script.test.js        # loop split, loop guard, syntax diagnostics, every bundled example
bash tests/native/run.sh         # bindings + registry under AddressSanitizer (no Emscripten needed)
```

The native test builds raylib with its headless software-renderer platform, then replays what a script
does (create, edit in place, unload, reset) and fails on any double free or use-after-free.

## Limitations

- **JavaScript, not C.** Raw C pasted from raylib examples won't run as-is (`const`/`let`, no `10.0f`, struct literals instead of `(Vector2){...}`).
- **Not every function is bound.** Raw memory APIs, audio stream processors, and file/trace callbacks are skipped (`SKIPPED_FUNCTIONS` in the generator), along with functions using unhandled raw pointers or variadics (`...` / `va_list`). `rlgl.h` is not bound.
- **Scripts run on the page's main thread.** The loop guard only covers braced `for`/`while`/`do` loops; recursion or a brace-less loop can still freeze the tab. Scripts are evaluated with `new Function` in the page's origin: fine for a playground, but move the editor into a sandboxed `<iframe>` before adding share-links.
- **WebGL 1 / GLES2 only**, 800x450 default canvas (styled to 16:9, max 800px wide).
- The Ace editor comes from a CDN (vendor it next to `index.html` for a fully self-hosted build).