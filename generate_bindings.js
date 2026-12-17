#!/usr/bin/env node
//----------------------------------------------------------------------------------
// generate_bindings.js - raylib_api.json (+ raymath.h, raygui.h) -> bindings.cpp
//
// Usage: node generate_bindings.js [raylib_api.json] [bindings.cpp] [api_catalog.json]
// Binding precedence: SKIPPED_FUNCTIONS -> OVERRIDES -> HANDLE_UNLOADERS -> CUSTOM_BINDINGS -> generic
//----------------------------------------------------------------------------------

const fs = require('fs');
const path = require('path');

/**
 * @typedef {{ type: string, name: string }} ApiParam
 * @typedef {{ name: string, returnType: string, description?: string, params?: ApiParam[] }} ApiFunction
 * @typedef {{ name: string, value: number }} ApiEnumValue
 * @typedef {{ name: string, description?: string, values: ApiEnumValue[] }} ApiEnum
 * @typedef {{ returnType: string, name: string, params: ApiParam[] }} HeaderFunction
 */

const inputJsonPath = process.argv[2] || path.join(__dirname, 'deps/raylib/tools/rlparser/output/raylib_api.json');
const outputCppPath = process.argv[3] || path.join(__dirname, 'bindings.cpp');
const catalogPath   = process.argv[4] || path.join(__dirname, 'api_catalog.json');

if (!fs.existsSync(inputJsonPath)) {
    console.error(`Error: JSON file not found: ${inputJsonPath}`);
    process.exit(1);
}
/** @type {{ functions: ApiFunction[], enums: ApiEnum[], structs: { name: string, fields: ApiParam[] }[], [key: string]: any }} */
const api = JSON.parse(fs.readFileSync(inputJsonPath, 'utf8'));

//----------------------------------------------------------------------------------
// Binding tables
//----------------------------------------------------------------------------------
/** @type {Set<string>} */
const VALUE_STRUCTS = new Set([
    'Vector2', 'Vector3', 'Vector4', 'Matrix', 'Color', 'Rectangle',
    'Texture2D', 'RenderTexture2D', 'NPatchInfo', 'Camera3D', 'Camera2D',
    'Ray', 'RayCollision', 'BoundingBox', 'VrDeviceInfo'
]);

/** @type {Set<string>} */
const HANDLE_STRUCTS = new Set([
    'Image', 'Font', 'Shader', 'Mesh', 'Model', 'Sound', 'Music', 'Wave', 'ModelAnimation'
]);

/** @type {Record<string, string>} */
const OVERRIDES = {
    InitWindow: '&SafeInitWindow',
    CloseWindow: '&SafeCloseWindow',
    WindowShouldClose: '&SafeWindowShouldClose',
    SetTargetFPS: '&SafeSetTargetFPS',
    BeginDrawing: '&SafeBeginDrawing',
    EndDrawing: '&SafeEndDrawing',
    LoadTexture: '&TrackedLoadTexture',
    LoadTextureFromImage: '&TrackedLoadTextureFromImage',
    LoadRenderTexture: '&TrackedLoadRenderTexture',
    UnloadTexture: '&TrackedUnloadTexture',
    UnloadRenderTexture: '&TrackedUnloadRenderTexture',
    UpdateTexture: '&TrackedUpdateTexture',
    UpdateTextureRec: '&TrackedUpdateTextureRec',
    LoadModelFromMesh: '&TrackedLoadModelFromMesh',
    LoadSoundAlias: '&TrackedLoadSoundAlias',
    UnloadSound: '&TrackedUnloadSound',
    UnloadSoundAlias: '&TrackedUnloadSound',
    UpdateCamera: '&ManagedUpdateCamera',
    UpdateCameraPro: '&ManagedUpdateCameraPro',
    LoadFileText: '&SafeLoadFileText',
    SaveFileText: '&SafeSaveFileText',
    FileExists: '&SafeFileExists'
};

// Must remove the handle from its registry so ResetSandboxResources() won't double-free it.
/** @type {Record<string, string>} */
const HANDLE_UNLOADERS = {
    UnloadImage: 'Image',
    UnloadFont: 'Font',
    UnloadShader: 'Shader',
    UnloadMesh: 'Mesh',
    UnloadModel: 'Model',
    UnloadMusicStream: 'Music',
    UnloadWave: 'Wave'
};

/** @type {Set<string>} */
const SKIPPED_FUNCTIONS = new Set([
    'MemAlloc', 'MemRealloc', 'MemFree', 'ExportDataAsCode', 'LoadFileData', 'SaveFileData',
    'UnloadFileData', 'ExportImageToMemory', 'LoadImageAnimFromMemory', 'LoadImageFromMemory',
    'LoadWaveFromMemory', 'LoadMusicStreamFromMemory', 'AttachAudioStreamProcessor',
    'DetachAudioStreamProcessor', 'AttachAudioMixedProcessor', 'DetachAudioMixedProcessor',
    'SetAudioStreamCallback', 'SetTraceLogCallback', 'SetLoadFileDataCallback',
    'SetSaveFileDataCallback', 'SetLoadFileTextCallback', 'SetSaveFileTextCallback',
    'GetWindowHandle', 'ImageKernelConvolution', 'LoadAutomationEventList',
    'UnloadAutomationEventList', 'ExportAutomationEventList', 'SetAutomationEventList',
    'PlayAutomationEvent', 'LoadFontFromMemory', 'LoadFontData', 'GenImageFontAtlas',
    'UnloadFontData', 'UnloadCodepoints', 'UnloadTextLines', 'UnloadImageColors',
    'UnloadImagePalette', 'UnloadWaveSamples', 'UnloadUTF8', 'UnloadFileText',
    'UnloadDirectoryFiles', 'UnloadDroppedFiles', 'UnloadModelAnimations', 'UnloadRandomSequence',
    'TextCopy', 'TextAppend', 'TextJoin', 'TextSplit',
    'CompressData', 'DecompressData', 'EncodeDataBase64', 'DecodeDataBase64',
    'ComputeCRC32', 'ComputeMD5', 'ComputeSHA1', 'ComputeSHA256'
]);

