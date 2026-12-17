//----------------------------------------------------------------------------------
// main.js - browser controller for the raylib WebAssembly sandbox
//----------------------------------------------------------------------------------

/**
 * @typedef {{ r: number, g: number, b: number, a: number }} Color
 * @typedef {{ x: number, y: number }} Vector2
 * @typedef {{ x: number, y: number, z: number }} Vector3
 * @typedef {{ __handle: number }} Handle
 * @typedef {Object<string, any>} RaylibScope
 * @typedef {{ [name: string]: any, InitRuntime: () => boolean, DisposeRuntime: () => boolean, ResetSandboxResources: () => void }} SandboxModule
 * @typedef {'info' | 'warn' | 'error' | 'system'} LogType
 * @typedef {{ type: string, row: number, column?: number, text: string }} AceAnnotation
 * @typedef {{ row: number, col: number, text: string }} ScriptError
 * @typedef {{ row: number, col: number, line: number, snippet: string, message: string }} SyntaxIssue
 * @typedef {{ caption: string, value?: string, snippet?: string, meta: string, docHTML?: string, name?: string, score: number }} Completion
 */

//----------------------------------------------------------------------------------
// 1. Global state
//----------------------------------------------------------------------------------
/** @param {string} id @returns {HTMLElement} */
const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));
/** @type {HTMLCanvasElement} */
const canvasEl = /** @type {HTMLCanvasElement} */ ($('canvas'));

/** @type {SandboxModule} */
let Module = /** @type {any} */ (null);
/** @type {RaylibScope} */
let raylibScope = {};
/** @type {boolean} */
let wasmCrashed = false;
/** @type {number} */
let engineGeneration = 0;               // bumped per engine so stale callbacks are ignored
/** @type {number | null} */
let animationFrameId = null;
/** @type {boolean} */
let isCursorDisabledRequested = false;  // DisableCursor() defers pointer lock until canvas click
/** @type {number} */
let lightsCount = 0;                    // CreateLight() slot counter, reset on every run
/** @type {Object<string, [string, string]>} */
let apiCatalog = {};

/** @type {number} */
const LOOP_LIMIT_MS = 3000;

/** @type {Object<string, Color>} */
const RAYLIB_COLORS = {
    LIGHTGRAY: { r: 200, g: 200, b: 200, a: 255 }, GRAY: { r: 130, g: 130, b: 130, a: 255 },
    DARKGRAY: { r: 80, g: 80, b: 80, a: 255 },     YELLOW: { r: 253, g: 249, b: 0, a: 255 },
    GOLD: { r: 255, g: 203, b: 0, a: 255 },        ORANGE: { r: 255, g: 161, b: 0, a: 255 },
    PINK: { r: 255, g: 109, b: 194, a: 255 },      RED: { r: 230, g: 41, b: 55, a: 255 },
    MAROON: { r: 190, g: 33, b: 55, a: 255 },      GREEN: { r: 0, g: 228, b: 48, a: 255 },
    LIME: { r: 0, g: 158, b: 47, a: 255 },         DARKGREEN: { r: 0, g: 117, b: 44, a: 255 },
    SKYBLUE: { r: 102, g: 191, b: 255, a: 255 },   BLUE: { r: 0, g: 121, b: 241, a: 255 },
    DARKBLUE: { r: 0, g: 82, b: 172, a: 255 },     PURPLE: { r: 200, g: 122, b: 255, a: 255 },
    VIOLET: { r: 135, g: 60, b: 190, a: 255 },     DARKPURPLE: { r: 112, g: 31, b: 126, a: 255 },
    BEIGE: { r: 211, g: 176, b: 131, a: 255 },     BROWN: { r: 127, g: 106, b: 79, a: 255 },
    DARKBROWN: { r: 76, g: 63, b: 47, a: 255 },    WHITE: { r: 255, g: 255, b: 255, a: 255 },
    BLACK: { r: 0, g: 0, b: 0, a: 255 },           BLANK: { r: 0, g: 0, b: 0, a: 0 },
    MAGENTA: { r: 255, g: 0, b: 255, a: 255 },     RAYWHITE: { r: 245, g: 245, b: 245, a: 255 }
};

// Emscripten internals that must never leak into user scripts
/** @type {Set<string>} */
const BLOCKED_MODULE_KEYS = new Set([
    'then', 'calledRun', 'ready', 'asm', 'buffer', 'HEAP8', 'HEAP16', 'HEAP32', 'HEAPU8', 'HEAPU16',
    'HEAPU32', 'HEAPF32', 'HEAPF64', 'canvas', 'print', 'printErr', 'onRuntimeInitialized', 'arguments',
    'thisProgram', 'quit', 'preRun', 'postRun', 'window', 'document', 'location', 'top', 'parent',
    'self', 'frames', 'length', 'name', 'status', 'origin', 'closed', 'opener'
]);

//----------------------------------------------------------------------------------
// 2. Input isolation: keep editor typing out of Emscripten's window key listeners
//----------------------------------------------------------------------------------
/** @type {(type: string, listener: any, options?: boolean | AddEventListenerOptions) => void} */
const addWindowListener = window.addEventListener.bind(window);
/** @type {(type: string, listener: any, options?: boolean | EventListenerOptions) => void} */
const removeWindowListener = window.removeEventListener.bind(window);
/** @type {WeakMap<Function, (event: KeyboardEvent) => any>} */
const wrappedKeyListeners = new WeakMap();

/**
 * @param {string} type
 * @param {any} listener
 * @param {boolean | AddEventListenerOptions} [options]
 */
