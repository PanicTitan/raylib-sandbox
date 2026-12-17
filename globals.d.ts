// Ambient declarations for the editor's type checker (see jsconfig.json). No runtime effect.

/** Ace editor, loaded from a <script> tag in index.html. */
declare const ace: any;

interface Window {
    /** Emscripten module factory exported by sandbox.js (-sMODULARIZE, -sEXPORT_NAME). */
    createSandboxModule: (overrides?: object) => Promise<any>;
}

// Script lifecycle hooks the sandbox puts on globalThis (set by transformRaylibCode / the user's script).
declare var draw: any;
declare var update: any;
declare var cleanup: any;