/** @type {Record<string, string>} */
const CUSTOM_BINDINGS = {
    LoadShader: `
        function("LoadShader", +[](std::string vsFileName, std::string fsFileName) -> JsShader {
            const char* vs = vsFileName.empty() ? nullptr : vsFileName.c_str();
            const char* fs = fsFileName.empty() ? nullptr : fsFileName.c_str();
            return WrapShader(::LoadShader(vs, fs));
        });
    `,

    LoadShaderFromMemory: `
        function("LoadShaderFromMemory", +[](std::string vsCode, std::string fsCode) -> JsShader {
            const char* vs = vsCode.empty() ? nullptr : vsCode.c_str();
            const char* fs = fsCode.empty() ? nullptr : fsCode.c_str();
            return WrapShader(::LoadShaderFromMemory(vs, fs));
        });
    `,

    TraceLog: `
        function("TraceLog", +[](int logLevel, std::string text) -> void {
            ::TraceLog(logLevel, "%s", text.c_str());
        });
    `,

    TextFormat: `
        function("TextFormat", +[](std::string text) -> std::string {
            return text;
        });
    `,

    CheckCollisionLines: `
        function("CheckCollisionLines", +[](Vector2 p1, Vector2 p2, Vector2 p3, Vector2 p4) -> LineCollisionResult {
            Vector2 col{};
            bool hit = ::CheckCollisionLines(p1, p2, p3, p4, &col);
            return LineCollisionResult{ hit, col };
        });
    `,

    SetWindowIcons: `
        function("SetWindowIcons", +[](std::vector<JsImage> images) {
            std::vector<Image> ims;
            for (auto& img : images) ims.push_back(UnwrapImage(img));
            ::SetWindowIcons(ims.data(), static_cast<int>(ims.size()));
        });
    `,

    LoadDirectoryFiles: `
        function("LoadDirectoryFiles", +[](std::string dir) -> std::vector<std::string> {
            FilePathList l = ::LoadDirectoryFiles(dir.c_str());
            std::vector<std::string> res;
            for (unsigned int i = 0; i < l.count; ++i) res.push_back(l.paths[i]);
            ::UnloadDirectoryFiles(l);
            return res;
        });
    `,

    LoadDirectoryFilesEx: `
        function("LoadDirectoryFilesEx", +[](std::string base, std::string filter, bool scanSubdirs) -> std::vector<std::string> {
            FilePathList l = ::LoadDirectoryFilesEx(base.c_str(), filter.c_str(), scanSubdirs);
            std::vector<std::string> res;
            for (unsigned int i = 0; i < l.count; ++i) res.push_back(l.paths[i]);
            ::UnloadDirectoryFiles(l);
            return res;
        });
    `,

    LoadDroppedFiles: `
        function("LoadDroppedFiles", +[]() -> std::vector<std::string> {
            FilePathList l = ::LoadDroppedFiles();
            std::vector<std::string> res;
            for (unsigned int i = 0; i < l.count; ++i) res.push_back(l.paths[i]);
            ::UnloadDroppedFiles(l);
            return res;
        });
    `,

    LoadModelAnimations: `
        function("LoadModelAnimations", +[](std::string path) -> std::vector<JsModelAnimation> {
            int count = 0;
            ModelAnimation* anims = ::LoadModelAnimations(path.c_str(), &count);
            std::vector<JsModelAnimation> res;
            if (anims) {
                // anim_registry() owns each ModelAnimation; free only the outer pointer array.
                for (int i = 0; i < count; ++i) res.push_back(WrapModelAnimation(anims[i]));
                ::MemFree(anims);
            }
            return res;
        });
    `,

    LoadRandomSequence: `
        function("LoadRandomSequence", +[](unsigned int count, int min, int max) -> std::vector<int> {
            int* seq = ::LoadRandomSequence(count, min, max);
            std::vector<int> res;
            if (seq) {
                res.assign(seq, seq + count);
                ::UnloadRandomSequence(seq);
            }
            return res;
        });
    `,

    LoadImageColors: `
        function("LoadImageColors", +[](JsImage img) -> std::vector<Color> {
            Image im = UnwrapImage(img);
            Color* cols = ::LoadImageColors(im);
            std::vector<Color> res;
            if (cols) {
                res.assign(cols, cols + (im.width * im.height));
                ::UnloadImageColors(cols);
            }
            return res;
        });
    `,

    LoadImagePalette: `
        function("LoadImagePalette", +[](JsImage img, int maxSz) -> std::vector<Color> {
            int count = 0;
            Color* cols = ::LoadImagePalette(UnwrapImage(img), maxSz, &count);
            std::vector<Color> res;
            if (cols) {
                res.assign(cols, cols + count);
                ::UnloadImagePalette(cols);
            }
            return res;
        });
    `,

    LoadWaveSamples: `
        function("LoadWaveSamples", +[](JsWave w) -> std::vector<float> {
            Wave wav = UnwrapWave(w);
            float* samples = ::LoadWaveSamples(wav);
            std::vector<float> res;
            if (samples) {
                res.assign(samples, samples + (wav.frameCount * wav.channels));
                ::UnloadWaveSamples(samples);
            }
            return res;
        });
    `,

    LoadCodepoints: `
        function("LoadCodepoints", +[](std::string text) -> std::vector<int> {
            int count = 0;
            int* cps = ::LoadCodepoints(text.c_str(), &count);
            std::vector<int> res;
            if (cps) {
                res.assign(cps, cps + count);
                ::UnloadCodepoints(cps);
            }
            return res;
        });
    `,

    LoadTextLines: `
        function("LoadTextLines", +[](std::string text) -> std::vector<std::string> {
            int count = 0;
            char** lines = ::LoadTextLines(text.c_str(), &count);
            std::vector<std::string> res;
            if (lines) {
                for (int i = 0; i < count; ++i) res.push_back(lines[i]);
                ::UnloadTextLines(lines, count);
            }
            return res;
        });
    `,

    LoadFontEx: `
        function("LoadFontEx", +[](std::string fileName, int fontSize, std::vector<int> codepoints) -> JsFont {
            Font f = ::LoadFontEx(fileName.c_str(), fontSize, codepoints.empty() ? nullptr : codepoints.data(), static_cast<int>(codepoints.size()));
            return WrapFont(f);
        });
    `,

    DrawTextCodepoints: `
        function("DrawTextCodepoints", +[](JsFont font, std::vector<int> codepoints, Vector2 position, float fontSize, float spacing, Color tint) -> void {
            ::DrawTextCodepoints(UnwrapFont(font), codepoints.data(), static_cast<int>(codepoints.size()), position, fontSize, spacing, tint);
        });
    `,

    MeasureTextCodepoints: `
        function("MeasureTextCodepoints", +[](JsFont font, std::vector<int> codepoints, float fontSize, float spacing) -> Vector2 {
            return ::MeasureTextCodepoints(UnwrapFont(font), codepoints.data(), static_cast<int>(codepoints.size()), fontSize, spacing);
        });
    `,

    LoadUTF8: `
        function("LoadUTF8", +[](std::vector<int> codepoints) -> std::string {
            char* s = ::LoadUTF8(codepoints.data(), static_cast<int>(codepoints.size()));
            if (!s) return "";
            std::string res(s);
            ::UnloadUTF8(s);
            return res;
        });
    `
};