// @ts-ignore - deliberately wraps window.addEventListener
window.addEventListener = function (type, listener, options) {
    if (typeof listener === 'function' && ['keydown', 'keyup', 'keypress'].includes(type)) {
        /** @this {any} @param {KeyboardEvent} event */
        const wrapped = function (event) {
            const pane = $('editor-pane');
            const fromEditor = pane && (pane.contains(/** @type {Node} */ (event.target)) || pane.contains(document.activeElement));
            const isRunShortcut = (event.ctrlKey || event.metaKey) && event.key === 'Enter';
            if (fromEditor && !isRunShortcut) return;
            return listener.call(this, event);
        };
        wrappedKeyListeners.set(listener, wrapped);
        return addWindowListener(type, wrapped, options);
    }
    return addWindowListener(type, listener, options);
};

/**
 * @param {string} type
 * @param {any} listener
 * @param {boolean | EventListenerOptions} [options]
 */
// @ts-ignore - see addEventListener above
window.removeEventListener = function (type, listener, options) {
    return removeWindowListener(type, wrappedKeyListeners.get(listener) || listener, options);
};

//----------------------------------------------------------------------------------
// 3. Console and status bar
//----------------------------------------------------------------------------------
/** @type {RegExp} */
const RAYLIB_LOG_RE = /^(INFO|WARNING|ERROR|GL|SYSTEM|AUDIO|TEXTURE|FONT|SHADER|RLGL|DISPLAY|PLATFORM):|raylib/i;

/**
 * @param {string} text
 * @param {LogType} [type]
 * @param {boolean} [isRaylibLog]
 */
function appendLog(text, type = 'info', isRaylibLog = false) {
    const el = document.createElement('div');
    const keep = isRaylibLog || type === 'system' || RAYLIB_LOG_RE.test(text);
    el.className = `log-line ${type}` + (keep ? ' raylib-log' : '');
    el.textContent = `[${new Date().toLocaleTimeString()}] ${text}`;
    const box = $('console-logs');
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
}

/** @param {boolean} [preserveRaylib] */
function clearConsole(preserveRaylib = false) {
    const box = $('console-logs');
    if (preserveRaylib) box.querySelectorAll('.log-line:not(.raylib-log)').forEach(el => el.remove());
    else box.innerHTML = '';
}

/**
 * @param {string} text
 * @param {'ok' | 'error' | ''} [cls]
 */
function setStatus(text, cls = '') {
    const el = $('status');
    el.textContent = text;
    el.className = cls;
}

window.addEventListener('error', (e) => appendLog('Page error: ' + (e.message || e), 'error'));
window.addEventListener('unhandledrejection', (e) => {
    appendLog('Unhandled promise rejection: ' + (e.reason && e.reason.message ? e.reason.message : e.reason), 'error');
});
canvasEl.addEventListener('webglcontextlost', (e) => {
    appendLog('WebGL context lost. Click Reset to start a new engine instance.', 'error');
    e.preventDefault();
});

//----------------------------------------------------------------------------------
// 4. Raylib scope: the API a script sees
//----------------------------------------------------------------------------------
/** @returns {void} */
function updateMouseScale() {
    if (!Module || typeof Module.SetMouseScale !== 'function') return;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) Module.SetMouseScale(canvasEl.width / rect.width, canvasEl.height / rect.height);
}

/**
 * @template T
 * @param {{ size: () => number, get: (i: number) => T } | null | undefined} vec
 * @returns {T[]}
 */
function vecToArray(vec) {
    const arr = [];
    if (vec && typeof vec.size === 'function') for (let i = 0; i < vec.size(); i++) arr.push(vec.get(i));
    return arr;
}

/** @param {any} v @returns {v is Handle} */
const hasHandle = (v) => !!v && typeof v.__handle === 'number';

/**
 * Proxies let JS mutate C-side Shader.locs[] and Model.materials[].maps[] handles naturally.
 * @param {any} obj
 * @param {'Shader' | 'Model'} typeName
 * @returns {any}
 */
function createLiveStructProxy(obj, typeName) {
    if (!hasHandle(obj)) return obj;

    if (typeName === 'Shader') {
        const locs = new Proxy(/** @type {any[]} */ ([]), {
            get: (_, i) => (typeof i === 'symbol' || isNaN(Number(i))) ? Reflect.get(_, i) : Module._get_Shader_locs(obj, Number(i)),
            set: (_, i, v) => { Module._set_Shader_locs(obj, Number(i), Number(v)); return true; }
        });
        return new Proxy(obj, { get: (t, prop) => prop === 'locs' ? locs : Reflect.get(t, prop) });
    }

    if (typeName === 'Model') {
        /** @param {number} i */
        const material = (i) => ({
            _model: obj, _index: i,
            /** @param {any} s */
            set shader(s) { Module._set_Model_materials_shader(obj, i, s); },
            maps: new Proxy(/** @type {any[]} */ ([]), {
                get: (_, j) => (typeof j === 'symbol' || isNaN(Number(j))) ? Reflect.get(_, j) : ({
                    /** @param {any} c */
                    set color(c) { Module._set_Model_materials_maps_color(obj, i, Number(j), c); },
                    /** @param {any} v */
                    set value(v) { Module._set_Model_materials_maps_value(obj, i, Number(j), Number(v)); },
                    /** @param {any} t */
                    set texture(t) { Module._set_Model_materials_maps_texture(obj, i, Number(j), t); }
                })
            })
        });
        const materials = new Proxy(/** @type {any[]} */ ([]), {
            get: (_, i) => (typeof i === 'symbol' || isNaN(Number(i))) ? Reflect.get(_, i) : material(Number(i))
        });
        return new Proxy(obj, { get: (t, prop) => prop === 'materials' ? materials : Reflect.get(t, prop) });
    }

    return obj;
}

/** @returns {void} */
function buildRaylibScope() {
    raylibScope = { ...RAYLIB_COLORS };
    exposeModule();
    addLoaders();
    addCursorControl();
    addHandleGuards();
    addTextAndMouse();
    addShaderHelpers();
    addLights();
}

