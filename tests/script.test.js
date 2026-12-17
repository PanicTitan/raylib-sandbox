// Tests for the script-preparation code in main.js (section 7). No browser needed.
// Run from the project root:  node tests/script.test.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'main.js'), 'utf8');
const examplesSrc = fs.readFileSync(path.join(root, 'examples.js'), 'utf8');

const a = main.indexOf('const INCLUDE_RE');
const b = main.indexOf('//----------------------------------------------------------------------------------\n// 8. Running a script');
const LOOP_LIMIT_MS = 50;
const lib = new Function('LOOP_LIMIT_MS', 'performance',
    main.slice(a, b) + '\nreturn { maskNonCode, guardLoops, transformRaylibCode, prepareScript, findSyntaxError, loopGuard, armLoopGuard };');
const T = lib(LOOP_LIMIT_MS, performance);
const EXAMPLES = new Function(examplesSrc + '\nreturn EXAMPLES;')();

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} ${extra}`); };
const parses = (code) => { try { new Function('__loopGuard', code); return true; } catch (e) { return false; } };
const wrap = (body) => `function main(){ InitWindow(800,450,"t"); while (!WindowShouldClose()) { ${body} } CloseWindow(); }`;

// 1. bundled examples: split into draw()/cleanup(), still valid JS, and guarded
check('examples list has unique ids', new Set(EXAMPLES.map(e => e.id)).size === EXAMPLES.length, `(${EXAMPLES.length})`);
for (const ex of EXAMPLES) {
    const out = T.prepareScript(ex.code);
    check(`example "${ex.id}"`, /globalThis\.draw = /.test(out) && /globalThis\.cleanup = /.test(out) && parses(out) && T.findSyntaxError(ex.code) === null);
}

// 2. delimiters inside strings / comments / templates must not end the loop early
const cases = {
    'brace in string':        wrap('DrawText("Use {WASD} }}", 10, 10, 20, RED);'),
    'brace in line comment':  wrap('// closes here }\n BeginDrawing();'),
    'brace in block comment': wrap('/* } */ BeginDrawing();'),
    'escaped quote + brace':  wrap('DrawText("say \\"}\\"", 1, 1, 10, RED);'),
    'template literal ${}':   wrap('const s = `a ${ {x:1}.x } }`; DrawText(s,1,1,10,RED);'),
};
for (const [name, code] of Object.entries(cases)) {
    const out = T.prepareScript(code);
    check(name, parses(out) && /globalThis\.cleanup = \(\) => \{\s*CloseWindow\(\);/.test(out));
}
check('loop header in a comment is ignored',
    /globalThis\.draw = \(\) => \{ BeginDrawing\(\); \}/.test(T.prepareScript('// while (!WindowShouldClose()) {\n' + wrap('BeginDrawing();'))));
check('#include lines are dropped', !/#include/.test(T.prepareScript('#include "raylib.h"\n' + wrap('BeginDrawing();'))));

// 3. loop guard insertion
const g = (code) => T.guardLoops(code);
check('guards while/for/do bodies', (g('while(a){x();} for(;;){y();} do{z();}while(b);').match(/__loopGuard\(\)/g) || []).length === 3);
check('main loop is not guarded', !/__loopGuard/.test(g('while (!WindowShouldClose()) { x(); }')));
check('loops in strings/comments are ignored', !/__loopGuard/.test(g('const s = "while(x){}"; // for(;;){}\n')));
check('brace-less loop is left alone', !/__loopGuard/.test(g('for (let i=0;i<3;i++) x();')));
check('nested parens in header', /for \(let i = f\(\(1\)\); i < g\(2\); i\+\+\) \{ __loopGuard/.test(g('for (let i = f((1)); i < g(2); i++) { x(); }')));

// 4. the guard really stops an infinite loop (and lets a short one finish)
const run = (code) => { T.armLoopGuard(); new Function('__loopGuard', T.guardLoops(code))(T.loopGuard); };
let threw = false, t0 = Date.now();
try { run('while (true) { }'); } catch (e) { threw = /Infinite loop/.test(e.message); }
check('while(true) is aborted', threw, `(${Date.now() - t0} ms, limit ${LOOP_LIMIT_MS} ms)`);
threw = false;
try { run('for (;;) { let x = 1; }'); } catch (e) { threw = /Infinite loop/.test(e.message); }
check('for(;;) is aborted', threw);
threw = false;
try { run('let s = 0; for (let i = 0; i < 1e6; i++) { s += i; }'); } catch (e) { threw = true; }
check('a normal long loop is not aborted', !threw);

// 5. syntax diagnostics
const e1 = T.findSyntaxError('function main() {\n  let a = 1;\n  let b = ;\n}');
check('syntax error: reports line 3', e1 && e1.line === 3, e1 ? `(${e1.message})` : '');
const e2 = T.findSyntaxError('function main() {\n  while (true) {\n    DrawText("}", 1, 1, 10, RED);\n');
check('unclosed block: reported near the end', e2 && /missing 2 closing '\}'/.test(e2.message) , e2 ? `(${e2.message})` : '');
check('valid script -> null', T.findSyntaxError(wrap('BeginDrawing();')) === null);

process.exit(failed ? 1 : 0);