// Functions implemented on the JS side (kept in api_catalog.json for autocomplete).
/** @type {Set<string>} */
const JS_SHIM_FUNCTIONS = new Set(['SetShaderValue', 'SetMaterialTexture']);

//----------------------------------------------------------------------------------
// Helpers
//----------------------------------------------------------------------------------
/**
 * @param {string} str
 * @returns {string}
 */
function dedent(str) {
    const rawLines = str.split('\n');
    while (rawLines.length > 0 && rawLines[0].trim() === '') rawLines.shift();
    while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === '') rawLines.pop();

    const minIndent = rawLines
        .filter(line => line.trim().length > 0)
        .reduce((min, line) => {
            const match = line.match(/^([ \t]*)/);
            return Math.min(min, match ? match[1].length : 0);
        }, Infinity);

    const indent = minIndent === Infinity ? 0 : minIndent;
    return rawLines.map(line => (line.length >= indent ? line.slice(indent) : line)).join('\n');
}

let out = '';
/** @type {Set<string>} */
const boundFunctions = new Set();

/**
 * @param {string} block
 * @param {number} [indentSpaces]
 * @returns {void}
 */
function emit(block, indentSpaces = 0) {
    const prefix = ' '.repeat(indentSpaces);
    const formatted = dedent(block)
        .split('\n')
        .map(line => (line.length > 0 ? prefix + line : line))
        .join('\n');
    out += formatted + '\n';
}

/** @param {string} t @returns {string} */
function cleanType(t) {
    return t ? t.replace(/\s+/g, ' ').replace(/\s*\*\s*/g, ' *').trim() : '';
}

/** @param {string} t @returns {boolean} */
function isStringType(t) { return cleanType(t) === 'const char *'; }
/** @param {string} t @returns {boolean} */
function isReturnStringType(t) { const ct = cleanType(t); return ct === 'const char *' || ct === 'char *'; }
/** @param {string} t @returns {boolean} */
function isVec2ArrayType(t) { const ct = cleanType(t); return ct === 'const Vector2 *' || ct === 'Vector2 *'; }
/** @param {string} t @returns {boolean} */
function isVec3ArrayType(t) { const ct = cleanType(t); return ct === 'const Vector3 *' || ct === 'Vector3 *'; }
/** @param {string} t @returns {boolean} */
function isInPlaceType(t) {
    const ct = cleanType(t);
    return ct === 'Image *' || ct === 'Wave *' || ct === 'Mesh *' || ct === 'Model *';
}