/** @returns {void} */
function exposeModule() {
    for (const key of Object.keys(Module)) {
        if (BLOCKED_MODULE_KEYS.has(key) || key.startsWith('_') || key.startsWith('dynCall') || key.startsWith('emval')) continue;
        const val = Module[key];
        if (['function', 'object', 'number'].includes(typeof val)) raylibScope[key] = val;
    }
}

/**
 * @param {string} path
 * @param {string} what
 * @returns {void}
 */
function warnIfMissing(path, what) {
    if (path && typeof Module.FileExists === 'function' && !Module.FileExists(path)) {
        appendLog(`${what} file not found: "${path}". Verify file exists in resources/ and re-run build.`, 'warn');
    }
}

/** @returns {void} */
function addLoaders() {
    const s = raylibScope;
    /** @type {(vs: string, fs: string) => any} */
    s.LoadShader = (vs, fs) => { warnIfMissing(fs, 'Shader'); return createLiveStructProxy(Module.LoadShader(vs, fs), 'Shader'); };
    /** @type {(vs: string, fs: string) => any} */
    s.LoadShaderFromMemory = (vs, fs) => createLiveStructProxy(Module.LoadShaderFromMemory(vs, fs), 'Shader');
    /** @type {(path: string) => any} */
    s.LoadTexture = (path) => { warnIfMissing(path, 'Texture'); return Module.LoadTexture(path); };
    /** @type {(path: string) => any} */
    s.LoadModel = (path) => { warnIfMissing(path, 'Model'); return createLiveStructProxy(Module.LoadModel(path), 'Model'); };
    /** @type {(mesh: Handle) => any} */
    s.LoadModelFromMesh = (mesh) => createLiveStructProxy(Module.LoadModelFromMesh(mesh), 'Model');
    /** @type {(path: string) => any[]} */
    s.LoadModelAnimations = (path) => { warnIfMissing(path, 'Animation'); return vecToArray(Module.LoadModelAnimations(path)); };

    for (const name of ['LoadDirectoryFiles', 'LoadDirectoryFilesEx', 'LoadDroppedFiles', 'LoadRandomSequence',
                        'LoadImageColors', 'LoadImagePalette', 'LoadWaveSamples', 'LoadCodepoints', 'LoadTextLines']) {
        /** @param {...any} args */
        s[name] = (...args) => vecToArray(Module[name](...args));
    }
}

// Browsers require a user click on the canvas before locking the pointer.
/** @returns {void} */
function addCursorControl() {
    const s = raylibScope;
    /** @type {() => void} */
    s.DisableCursor = () => { isCursorDisabledRequested = true; };
    /** @type {() => void} */
    s.EnableCursor = () => {
        isCursorDisabledRequested = false;
        try { Module.EnableCursor(); } catch (e) { }
        if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { }
    };
    /** @type {() => boolean} */
    s.IsCursorHidden = () => document.pointerLockElement === canvasEl;
}

// Guard handle-taking calls against null/empty JS objects instead of trapping in WASM.
/** @returns {void} */
function addHandleGuards() {
    const handleArgs = {
        UpdateModelAnimation: [0, 1], DrawModel: [0], DrawModelEx: [0], DrawModelWires: [0],
        UnloadModel: [0], UnloadShader: [0]
    };
    for (const [name, indexes] of Object.entries(handleArgs)) {
        /** @param {...any} args */
        raylibScope[name] = (...args) => {
            if (indexes.every(i => hasHandle(args[i]))) return Module[name](...args);
        };
    }
}