//----------------------------------------------------------------------------------
// Header parsers (raymath.h and raygui.h are header-only, absent from raylib_api.json)
//----------------------------------------------------------------------------------
/** @returns {HeaderFunction[]} */
function parseRaymathFunctions() {
    const src = fs.readFileSync(path.join(__dirname, 'deps/raylib/src/raymath.h'), 'utf8');
    const sigPattern = /RMAPI\s+([A-Za-z_]\w*)\s+(\w+)\((.*?)\)\s*\n?\{/gs;
    /** @type {HeaderFunction[]} */
    const result = [];
    let m;
    while ((m = sigPattern.exec(src)) !== null) {
        const [, returnType, name, rawParams] = m;
        const paramsStr = rawParams.replace(/\s+/g, ' ').trim();
        const params = paramsStr === '' || paramsStr === 'void'
            ? []
            : paramsStr.split(',').map(p => {
                p = p.trim();
                const lastSpace = p.lastIndexOf(' ');
                return { type: p.slice(0, lastSpace).trim(), name: p.slice(lastSpace + 1).trim() };
            });
        result.push({ returnType: returnType.trim(), name, params });
    }
    return result;
}

/** @returns {HeaderFunction[]} */
function parseRayguiFunctions() {
    const src = fs.readFileSync(path.join(__dirname, 'deps/raygui/src/raygui.h'), 'utf8');
    // Matches single-line declarations; pointer-return icon functions (e.g. `char **GuiLoadIcons`) are skipped intentionally.
    const sigPattern = /^RAYGUIAPI\s+(.+?)\s+(\w+)\((.*?)\);/gm;
    /** @type {HeaderFunction[]} */
    const result = [];
    let m;
    while ((m = sigPattern.exec(src)) !== null) {
        const [, returnType, name, rawParams] = m;
        const paramsStr = rawParams.trim();
        const params = (paramsStr === '' || paramsStr === 'void') ? [] : paramsStr.split(',').map(p => {
            p = p.trim();
            const lastSpace = p.lastIndexOf(' ');
            let type = p.slice(0, lastSpace).trim();
            let pname = p.slice(lastSpace + 1).trim();
            while (pname.startsWith('*')) { type += '*'; pname = pname.slice(1); }
            return { type, name: pname };
        });
        result.push({ returnType: returnType.trim(), name, params });
    }
    return result;
}

/** @returns {ApiEnumValue[]} */
function parseRayguiEnums() {
    const src = fs.readFileSync(path.join(__dirname, 'deps/raygui/src/raygui.h'), 'utf8');
    const blockPattern = /typedef enum\s*\{(.*?)\}\s*(\w+)\s*;/gs;
    /** @type {ApiEnumValue[]} */
    const result = [];
    let block;
    while ((block = blockPattern.exec(src)) !== null) {
        let nextValue = 0;
        for (let line of block[1].split('\n')) {
            line = line.split('//')[0].trim().replace(/,\s*$/, '');
            if (!line) continue;
            let name = line;
            /** @type {string | null} */
            let valueExpr = null;
            if (line.includes('=')) [name, valueExpr] = line.split('=').map(s => s.trim());
            if (!/^[A-Za-z_]\w*$/.test(name)) continue;
            let value = nextValue;
            if (valueExpr !== null) {
                const parsed = Number(valueExpr);
                if (Number.isFinite(parsed)) value = parsed;
                else continue;
            }
            result.push({ name, value });
            nextValue = value + 1;
        }
    }
    return result;
}

//----------------------------------------------------------------------------------
// raygui wrapper generation (out-pointers -> "<Name>Result" structs)
//----------------------------------------------------------------------------------
/**
 * @param {HeaderFunction[]} functions
 * @returns {{ structs: string[], wrappers: string[], bindings: string[], emittedNames: string[] }}
 */
function generateRayguiBindings(functions) {
    const RAYGUI_SKIPPED = new Set(['GuiLoadStyleFromMemory']);
    const RAYGUI_FONT_FUNCTIONS = new Set(['GuiSetFont', 'GuiGetFont']);
    /** @type {Record<string, string>} */
    const POINTER_TYPES = {
        'bool*': 'bool', 'int*': 'int', 'float*': 'float',
        'Vector2*': 'Vector2', 'Vector3*': 'Vector3', 'Color*': 'Color', 'Rectangle*': 'Rectangle'
    };
    /** @param {string} cType @returns {string} */
    const cppFieldDefault = (cType) => {
        if (cType === 'bool') return 'false';
        if (cType === 'int') return '0';
        if (cType === 'float') return '0.0f';
        if (cType === 'std::string') return '""';
        return '{}';
    };

    /** @type {string[]} */
    const structs = [];
    /** @type {string[]} */
    const wrappers = [];
    /** @type {string[]} */
    const bindings = [];
    /** @type {string[]} */
    const emittedNames = [];

    for (const fn of functions) {
        if (RAYGUI_SKIPPED.has(fn.name) || RAYGUI_FONT_FUNCTIONS.has(fn.name)) continue;

        /** @type {{ cppType: string, jsName: string }[]} */
        const jsParams = [];
        /** @type {{ name: string, cType: string, fromExpr: string }[]} */
        const outFields = [];
        /** @type {string[]} */
        const callArgs = [];
        /** @type {string[]} */
        const preludeLines = [];

        let i = 0;
        while (i < fn.params.length) {
            const p = fn.params[i];

            if (p.type === 'Rectangle' || p.type === 'Color' || p.type === 'Vector2' || p.type === 'Vector3' ||
                p.type === 'int' || p.type === 'float' || p.type === 'bool') {
                jsParams.push({ cppType: p.type, jsName: p.name });
                callArgs.push(p.name);
                i++;
            } else if (p.type === 'const char*') {
                jsParams.push({ cppType: 'std::string', jsName: p.name });
                callArgs.push(`${p.name}.c_str()`);
                i++;
            } else if (p.type === 'char**') {
                const jsName = p.name;
                jsParams.push({ cppType: 'std::vector<std::string>', jsName });
                const ptrsVar = `_${jsName}_ptrs`;
                preludeLines.push(`std::vector<const char*> ${ptrsVar}; ${ptrsVar}.reserve(${jsName}.size());`);
                preludeLines.push(`for (auto& _s : ${jsName}) ${ptrsVar}.push_back(_s.c_str());`);
                callArgs.push(`const_cast<char**>(${ptrsVar}.data())`, `static_cast<int>(${jsName}.size())`);
                i++;
                if (fn.params[i] && fn.params[i].type === 'int') i++;
            } else if (p.type === 'char*') {
                const jsName = p.name;
                jsParams.push({ cppType: 'std::string', jsName });
                const bufVar = `_${jsName}_buf`;
                const hasSizeParam = !!(fn.params[i + 1] && fn.params[i + 1].type === 'int');
                preludeLines.push(`char ${bufVar}[1024] = {0};`);
                preludeLines.push(`std::snprintf(${bufVar}, sizeof(${bufVar}), "%s", ${jsName}.c_str());`);
                if (hasSizeParam) {
                    const sizeJsName = fn.params[i + 1].name;
                    jsParams.push({ cppType: 'int', jsName: sizeJsName });
                    const capExpr = `(${sizeJsName} > (int)sizeof(${bufVar}) ? (int)sizeof(${bufVar}) : (${sizeJsName} < 1 ? 1 : ${sizeJsName}))`;
                    callArgs.push(bufVar, capExpr);
                    i += 2;
                } else {
                    callArgs.push(bufVar);
                    i++;
                }
                outFields.push({ name: jsName, cType: 'std::string', fromExpr: `std::string(${bufVar})` });
            } else if (POINTER_TYPES[p.type]) {
                const cType = POINTER_TYPES[p.type];
                const jsName = p.name;
                const localVar = `_${jsName}`;
                jsParams.push({ cppType: cType, jsName });
                preludeLines.push(`${cType} ${localVar} = ${jsName};`);
                callArgs.push(`&${localVar}`);
                outFields.push({ name: jsName, cType, fromExpr: localVar });
                i++;
            } else {
                throw new Error(`generateRayguiBindings: unhandled param type '${p.type}' in ${fn.name}`);
            }
        }

        const resultIsVoid = fn.returnType === 'void';
        emittedNames.push(fn.name);

        if (outFields.length === 0) {
            const needsStringConv = jsParams.some(jp => jp.cppType === 'std::string' || jp.cppType === 'std::vector<std::string>');
            if (!needsStringConv) {
                bindings.push(`function("${fn.name}", &::${fn.name});`);
                continue;
            }
            const sig = jsParams.map(jp => `${jp.cppType} ${jp.jsName}`).join(', ');
            wrappers.push(
`${fn.returnType} Wrap_${fn.name}(${sig}) {
    ${preludeLines.join('\n    ')}
    ${resultIsVoid ? '' : 'return '}::${fn.name}(${callArgs.join(', ')});
}`);
            bindings.push(`function("${fn.name}", &Wrap_${fn.name});`);
            continue;
        }

        const structName = `${fn.name}Result`;
        const structFields = (resultIsVoid ? [] : [{ name: 'result', cType: fn.returnType }]).concat(outFields);
        structs.push(
`struct ${structName} {\n` +
structFields.map(f => `    ${f.cType} ${f.name} = ${cppFieldDefault(f.cType)};`).join('\n') +
`\n};`);

        const sig = jsParams.map(jp => `${jp.cppType} ${jp.jsName}`).join(', ');
        const callLine = resultIsVoid
            ? `::${fn.name}(${callArgs.join(', ')});`
            : `${fn.returnType} _result = ::${fn.name}(${callArgs.join(', ')});`;
        const returnFields = (resultIsVoid ? [] : ['_result']).concat(outFields.map(f => f.fromExpr));
        wrappers.push(
`${structName} Wrap_${fn.name}(${sig}) {
    ${preludeLines.join('\n    ')}
    ${callLine}
    return { ${returnFields.join(', ')} };
}`);

        bindings.push(`value_object<${structName}>("${structName}")\n` +
            structFields.map(f => `    .field("${f.name}", &${structName}::${f.name})`).join('\n') + ';');
        bindings.push(`function("${fn.name}", &Wrap_${fn.name});`);
    }

    return { structs, wrappers, bindings, emittedNames };
}

//----------------------------------------------------------------------------------
// Emitters
//----------------------------------------------------------------------------------
const RAYMATH_FUNCTIONS = parseRaymathFunctions();
const RAYGUI_FUNCTIONS  = parseRayguiFunctions();
const RAYGUI_GENERATED  = generateRayguiBindings(RAYGUI_FUNCTIONS);

/** @returns {void} */
function emitFileHeader() {
    emit(`
        // AUTO-GENERATED by generate_bindings.js from raylib_api.json - DO NOT EDIT.
        #include "sandbox_runtime.hpp"
        #include <emscripten/bind.h>
        #include <emscripten/emscripten.h>

        using namespace emscripten;
    `);
    emit(RAYGUI_GENERATED.structs.join('\n\n') + '\n');
    emit(RAYGUI_GENERATED.wrappers.join('\n\n') + '\n');
    emit(`
        EMSCRIPTEN_BINDINGS(raylib_sandbox) {
            register_vector<Vector2>("Vector2List");
            register_vector<Vector3>("Vector3List");
            register_vector<Color>("ColorList");
            register_vector<int>("IntList");
            register_vector<float>("FloatList");
            register_vector<std::string>("StringList");
            register_vector<JsModelAnimation>("ModelAnimationList");
            register_vector<JsImage>("ImageList");

            value_object<LineCollisionResult>("LineCollisionResult")
                .field("hit", &LineCollisionResult::hit)
                .field("point", &LineCollisionResult::point);

            class_<VrStereoConfig>("VrStereoConfig");
    `);
}

/** @returns {void} */
function emitValueStructs() {
    for (const s of api.structs) {
        const structName = (s.name === 'Texture') ? 'Texture2D' : ((s.name === 'RenderTexture') ? 'RenderTexture2D' : s.name);
        if (VALUE_STRUCTS.has(structName)) {
            const validFields = s.fields.filter(f => !f.type.includes('*') && !f.type.includes('['));
            let block = `value_object<${structName}>("${structName}")\n`;
            for (const f of validFields) block += `    .field("${f.name}", &${structName}::${f.name})\n`;
            emit(block + ';\n', 4);
        }
    }
}

/** @returns {void} */
function emitHandleTypesAndCoreBindings() {
    emit(`
        value_object<JsImage>("Image").field("__handle", &JsImage::__handle).field("width", &JsImage::width).field("height", &JsImage::height).field("mipmaps", &JsImage::mipmaps).field("format", &JsImage::format);
        value_object<JsFont>("Font").field("__handle", &JsFont::__handle).field("baseSize", &JsFont::baseSize).field("glyphCount", &JsFont::glyphCount).field("glyphPadding", &JsFont::glyphPadding).field("texture", &JsFont::texture);
        value_object<JsShader>("Shader").field("__handle", &JsShader::__handle).field("id", &JsShader::id);
        value_object<JsMesh>("Mesh").field("__handle", &JsMesh::__handle).field("vertexCount", &JsMesh::vertexCount).field("triangleCount", &JsMesh::triangleCount).field("vaoId", &JsMesh::vaoId);
        value_object<JsModel>("Model").field("__handle", &JsModel::__handle).field("transform", &JsModel::transform).field("meshCount", &JsModel::meshCount).field("materialCount", &JsModel::materialCount);
        value_object<JsSound>("Sound").field("__handle", &JsSound::__handle).field("frameCount", &JsSound::frameCount);
        value_object<JsMusic>("Music").field("__handle", &JsMusic::__handle).field("frameCount", &JsMusic::frameCount).field("looping", &JsMusic::looping).field("ctxType", &JsMusic::ctxType);
        value_object<JsWave>("Wave").field("__handle", &JsWave::__handle).field("frameCount", &JsWave::frameCount).field("sampleRate", &JsWave::sampleRate).field("sampleSize", &JsWave::sampleSize).field("channels", &JsWave::channels);
        value_object<JsModelAnimation>("ModelAnimation").field("__handle", &JsModelAnimation::__handle).field("boneCount", &JsModelAnimation::boneCount).field("keyframeCount", &JsModelAnimation::keyframeCount).field("name", &JsModelAnimation::name);

        function("ResetSandboxResources", &cleanup_all_leaked_resources);
        function("InitRuntime", &InitRuntime);
        function("DisposeRuntime", &DisposeRuntime);
        function("SafeBeginDrawing", &SafeBeginDrawing);
        function("SafeEndDrawing", &SafeEndDrawing);

        function("SetShaderValueFloat", &SetShaderValueFloat);
        function("SetShaderValueVec2", &SetShaderValueVec2);
        function("SetShaderValueVec3", &SetShaderValueVec3);
        function("SetShaderValueVec4", &SetShaderValueVec4);
        function("SetShaderValueInt", &SetShaderValueInt);

        function("SetModelMaterialTexture", +[](JsModel model, int materialIndex, int mapType, Texture2D texture) {
            if (model_registry().has(model.__handle)) {
                Model& m = model_registry().get_ref(model.__handle);
                if (materialIndex >= 0 && materialIndex < m.materialCount) {
                    ::SetMaterialTexture(&m.materials[materialIndex], mapType, texture);
                }
            }
        });

        // Proxy accessors used by main.js for shader.locs[i] and model.materials[m].maps[k]
        function("_get_Shader_locs", +[](JsShader obj, int index) -> int {
            if (shader_registry().has(obj.__handle)) {
                Shader& ref = shader_registry().get_ref(obj.__handle);
                if (ref.locs != nullptr && index >= 0) return ref.locs[index];
            }
            return 0;
        });
        function("_set_Shader_locs", +[](JsShader obj, int index, int val) {
            if (shader_registry().has(obj.__handle)) {
                Shader& ref = shader_registry().get_ref(obj.__handle);
                if (ref.locs != nullptr && index >= 0) ref.locs[index] = val;
            }
        });
        function("_set_Model_materials_shader", +[](JsModel obj, int idx, JsShader val) {
            if (model_registry().has(obj.__handle)) {
                Model& ref = model_registry().get_ref(obj.__handle);
                if (ref.materials != nullptr && idx >= 0 && idx < ref.materialCount) ref.materials[idx].shader = UnwrapShader(val);
            }
        });
        function("_set_Model_materials_maps_color", +[](JsModel obj, int idx1, int idx2, Color val) {
            if (model_registry().has(obj.__handle)) {
                Model& ref = model_registry().get_ref(obj.__handle);
                if (ref.materials != nullptr && idx1 >= 0 && idx1 < ref.materialCount && ref.materials[idx1].maps != nullptr && idx2 >= 0) {
                    ref.materials[idx1].maps[idx2].color = val;
                }
            }
        });
        function("_set_Model_materials_maps_value", +[](JsModel obj, int idx1, int idx2, float val) {
            if (model_registry().has(obj.__handle)) {
                Model& ref = model_registry().get_ref(obj.__handle);
                if (ref.materials != nullptr && idx1 >= 0 && idx1 < ref.materialCount && ref.materials[idx1].maps != nullptr && idx2 >= 0) {
                    ref.materials[idx1].maps[idx2].value = val;
                }
            }
        });
        function("_set_Model_materials_maps_texture", +[](JsModel obj, int idx1, int idx2, Texture2D val) {
            if (model_registry().has(obj.__handle)) {
                Model& ref = model_registry().get_ref(obj.__handle);
                if (ref.materials != nullptr && idx1 >= 0 && idx1 < ref.materialCount && ref.materials[idx1].maps != nullptr && idx2 >= 0) {
                    ref.materials[idx1].maps[idx2].texture = val;
                }
            }
        });
    `, 4);
}

/**
 * @param {ApiFunction} fn
 * @returns {void}
 */
function emitGenericFunction(fn) {
    const params = fn.params || [];
    const retType = fn.returnType;

    /** @type {Set<number>} */
    const arrayIndices = new Set();
    /** @type {Set<number>} */
    const countIndices = new Set();
    for (let i = 0; i < params.length; i++) {
        const p = params[i];
        if (isVec2ArrayType(p.type) || isVec3ArrayType(p.type)) {
            if (i + 1 < params.length && cleanType(params[i + 1].type).includes('int') &&
                /count|length|points|size/i.test(params[i + 1].name)) {
                arrayIndices.add(i);
                countIndices.add(i + 1);
            }
        }
    }

    let hasUnhandledPointer = false;
    for (let i = 0; i < params.length; i++) {
        if (arrayIndices.has(i) || countIndices.has(i)) continue;
        const ct = cleanType(params[i].type);
        if (isInPlaceType(ct) || isStringType(ct)) continue;
        if (ct.includes('*') || ct.includes('[') || ct.includes('va_list') || ct === '...') {
            hasUnhandledPointer = true;
            break;
        }
    }

    const cleanRet = cleanType(retType);
    if (cleanRet.includes('*') && !isReturnStringType(cleanRet)) hasUnhandledPointer = true;
    if (hasUnhandledPointer) return;

    const inPlaceParam = params.find(p => isInPlaceType(p.type));
    const inPlaceRawType = inPlaceParam ? cleanType(inPlaceParam.type).replace(' *', '') : '';

    /** @type {string[]} */
    const jsParams = [];
    /** @type {string[]} */
    const cArgs = [];

    for (let i = 0; i < params.length; i++) {
        const p = params[i];
        const ct = cleanType(p.type);

        if (countIndices.has(i)) {
            cArgs.push(`static_cast<int>(${params[i - 1].name}.size())`);
            continue;
        }
        if (arrayIndices.has(i)) {
            jsParams.push(`std::vector<${isVec2ArrayType(ct) ? 'Vector2' : 'Vector3'}> ${p.name}`);
            cArgs.push(`${p.name}.data()`);
            continue;
        }
        if (p === inPlaceParam) {
            jsParams.push(`Js${inPlaceRawType} ${p.name}`);
            cArgs.push(`&unwrapped_${p.name}`);
            continue;
        }
        if (isStringType(ct)) {
            jsParams.push(`std::string ${p.name}`);
            cArgs.push(`${p.name}.c_str()`);
            continue;
        }
        if (HANDLE_STRUCTS.has(ct)) {
            jsParams.push(`Js${ct} ${p.name}`);
            cArgs.push(`Unwrap${ct}(${p.name})`);
            continue;
        }
        jsParams.push(`${ct} ${p.name}`);
        cArgs.push(p.name);
    }

    const isRetHandle = HANDLE_STRUCTS.has(cleanRet);
    const isRetString = isReturnStringType(cleanRet);
    const jsRet = isRetHandle ? `Js${cleanRet}` : isRetString ? 'std::string' : cleanRet;
    const needsWrapper = inPlaceParam || isRetHandle || isRetString ||
                         arrayIndices.size > 0 ||
                         params.some(p => isStringType(p.type) || HANDLE_STRUCTS.has(cleanType(p.type)));

    boundFunctions.add(fn.name);

    if (!needsWrapper) {
        emit(`function("${fn.name}", &::${fn.name});`, 4);
        return;
    }

    /** @type {string[]} */
    const bodyLines = [];
    const callExpr = `::${fn.name}(${cArgs.join(', ')})`;

    if (inPlaceParam) {
        bodyLines.push(`${inPlaceRawType} unwrapped_${inPlaceParam.name} = Unwrap${inPlaceRawType}(${inPlaceParam.name});`);
        const regCall = `${inPlaceRawType.toLowerCase()}_registry().update(${inPlaceParam.name}.__handle, unwrapped_${inPlaceParam.name});`;
        if (cleanRet !== 'void') {
            bodyLines.push(`auto result = ${callExpr};`, regCall);
            if (isRetHandle) bodyLines.push(`return Wrap${cleanRet}(result);`);
            else if (isRetString) bodyLines.push(`return result ? std::string(result) : "";`);
            else bodyLines.push(`return result;`);
        } else {
            bodyLines.push(`${callExpr};`, regCall);
        }
    } else if (isRetHandle) {
        bodyLines.push(`return Wrap${cleanRet}(${callExpr});`);
    } else if (isRetString) {
        bodyLines.push(`const char* t = ${callExpr};`, `return t ? std::string(t) : "";`);
    } else if (cleanRet !== 'void') {
        bodyLines.push(`return ${callExpr};`);
    } else {
        bodyLines.push(`${callExpr};`);
    }

    const indentedBody = bodyLines.map(l => `    ${l}`).join('\n');
    emit(`function("${fn.name}", +[](${jsParams.join(', ')}) -> ${jsRet} {\n${indentedBody}\n});`, 4);
}

/** @returns {void} */
function emitFunctions() {
    emit(`\n    // --- raylib.h functions ---`, 4);
    for (const fn of api.functions) {
        if (SKIPPED_FUNCTIONS.has(fn.name)) continue;

        if (OVERRIDES[fn.name]) {
            boundFunctions.add(fn.name);
            emit(`function("${fn.name}", ${OVERRIDES[fn.name]});`, 4);
        } else if (HANDLE_UNLOADERS[fn.name]) {
            boundFunctions.add(fn.name);
            const type = HANDLE_UNLOADERS[fn.name];
            const arg = (fn.params || [])[0].name;
            emit(`
                function("${fn.name}", +[](Js${type} ${arg}) -> void {
                    ${type} raw{};
                    if (${type.toLowerCase()}_registry().take(${arg}.__handle, &raw)) ::${fn.name}(raw);
                });
            `, 4);
        } else if (CUSTOM_BINDINGS[fn.name]) {
            boundFunctions.add(fn.name);
            emit(CUSTOM_BINDINGS[fn.name], 4);
        } else {
            emitGenericFunction(fn);
        }
    }
}

/** @returns {void} */
function emitRaymath() {
    emit(`\n    // --- raymath.h ---`, 4);
    const RAYMATH_SKIPPED = new Set(['MatrixToFloatV', 'Vector3ToFloatV']);
    /** @type {Record<string, string>} */
    const RAYMATH_OUT_PARAM_OVERRIDES = {
        Vector3OrthoNormalize: '&OrthoNormalizeVector3Pair',
        QuaternionToAxisAngle: '&QuaternionToAxisAngleValue',
        MatrixDecompose: '&MatrixDecomposeValue',
    };

    emit(`value_object<Vector3Pair>("Vector3Pair")`, 4);
    emit(`    .field("v1", &Vector3Pair::v1)`, 4);
    emit(`    .field("v2", &Vector3Pair::v2);`, 4);
    emit(`value_object<AxisAngle>("AxisAngle")`, 4);
    emit(`    .field("axis", &AxisAngle::axis)`, 4);
    emit(`    .field("angle", &AxisAngle::angle);`, 4);
    emit(`value_object<MatrixDecomposed>("MatrixDecomposed")`, 4);
    emit(`    .field("translation", &MatrixDecomposed::translation)`, 4);
    emit(`    .field("rotation", &MatrixDecomposed::rotation)`, 4);
    emit(`    .field("scale", &MatrixDecomposed::scale);`, 4);

    for (const name of ['PI', 'DEG2RAD', 'RAD2DEG', 'EPSILON']) {
        emit(`constant("${name}", static_cast<float>(${name}));`, 4);
    }

    for (const fn of RAYMATH_FUNCTIONS) {
        if (RAYMATH_SKIPPED.has(fn.name)) continue;
        boundFunctions.add(fn.name);
        emit(`function("${fn.name}", ${RAYMATH_OUT_PARAM_OVERRIDES[fn.name] || `&::${fn.name}`});`, 4);
    }
    console.error(`Bound ${RAYMATH_FUNCTIONS.length - RAYMATH_SKIPPED.size}/${RAYMATH_FUNCTIONS.length} raymath.h functions (skipped: ${[...RAYMATH_SKIPPED].join(', ')}).`);
}

/** @returns {void} */
function emitRaygui() {
    emit(`\n    // --- raygui.h ---`, 4);
    for (const line of RAYGUI_GENERATED.bindings) {
        for (const subLine of line.split('\n')) emit(subLine, 4);
    }
    for (const name of RAYGUI_GENERATED.emittedNames) boundFunctions.add(name);
    boundFunctions.add('GuiSetFont');
    boundFunctions.add('GuiGetFont');
    emit(`function("GuiSetFont", &Wrap_GuiSetFont);`, 4);
    emit(`function("GuiGetFont", &Wrap_GuiGetFont);`, 4);
    console.error(`Bound raygui.h: ${RAYGUI_GENERATED.emittedNames.length + 2} functions.`);

    const rayguiEnumValues = parseRayguiEnums();
    for (const v of rayguiEnumValues) {
        emit(`constant("${v.name}", static_cast<int>(${v.value}));`, 4);
    }
    console.error(`Bound ${rayguiEnumValues.length} raygui.h enum constants.`);
}

/** @returns {void} */
function emitConstants() {
    emit(`\n    // --- Enums & Constants ---`, 4);
    for (const e of api.enums) {
        for (const v of e.values) {
            emit(`constant("${v.name}", static_cast<int>(::${v.name}));`, 4);
        }
    }
    emit(`constant("MATERIAL_MAP_DIFFUSE", static_cast<int>(MATERIAL_MAP_DIFFUSE));`, 4);
}

/** @returns {void} */
function emitMain() {
    emit(`
        }

        int main() {
            InitRuntime();
            return 0;
        }
    `);
}

/** @returns {void} */
function writeCatalog() {
    /** @type {Record<string, [string, string]>} */
    const catalog = {};
    /** @param {ApiParam[]} params @returns {string} */
    const names = (params) => params.map(p => p.name).join(', ');
    /** @param {{ name: string, params?: ApiParam[] }} fn @returns {string} */
    const sig = (fn) => `${fn.name}(${(fn.params || []).map(p => `${p.type} ${p.name}`).join(', ')})`;

    for (const fn of api.functions) {
        if (boundFunctions.has(fn.name) || JS_SHIM_FUNCTIONS.has(fn.name)) {
            catalog[fn.name] = [names(fn.params || []), fn.description || ''];
        }
    }
    for (const fn of RAYMATH_FUNCTIONS) {
        if (boundFunctions.has(fn.name)) catalog[fn.name] = [names(fn.params), 'raymath: ' + sig(fn)];
    }
    for (const fn of RAYGUI_FUNCTIONS) {
        if (boundFunctions.has(fn.name)) catalog[fn.name] = [names(fn.params), 'raygui: ' + sig(fn)];
    }

    fs.writeFileSync(catalogPath, JSON.stringify(catalog), 'utf8');
    console.log(`Wrote ${Object.keys(catalog).length} completions to ${catalogPath}`);
}

//----------------------------------------------------------------------------------
// Main
//----------------------------------------------------------------------------------
emitFileHeader();
emitValueStructs();
emitHandleTypesAndCoreBindings();
emitFunctions();
emitRaymath();
emitRaygui();
emitConstants();
emitMain();

fs.writeFileSync(outputCppPath, out, 'utf8');
console.log(`Successfully generated ${outputCppPath} from ${path.basename(inputJsonPath)}.`);
writeCatalog();