/** @returns {void} */
function addTextAndMouse() {
    const s = raylibScope;

    /**
     * @param {any} format
     * @param {...any} args
     * @returns {string}
     */
    s.TextFormat = function (format, ...args) {
        if (typeof format !== 'string') return String(format ?? '');
        let next = 0;
        return format.replace(/%([0-9+\-# ]*)(\*|[0-9]+)?(?:\.([0-9]+|\*))?([%sdficoxXu])/g, (match, flags, width, precision, spec) => {
            if (spec === '%') return '%';
            if (next >= args.length) return match;
            const val = args[next++];
            const num = Number(val) || 0;
            switch (spec) {
                case 's': return String(val ?? '');
                case 'd': case 'i': return String(Math.trunc(num));
                case 'u': return String(num >>> 0);
                case 'x': return (num >>> 0).toString(16);
                case 'X': return (num >>> 0).toString(16).toUpperCase();
                case 'c': return typeof val === 'number' ? String.fromCharCode(val) : String(val).charAt(0);
                case 'f': return num.toFixed(precision !== undefined ? parseInt(precision, 10) : 6);
                default:  return String(val);
            }
        });
    };

    for (const name of ['GetMousePosition', 'GetMouseX', 'GetMouseY']) {
        /** @returns {any} */
        s[name] = () => { updateMouseScale(); return Module[name](); };
    }
}

/** @returns {void} */
function addShaderHelpers() {
    const s = raylibScope;
    /** @param {any} val @param {string} keys */
    const vec = (val, keys) => Array.isArray(val) ? Object.fromEntries([...keys].map((k, i) => [k, val[i]])) : val;

    /** @type {(shader: Handle, loc: number, val: number | number[] | Vector2 | Vector3 | boolean, type: number) => void} */
    s.SetShaderValue = (shader, loc, val, type) => {
        if (!hasHandle(shader)) return;
        switch (type) {
            case Module.SHADER_UNIFORM_FLOAT: return Module.SetShaderValueFloat(shader, loc, typeof val === 'number' ? val : /** @type {any} */ (val)[0]);
            case Module.SHADER_UNIFORM_VEC2:  return Module.SetShaderValueVec2(shader, loc, vec(val, 'xy'));
            case Module.SHADER_UNIFORM_VEC3:  return Module.SetShaderValueVec3(shader, loc, vec(val, 'xyz'));
            case Module.SHADER_UNIFORM_VEC4:  return Module.SetShaderValueVec4(shader, loc, vec(val, 'xyzw'));
            case Module.SHADER_UNIFORM_INT:   return Module.SetShaderValueInt(shader, loc, typeof val === 'number' ? val : (Array.isArray(val) ? val[0] : (val ? 1 : 0)));
        }
    };

    // Supports both material proxy (model.materials[i]) and SetMaterialTexture(model, index, mapType, tex)
    /** @type {(matOrModel: any, a: number, b: any, c?: any) => void} */
    s.SetMaterialTexture = (matOrModel, a, b, c) => {
        if (matOrModel && hasHandle(matOrModel._model)) Module.SetModelMaterialTexture(matOrModel._model, matOrModel._index, a, b);
        else if (hasHandle(matOrModel)) Module.SetModelMaterialTexture(matOrModel, a, b, c);
    };
}

// rlights.h-style helpers used by the lighting examples
/** @returns {void} */
function addLights() {
    const s = raylibScope;
    s.MAX_LIGHTS = 4;
    s.LIGHT_DIRECTIONAL = 0;
    s.LIGHT_POINT = 1;

    /** @type {(type: number, position: Vector3, target: Vector3, color: Color, shader: Handle) => (Object<string, any> | null)} */
    s.CreateLight = (type, position, target, color, shader) => {
        if (!hasHandle(shader) || lightsCount >= s.MAX_LIGHTS) return null;
        /** @param {string} field */
        const loc = (field) => Module.GetShaderLocation(shader, `lights[${lightsCount}].${field}`);
        const light = {
            enabled: true, type, position, target, color,
            enabledLoc: loc('enabled'), typeLoc: loc('type'), posLoc: loc('position'),
            targetLoc: loc('target'), colorLoc: loc('color')
        };
        s.UpdateLightValues(shader, light);
        lightsCount++;
        return light;
    };

    /** @type {(shader: Handle, light: Object<string, any> | null) => void} */
    s.UpdateLightValues = (shader, light) => {
        if (!hasHandle(shader) || !light) return;
        Module.SetShaderValueInt(shader, light.enabledLoc, light.enabled ? 1 : 0);
        Module.SetShaderValueInt(shader, light.typeLoc, light.type);
        Module.SetShaderValueVec3(shader, light.posLoc, light.position);
        Module.SetShaderValueVec3(shader, light.targetLoc, light.target);
        Module.SetShaderValueVec4(shader, light.colorLoc, {
            x: light.color.r / 255, y: light.color.g / 255, z: light.color.b / 255, w: light.color.a / 255
        });
    };
}

//----------------------------------------------------------------------------------
// 5. Engine lifecycle (-sMODULARIZE=1: fresh WASM heap + GL context on Reset)
//----------------------------------------------------------------------------------
/** @returns {void} */
function destroyEngine() {
    stopFrameLoop();
    runPendingCleanup();
    releasePointerLock();
    if (Module && !wasmCrashed && typeof Module.DisposeRuntime === 'function') {
        try { Module.DisposeRuntime(); } catch (e) { }
    }
    Module = /** @type {any} */ (null);
    wasmCrashed = false;
    raylibScope = {};
}

/** @returns {Promise<void>} */
function initEngine() {
    const myGeneration = ++engineGeneration;

    if (typeof window.createSandboxModule !== 'function') {
        setStatus('Failed to load sandbox.js - compile build first', 'error');
        appendLog('createSandboxModule() is not defined - sandbox.js did not load or was not built.', 'error');
        return Promise.resolve();
    }
    setStatus('Loading WASM...', '');

    const config = {
        /** @param {string} text */
        print: (text) => appendLog(text, text.startsWith('WARNING:') ? 'warn' : text.startsWith('ERROR:') ? 'error' : 'info', true),
        /** @param {string} text */
        printErr: (text) => appendLog(text, 'error', true),
        canvas: canvasEl,
        /** @param {any} what */
        onAbort: (what) => {
            if (myGeneration !== engineGeneration) return;
            wasmCrashed = true;
            stopFrameLoop();
            setStatus('Runtime crashed - click Reset', 'error');
            appendLog('WASM runtime aborted: ' + what + '. Click Reset to start a new engine instance.', 'error');
        }
    };

    return window.createSandboxModule(config).then((mod) => {
        if (myGeneration !== engineGeneration) return;
        Module = mod;
        if (typeof Module.InitRuntime === 'function' && !Module.InitRuntime()) {
            setStatus('Failed to start runtime', 'error');
            appendLog('InitRuntime() failed - the sandbox cannot start. Try Reset again.', 'error');
            return;
        }
        setStatus('Ready', 'ok');
        appendLog('Raylib WebAssembly runtime initialized via Embind.', 'system', true);
        buildRaylibScope();
        loadDynamicCompletions();
        executeScript(false);
    }).catch((err) => {
        if (myGeneration !== engineGeneration) return;
        setStatus('Failed to start runtime', 'error');
        appendLog('Engine init failed: ' + (err && err.message ? err.message : err), 'error');
    });
}

window.addEventListener('beforeunload', () => {
    if (Module && !wasmCrashed && typeof Module.DisposeRuntime === 'function') {
        try { Module.DisposeRuntime(); } catch (e) { }
    }
});

//----------------------------------------------------------------------------------
// 6. Editor (Ace) and autocompletion
//----------------------------------------------------------------------------------
/** @type {string} */
const ACE_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/ace/1.36.2';

// Ace's JS worker can't load cross-origin directly; proxy it through a same-origin Blob.
try {
    const blob = new Blob([`importScripts('${ACE_CDN}/worker-javascript.js');`], { type: 'application/javascript' });
    ace.config.setModuleUrl('ace/mode/javascript_worker', URL.createObjectURL(blob));
} catch (e) {
    ace.config.set('workerPath', ACE_CDN);
}

/** @type {any} */
const editor = ace.edit('editor');
editor.setTheme('ace/theme/tomorrow_night_eighties');
editor.session.setMode('ace/mode/javascript');
editor.setOptions({
    enableBasicAutocompletion: true, enableLiveAutocompletion: true, enableSnippets: true,
    tabSize: 4, useSoftTabs: true, showPrintMargin: false, fontSize: '14px', useWorker: true
});

editor.session.on('changeAnnotation', () => {
    const err = (/** @type {AceAnnotation[]} */ (editor.session.getAnnotations()) || []).find(a => a.type === 'error');
    const runBtn = $('run-btn');
    if (err) {
        setStatus(`Syntax error on line ${err.row + 1}: ${err.text}`, 'error');
        runBtn.title = `Cannot run: Syntax error on line ${err.row + 1} (${err.text})`;
        runBtn.classList.add('has-syntax-error');
    } else {
        if (($('status').textContent || '').startsWith('Syntax error')) setStatus('Ready', 'ok');
        runBtn.title = 'Run script (Ctrl+Enter)';
        runBtn.classList.remove('has-syntax-error');
    }
});

/** @type {Completion[]} */
const STRUCT_SNIPPETS = [
    { caption: "Vector2(x, y)", snippet: "{ x: ${1:0}, y: ${2:0} }", meta: "Struct: Vector2", name: "Vector2", score: 1100 },
    { caption: "Vector3(x, y, z)", snippet: "{ x: ${1:0}, y: ${2:0}, z: ${3:0} }", meta: "Struct: Vector3", name: "Vector3", score: 1100 },
    { caption: "Vector4(x, y, z, w)", snippet: "{ x: ${1:0}, y: ${2:0}, z: ${3:0}, w: ${4:0} }", meta: "Struct: Vector4", name: "Vector4", score: 1100 },
    { caption: "Rectangle(x, y, width, height)", snippet: "{ x: ${1:0}, y: ${2:0}, width: ${3:100}, height: ${4:50} }", meta: "Struct: Rectangle", name: "Rectangle", score: 1100 },
    { caption: "Color(r, g, b, a)", snippet: "{ r: ${1:255}, g: ${2:255}, b: ${3:255}, a: ${4:255} }", meta: "Struct: Color", name: "Color", score: 1100 },
    { caption: "Camera2D", snippet: "{\n  offset: { x: ${1:screenWidth / 2}, y: ${2:screenHeight / 2} },\n  target: { x: ${3:0}, y: ${4:0} },\n  rotation: ${5:0.0},\n  zoom: ${6:1.0}\n}", meta: "Struct: Camera2D", name: "Camera2D", score: 1100 },
    { caption: "Camera3D", snippet: "{\n  position: { x: ${1:0.0}, y: ${2:10.0}, z: ${3:10.0} },\n  target: { x: ${4:0.0}, y: ${5:0.0}, z: ${6:0.0} },\n  up: { x: ${7:0.0}, y: ${8:1.0}, z: ${9:0.0} },\n  fovy: ${10:45.0},\n  projection: CAMERA_PERSPECTIVE\n}", meta: "Struct: Camera3D", name: "Camera3D", score: 1100 },
    { caption: "Ray", snippet: "{ position: ${1:pos}, direction: ${2:dir} }", meta: "Struct: Ray", name: "Ray", score: 1100 },
    { caption: "BoundingBox", snippet: "{ min: ${1:{ x: 0, y: 0, z: 0 }}, max: ${2:{ x: 1, y: 1, z: 1 }} }", meta: "Struct: BoundingBox", name: "BoundingBox", score: 1100 }
];

/** @type {Completion[]} */
let dynamicCompletions = [];

fetch('api_catalog.json')
    .then(r => r.json())
    .then(catalog => { apiCatalog = catalog; if (Module) loadDynamicCompletions(); })
    .catch(() => { });

/** @returns {void} */
function loadDynamicCompletions() {
    /** @type {Completion[]} */
    const items = [];
    /** @type {Set<string>} */
    const seen = new Set();

    for (const [name, [params, doc]] of Object.entries(apiCatalog)) {
        seen.add(name);
        const group = name.startsWith('Gui') ? 'Raygui' : doc.startsWith('raymath:') ? 'Raymath' : 'Raylib';
        const fields = params.split(',').map(p => p.trim()).filter(Boolean);
        items.push({
            caption: `${name}(${params})`, value: name,
            snippet: `${name}(${fields.map((p, i) => `\${${i + 1}:${p}}`).join(', ')})`,
            meta: group,
            docHTML: `<b>${name}</b><br/><small>${group}</small>` + (doc ? `<br/>${doc}` : ''),
            score: 1000
        });
    }

    items.push(...STRUCT_SNIPPETS);

    for (const [key, val] of Object.entries(raylibScope)) {
        if (key.startsWith('_') || seen.has(key)) continue;
        seen.add(key);
        if (typeof val === 'function') {
            const meta = key.startsWith('Gui') ? 'Raygui' : /^(Vector|Matrix)/.test(key) ? 'Raymath' : 'Raylib';
            items.push({ caption: `${key}()`, value: key, snippet: `${key}($1)`, meta, score: 900 });
        } else {
            const meta = RAYLIB_COLORS[key] ? 'Color' : key === key.toUpperCase() ? 'Constant' : 'Variable';
            items.push({ caption: key, value: key, meta, score: 800 });
        }
    }
    dynamicCompletions = items;
}

ace.require('ace/ext/language_tools').addCompleter({
    /** @param {any} editor @param {any} session @param {any} pos @param {string} prefix @param {(err: any, list: Completion[]) => void} callback */
    getCompletions: (editor, session, pos, prefix, callback) => callback(null, dynamicCompletions)
});

//----------------------------------------------------------------------------------
// 7. Script preparation: loop split, loop guard, syntax check
//----------------------------------------------------------------------------------
/** @type {RegExp} */
const INCLUDE_RE = /^\s*#include\s+["<][^">]+[">]\s*$/gm;
/** @type {RegExp} */
const MAIN_LOOP_HEADER_RE = /^\s*!?\s*WindowShouldClose\s*\(\s*\)\s*$/;
/** @type {RegExp} */
const MAIN_LOOP_RE = /while\s*\(\s*!?WindowShouldClose\s*\(\s*\)\s*\)\s*\{/;

/**
 * Blanks string/template/comment contents (preserving length and newlines) so brace scans aren't fooled.
 * @param {string} src
 * @returns {string}
 */
function maskNonCode(src) {
    const n = src.length;
    const out = src.split('');
    /** @param {number} from @param {number} to */
    const blank = (from, to) => { for (let k = from; k <= to && k < n; k++) if (out[k] !== '\n') out[k] = ' '; };

    /** @param {number} i @returns {number} */
    const skipQuoted = (i) => {
        for (let j = i + 1; j < n; j++) {
            if (src[j] === '\\') { j++; continue; }
            if (src[j] === src[i] || src[j] === '\n') return j;
        }
        return n - 1;
    };
    /** @param {number} i @returns {number} */
    const skipTemplate = (i) => {
        for (let j = i + 1; j < n; j++) {
            if (src[j] === '\\') { j++; continue; }
            if (src[j] === '`') return j;
            if (src[j] === '$' && src[j + 1] === '{') j = skipTemplateExpr(j + 1);
        }
        return n - 1;
    };
    /** @param {number} i @returns {number} */
    const skipTemplateExpr = (i) => {
        let depth = 0;
        for (let j = i; j < n; j++) {
            const c = src[j];
            if (c === '"' || c === "'") j = skipQuoted(j);
            else if (c === '`') j = skipTemplate(j);
            else if (c === '/' && src[j + 1] === '/') while (j < n && src[j] !== '\n') j++;
            else if (c === '/' && src[j + 1] === '*') { const e = src.indexOf('*/', j + 2); j = e < 0 ? n - 1 : e + 1; }
            else if (c === '{') depth++;
            else if (c === '}' && --depth === 0) return j;
        }
        return n - 1;
    };

    for (let i = 0; i < n; i++) {
        const c = src[i];
        if (c === '/' && src[i + 1] === '/') {
            let e = i; while (e < n && src[e] !== '\n') e++;
            blank(i, e - 1); i = e;
        } else if (c === '/' && src[i + 1] === '*') {
            const e = src.indexOf('*/', i + 2);
            const last = e < 0 ? n - 1 : e + 1;
            blank(i, last); i = last;
        } else if (c === '"' || c === "'") {
            const e = skipQuoted(i); blank(i + 1, e - 1); i = e;
        } else if (c === '`') {
            const e = skipTemplate(i); blank(i + 1, e - 1); i = e;
        }
    }
    return out.join('');
}

/**
 * Injects `__loopGuard();` into braced for/while/do loops (skipping the main WindowShouldClose loop).
 * @param {string} code
 * @returns {string}
 */
function guardLoops(code) {
    const masked = maskNonCode(code);
    /** @type {number[]} */
    const inserts = [];
    const re = /\b(?:for|while)\s*\(|\bdo\s*\{/g;
    let m;
    while ((m = re.exec(masked))) {
        const start = m.index + m[0].length;
        if (m[0].endsWith('{')) { inserts.push(start); continue; }
        let depth = 1, i = start;
        while (i < masked.length && depth > 0) depth += masked[i] === '(' ? 1 : masked[i] === ')' ? -1 : 0, i++;
        const body = masked.slice(i).match(/^\s*\{/);
        if (body && !MAIN_LOOP_HEADER_RE.test(masked.slice(start, i - 1))) inserts.push(i + body[0].length);
    }
    for (const at of inserts.sort((a, b) => b - a)) code = code.slice(0, at) + ' __loopGuard();' + code.slice(at);
    return code;
}

let loopDeadline = 0;
let loopTicks = 0;
/** @returns {void} */
function armLoopGuard() { loopDeadline = performance.now() + LOOP_LIMIT_MS; }
/** @throws {Error} @returns {void} */
function loopGuard() {
    if ((++loopTicks & 255) === 0 && performance.now() > loopDeadline) {
        throw new Error(`Infinite loop? A loop ran for more than ${LOOP_LIMIT_MS / 1000}s without finishing the frame.`);
    }
}

/**
 * Converts `while (!WindowShouldClose()) { ... } cleanup` into per-frame draw() and stop-time cleanup().
 * @param {string} code
 * @returns {string}
 */
function transformRaylibCode(code) {
    const masked = maskNonCode(code);
    const loop = masked.match(MAIN_LOOP_RE);
    if (!loop) return code;

    const open = /** @type {number} */ (loop.index) + loop[0].length - 1;
    let depth = 1, close = -1;
    for (let i = open + 1; i < masked.length && close < 0; i++) {
        if (masked[i] === '{') depth++;
        else if (masked[i] === '}' && --depth === 0) close = i;
    }
    if (close < 0) return code;

    const before = code.substring(0, loop.index);
    const body = code.substring(open, close + 1);
    const after = code.substring(close + 1);
    return `${before}\nglobalThis.draw = () => ${body};\nglobalThis.cleanup = () => { ${after} };`;
}

/**
 * @param {string} rawCode
 * @returns {string}
 */
function prepareScript(rawCode) {
    return transformRaylibCode(guardLoops(rawCode.replace(INCLUDE_RE, '')));
}

/**
 * Fallback syntax-error locator used when Ace's worker hasn't reported annotations yet.
 * @param {string} rawCode
 * @returns {SyntaxIssue | null}
 */
function findSyntaxError(rawCode) {
    const code = rawCode.replace(INCLUDE_RE, '// [stripped #include]');
    try { new Function(code); return null; } catch (err) {
        const lines = code.split('\n');
        /** @param {number} row @param {string} message @returns {SyntaxIssue} */
        const fail = (row, message) => ({ row, col: 0, line: row + 1, snippet: lines[row].trim(), message });

        const lineErrors = ['Invalid or unexpected token', 'Unexpected identifier', 'Unexpected number',
                            'Unexpected string', 'Invalid regular expression', 'missing ) after argument list'];
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (!line || line.startsWith('//') || line.startsWith('/*')) continue;
            try { new Function(line); } catch (/** @type {any} */ e) {
                if (lineErrors.some(t => (e.message || '').includes(t))) return fail(i, `${e.message} on line ${i + 1}`);
            }
        }

        const maskedLines = maskNonCode(code).split('\n');
        let braces = 0, parens = 0, brackets = 0;
        for (let i = 0; i < lines.length; i++) {
            for (const c of maskedLines[i]) {
                braces += Number(c === '{') - Number(c === '}');
                parens += Number(c === '(') - Number(c === ')');
                brackets += Number(c === '[') - Number(c === ']');
            }
            const closing = ']'.repeat(Math.max(0, brackets)) + ')'.repeat(Math.max(0, parens)) + '\n' + '}'.repeat(Math.max(0, braces));
            try { new Function(lines.slice(0, i + 1).join('\n') + closing); } catch (/** @type {any} */ e) {
                if (!(e.message || '').includes('Unexpected end of input')) return fail(i, `${e.message} on line ${i + 1}`);
            }
        }

        const rest = maskedLines.join('\n');
        /** @param {string} a @param {string} b @returns {number} */
        const open = (a, b) => rest.split(a).length - rest.split(b).length;
        let detail = /** @type {any} */ (err).message || String(err);
        if (open('{', '}') > 0) detail += ` (missing ${open('{', '}')} closing '}')`;
        else if (open('(', ')') > 0) detail += ` (missing ${open('(', ')')} closing ')')`;
        return fail(lines.length - 1, `${detail} near end of script`);
    }
}

//----------------------------------------------------------------------------------
// 8. Running a script
//----------------------------------------------------------------------------------
/** @returns {void} */
function stopFrameLoop() {
    if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
}

/** @returns {void} */
function releasePointerLock() {
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { }
}

/** @returns {void} */
function runPendingCleanup() {
    if (typeof globalThis.cleanup === 'function') try { globalThis.cleanup(); } catch (e) { }
    globalThis.cleanup = null;
}

/**
 * @param {string} msg
 * @param {string} [title]
 * @returns {void}
 */
function renderCanvasError(msg, title = 'Runtime Error:') {
    if (!Module) return;
    try {
        Module.SafeBeginDrawing ? Module.SafeBeginDrawing() : Module.BeginDrawing();
        Module.ClearBackground(RAYLIB_COLORS.DARKGRAY);
        const lines = String(msg).split('\n');
        const w = Module.GetScreenWidth ? Module.GetScreenWidth() : 800;
        Module.DrawRectangle(10, 10, w - 20, Math.max(80, 46 + lines.length * 20), { r: 220, g: 40, b: 40, a: 235 });
        Module.DrawRectangleLines(10, 10, w - 20, Math.max(80, 46 + lines.length * 20), { r: 255, g: 255, b: 255, a: 180 });
        Module.DrawText(title, 25, 20, 18, RAYLIB_COLORS.WHITE);
        lines.forEach((l, i) => Module.DrawText(l.substring(0, 95), 25, 46 + i * 20, 14, RAYLIB_COLORS.RAYWHITE));
        Module.SafeEndDrawing ? Module.SafeEndDrawing() : Module.EndDrawing();
    } catch (e) { }
}

/**
 * @param {any} err
 * @returns {{ row: number, col: number } | null}
 */
function parseErrorLocation(err) {
    for (const line of ((err && err.stack) || '').split('\n')) {
        if (/main\.js|sandbox\.js|ace\.js|ext-language_tools\.js/.test(line)) continue;
        const m = line.match(/(?:<anonymous>|Function|eval|draw|main):(\d+):(\d+)/);
        if (m) return { row: parseInt(m[1], 10) - 1, col: parseInt(m[2], 10) };
    }
    return null;
}

/** @param {any} err @returns {void} */
function handleRuntimeError(err) {
    stopFrameLoop();
    try { Module && (Module.SafeEndDrawing ? Module.SafeEndDrawing() : Module.EndDrawing()); } catch (e) { }

    const message = err && err.message ? err.message : String(err);
    appendLog(message, 'error');
    setStatus('Error - see console', 'error');
    renderCanvasError(message, 'Runtime Error:');

    const loc = parseErrorLocation(err);
    if (loc && loc.row >= 0) {
        editor.session.setAnnotations([{ row: loc.row, column: loc.col, text: message, type: 'error' }]);
        editor.renderer.scrollCursorIntoView({ row: loc.row, column: 0 }, 0.5);
    }
}

/**
 * @param {string} rawCode
 * @returns {ScriptError | null}
 */
function getSyntaxError(rawCode) {
    const aceError = (/** @type {AceAnnotation[]} */ (editor.session.getAnnotations()) || []).find(a => a.type === 'error');
    if (aceError) return { row: aceError.row, col: aceError.column || 0, text: aceError.text };

    const found = findSyntaxError(rawCode);
    if (!found) return null;
    editor.session.setAnnotations([{ row: found.row, column: found.col, text: found.message, type: 'error' }]);
    return { row: found.row, col: found.col, text: found.message };
}

/**
 * @param {ScriptError} err
 * @param {string} rawCode
 * @returns {void}
 */
function reportSyntaxError(err, rawCode) {
    const line = err.row + 1;
    const col = err.col + 1;
    const snippet = (rawCode.split('\n')[err.row] || '').trim();

    appendLog(`Syntax Error on line ${line}: ${err.text}` + (snippet ? `\n  > ${snippet}` : ''), 'error');
    setStatus(`Syntax Error (line ${line}) - execution blocked`, 'error');
    renderCanvasError(`Line ${line}${err.col ? ` (col ${col})` : ''}: ${err.text}${snippet ? `\n\n> ${snippet}` : ''}`, 'Syntax Error:');
    editor.gotoLine(line, col, true);
    editor.focus();
}

/** @returns {void} */
function frameLoop() {
    try {
        armLoopGuard();
        updateMouseScale();
        if (typeof globalThis.update === 'function') globalThis.update(Module.GetFrameTime());
        if (typeof globalThis.draw === 'function') globalThis.draw();
        animationFrameId = requestAnimationFrame(frameLoop);
    } catch (err) {
        handleRuntimeError(err);
    }
}

/**
 * @param {boolean} [resetState]
 * @returns {void}
 */
function executeScript(resetState = true) {
    runPendingCleanup();
    if (wasmCrashed) {
        appendLog("Can't run - the WASM runtime already crashed. Click Reset to start a new engine instance.", 'error');
        return;
    }
    if (!Module || typeof Module.ResetSandboxResources !== 'function') { setStatus('WASM not ready yet', 'error'); return; }

    stopFrameLoop();
    globalThis.draw = null;
    globalThis.update = null;
    isCursorDisabledRequested = false;
    releasePointerLock();
    updateMouseScale();

    const rawCode = editor.getValue();
    const syntaxError = getSyntaxError(rawCode);
    if (syntaxError) { reportSyntaxError(syntaxError, rawCode); return; }
    editor.session.setAnnotations([]);

    clearConsole(true);
    if (resetState) Module.ResetSandboxResources();
    appendLog(resetState ? 'Resetting state & running...' : 'Running...', 'system');
    lightsCount = 0;
    armLoopGuard();

    try {
        const scopeKeys = Object.keys(raylibScope);
        const runner = new Function(...scopeKeys, '__loopGuard', `"use strict";
            ${prepareScript(rawCode)}
            if (typeof setup === "function") setup();
            if (typeof main === "function") main();
            if (typeof globalThis.draw !== "function") {
                if (typeof draw === "function") globalThis.draw = draw;
                if (typeof update === "function") globalThis.update = update;
            }
        `);
        runner(...Object.values(raylibScope), loopGuard);

        if (typeof globalThis.draw !== 'function' && typeof globalThis.update !== 'function') {
            throw new Error("No game loop found! Use 'while (!WindowShouldClose()) { ... }' inside main(), or define update(dt) / draw().");
        }
        animationFrameId = requestAnimationFrame(frameLoop);
        setStatus('Running', 'ok');
        canvasEl.focus();
    } catch (err) {
        handleRuntimeError(err);
    }
}

//----------------------------------------------------------------------------------
// 9. UI events and start-up
//----------------------------------------------------------------------------------
/** @returns {void} */
function buildExampleMenu() {
    const select = $('example-select');
    /** @type {Object<string, HTMLOptGroupElement>} */
    const groups = {};
    for (const ex of EXAMPLES) {
        if (!groups[ex.group]) {
            groups[ex.group] = document.createElement('optgroup');
            groups[ex.group].label = ex.group;
            select.appendChild(groups[ex.group]);
        }
        groups[ex.group].appendChild(new Option(ex.title, ex.id));
    }
}

/**
 * @param {string} id
 * @returns {Example | undefined}
 */
function loadExample(id) {
    const ex = EXAMPLES.find(e => e.id === id);
    if (!ex) return;
    editor.setValue(ex.code, -1);
    return ex;
}

/** @param {string} message @returns {void} */
function restartEngine(message) {
    destroyEngine();
    clearConsole(false);
    appendLog(message, 'system', true);
    initEngine();
}

$('run-btn').addEventListener('click', () => executeScript(true));
$('clear-console-btn').addEventListener('click', () => clearConsole(false));
$('reset-btn').addEventListener('click', () => {
    setStatus('Restarting engine...', '');
    restartEngine('Reset: closing engine and starting a new instance...');
});
$('example-select').addEventListener('change', (e) => {
    const ex = loadExample(/** @type {HTMLSelectElement} */ (e.target).value);
    if (ex) restartEngine(`Loaded example: ${ex.title}`);
});

window.addEventListener('keydown', (/** @type {KeyboardEvent} */ e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); executeScript(true); }
});

['mousemove', 'mousedown', 'mouseenter'].forEach(type => canvasEl.addEventListener(type, updateMouseScale));
window.addEventListener('resize', updateMouseScale);
if (typeof ResizeObserver === 'function') new ResizeObserver(updateMouseScale).observe(canvasEl);

canvasEl.addEventListener('click', () => {
    canvasEl.focus();
    updateMouseScale();
    if (isCursorDisabledRequested && document.pointerLockElement !== canvasEl) {
        try { Module.DisableCursor(); } catch (e) { }
        try { canvasEl.requestPointerLock(); } catch (e) { }
    }
});
document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvasEl) appendLog('Mouse captured by game window (press ESC to release)', 'info');
});

buildExampleMenu();
loadExample(EXAMPLES[0].id);
initEngine();
