//----------------------------------------------------------------------------------
//
//   sandbox_runtime - hand-written C++ runtime behind the generated bindings.cpp
//
//   WHAT IT DOES
//       raylib types that own memory (Image, Model, Shader, Sound...) can't cross the JS boundary, so JS only holds a small "handle" struct and the real raylib struct stays here, in a registry. Everything in this file exists to make that safe:
//
//         - handle adapters  : WrapImage()/UnwrapImage() ... (JS handle <-> raylib struct)
//         - ResourceRegistry : owns each raylib struct and guarantees it is freed ONCE
//         - safe wrappers    : window/drawing calls a user script must not break
//         - lifecycle        : InitRuntime() / ResetSandboxResources() / DisposeRuntime()
//
//   RULES OF THUMB (read before editing)
//       - Whatever is Unloaded by the script must be removed from its registry (take()), otherwise the reset at the end frees it a second time.
//       - In-place raylib calls (ImageResize(&img)...) must write back with update(), never store() - store() creates a NEW entry (= double free later).
//       - bindings.cpp is generated from raylib_api.json; hand-written logic goes HERE.
//
//   This header is meant to be included by exactly one translation unit (bindings.cpp).
//
//----------------------------------------------------------------------------------

#pragma once

#include "raylib.h"
#include "raymath.h"
#define RAYGUI_IMPLEMENTATION
#include "raygui.h"

#include <cstdint>
#include <cstdio>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <vector>

//----------------------------------------------------------------------------------
// ResourceRegistry: handle -> raylib struct table
//----------------------------------------------------------------------------------
template <typename T>
class ResourceRegistry {
public:
    using Handle = uint32_t;

    // identity_key (optional): GL id / buffer pointer of the resource. Wrapping the SAME resource twice (e.g. a Font returned by two calls) then yields the same handle.
    Handle store(const T &value, uint64_t identity_key = 0) {
        if (identity_key != 0) {
            auto it = by_identity_.find(identity_key);
            if (it != by_identity_.end() && table_.count(it->second)) {
                table_[it->second] = value;
                return it->second;
            }
        }
        // ids only grow: a stale JS handle can never alias a new object
        Handle h = next_id_++;
        table_[h] = value;
        if (identity_key != 0)
            by_identity_[identity_key] = h;
        return h;
    }

    // Overwrite the value of an EXISTING handle (used after in-place raylib calls).
    bool update(Handle h, const T &value) {
        auto it = table_.find(h);
        if (it == table_.end())
            return false;
        it->second = value;
        return true;
    }

    bool has(Handle h) const { return h != 0 && table_.count(h) != 0; }
    T get(Handle h) const {
        auto it = table_.find(h);
        return (it != table_.end()) ? it->second : T{};
    }
    T &get_ref(Handle h) { return table_.at(h); }
    // forget WITHOUT unloading (ownership moved elsewhere)
    void release(Handle h) {
        table_.erase(h);
    }

    // Remove and hand the value back to the caller, who must unload it.
    bool take(Handle h, T *out) {
        auto it = table_.find(h);
        if (it == table_.end())
            return false;
        if (out)
            *out = it->second;
        table_.erase(it);
        return true;
    }

    // Unload everything still registered (script forgot to, or reset/dispose).
    template <typename UnloadFn>
    void free_all(UnloadFn &&unload) {
        for (auto &kv : table_)
            unload(kv.second);
        table_.clear();
        by_identity_.clear();
    }

private:
    std::unordered_map<Handle, T> table_;
    std::unordered_map<uint64_t, Handle> by_identity_;
    Handle next_id_ = 1;
};

//----------------------------------------------------------------------------------
// Types and Structures Definition
//----------------------------------------------------------------------------------
// What JS sees: the __handle plus a few read-only fields copied at wrap time.
struct JsImage {
    uint32_t __handle = 0;
    int width = 0;
    int height = 0;
    int mipmaps = 1;
    int format = 0;
};
struct JsFont {
    uint32_t __handle = 0;
    int baseSize = 0;
    int glyphCount = 0;
    int glyphPadding = 0;
    Texture2D texture{};
};
struct JsShader {
    uint32_t __handle = 0;
    unsigned int id = 0;
};
struct JsMesh {
    uint32_t __handle = 0;
    int vertexCount = 0;
    int triangleCount = 0;
    unsigned int vaoId = 0;
};
struct JsModel {
    uint32_t __handle = 0;
    Matrix transform{};
    int meshCount = 0;
    int materialCount = 0;
};
struct JsSound {
    uint32_t __handle = 0;
    unsigned int frameCount = 0;
};
struct JsMusic {
    uint32_t __handle = 0;
    unsigned int frameCount = 0;
    bool looping = false;
    int ctxType = 0;
};
struct JsWave {
    uint32_t __handle = 0;
    unsigned int frameCount = 0;
    unsigned int sampleRate = 0;
    unsigned int sampleSize = 0;
    unsigned int channels = 0;
};
struct JsModelAnimation {
    uint32_t __handle = 0;
    unsigned int boneCount = 0;
    int keyframeCount = 0;
    std::string name = "";
};

// Results for functions that return through C out-pointers (JS gets a value instead).
struct LineCollisionResult {
    bool hit;
    Vector2 point;
};
struct Vector3Pair {
    Vector3 v1;
    Vector3 v2;
};
struct AxisAngle {
    Vector3 axis;
    float angle;
};
struct MatrixDecomposed {
    Vector3 translation;
    Quaternion rotation;
    Vector3 scale;
};

//----------------------------------------------------------------------------------
// Global Variables Definition
//----------------------------------------------------------------------------------
static ResourceRegistry<Image> &image_registry() {
    static ResourceRegistry<Image> r;
    return r;
}
static ResourceRegistry<Font> &font_registry() {
    static ResourceRegistry<Font> r;
    return r;
}
static ResourceRegistry<Shader> &shader_registry() {
    static ResourceRegistry<Shader> r;
    return r;
}
static ResourceRegistry<Mesh> &mesh_registry() {
    static ResourceRegistry<Mesh> r;
    return r;
}
static ResourceRegistry<Model> &model_registry() {
    static ResourceRegistry<Model> r;
    return r;
}
static ResourceRegistry<Sound> &sound_registry() {
    static ResourceRegistry<Sound> r;
    return r;
}
static ResourceRegistry<Music> &music_registry() {
    static ResourceRegistry<Music> r;
    return r;
}
static ResourceRegistry<Wave> &wave_registry() {
    static ResourceRegistry<Wave> r;
    return r;
}
static ResourceRegistry<ModelAnimation> &anim_registry() {
    static ResourceRegistry<ModelAnimation> r;
    return r;
}

// Textures are plain value structs in JS, so only their GL ids are tracked (for cleanup).
static std::unordered_set<unsigned int> g_alive_texture_ids;
static std::unordered_set<unsigned int> g_alive_rendertexture_ids;
// files a script saved (removed on reset)
static std::unordered_set<std::string> g_vfs_written_files;
// LoadSoundAlias() results (share sample data)
static std::unordered_set<const void *> g_sound_alias_buffers;
static bool g_drawing_active = false;
static bool g_runtime_ready = false;

//----------------------------------------------------------------------------------
// Module Functions Definition: handle adapters (raylib struct <-> JS handle)
// Unwrap*() of an unknown/unloaded handle returns an empty stub, so a stale JS object draws nothing instead of touching freed memory.
//----------------------------------------------------------------------------------
static JsImage WrapImage(const Image &img) {
    return JsImage{
        image_registry().store(img),
        img.width,
        img.height,
        img.mipmaps,
        img.format,
    };
}
static Image UnwrapImage(const JsImage &j) {
    if (image_registry().has(j.__handle))
        return image_registry().get(j.__handle);
    return Image{
        nullptr,
        j.width,
        j.height,
        j.mipmaps,
        j.format,
    };
}

static JsFont WrapFont(const Font &f) {
    return JsFont{
        font_registry().store(f, f.texture.id),
        f.baseSize,
        f.glyphCount,
        f.glyphPadding,
        f.texture,
    };
}
static Font UnwrapFont(const JsFont &j) {
    if (font_registry().has(j.__handle))
        return font_registry().get(j.__handle);
    return ::GetFontDefault();
}

static JsShader WrapShader(const Shader &s) {
    return JsShader{
        shader_registry().store(s, s.id),
        s.id,
    };
}
static Shader UnwrapShader(const JsShader &j) {
    if (shader_registry().has(j.__handle))
        return shader_registry().get(j.__handle);
    Shader s{};
    s.id = j.id;
    return s;
}

static JsMesh WrapMesh(const Mesh &m) {
    return JsMesh{
        mesh_registry().store(m, m.vaoId),
        m.vertexCount,
        m.triangleCount,
        m.vaoId,
    };
}
static Mesh UnwrapMesh(const JsMesh &j) {
    if (mesh_registry().has(j.__handle))
        return mesh_registry().get(j.__handle);
    Mesh m{};
    m.vertexCount = j.vertexCount;
    m.triangleCount = j.triangleCount;
    m.vaoId = j.vaoId;
    return m;
}

static JsModel WrapModel(const Model &m) {
    return JsModel{
        model_registry().store(m),
        m.transform,
        m.meshCount,
        m.materialCount,
    };
}
static Model UnwrapModel(const JsModel &j) {
    if (model_registry().has(j.__handle))
        return model_registry().get(j.__handle);
    Model m{};
    m.transform = j.transform;
    m.meshCount = j.meshCount;
    m.materialCount = j.materialCount;
    return m;
}

static JsSound WrapSound(const Sound &s) {
    return JsSound{
        sound_registry().store(s, reinterpret_cast<uint64_t>(s.stream.buffer)),
        s.frameCount,
    };
}
static Sound UnwrapSound(const JsSound &j) {
    if (sound_registry().has(j.__handle))
        return sound_registry().get(j.__handle);
    Sound s{};
    s.frameCount = j.frameCount;
    return s;
}

static JsMusic WrapMusic(const Music &m) {
    return JsMusic{
        music_registry().store(m, reinterpret_cast<uint64_t>(m.stream.buffer)),
        m.frameCount,
        m.looping,
        m.ctxType,
    };
}
static Music UnwrapMusic(const JsMusic &j) {
    if (music_registry().has(j.__handle))
        return music_registry().get(j.__handle);
    Music m{};
    m.frameCount = j.frameCount;
    m.looping = j.looping;
    m.ctxType = j.ctxType;
    return m;
}

static JsWave WrapWave(const Wave &w) {
    return JsWave{
        wave_registry().store(w),
        w.frameCount,
        w.sampleRate,
        w.sampleSize,
        w.channels,
    };
}
static Wave UnwrapWave(const JsWave &j) {
    if (wave_registry().has(j.__handle))
        return wave_registry().get(j.__handle);
    Wave w{};
    w.frameCount = j.frameCount;
    w.sampleRate = j.sampleRate;
    w.sampleSize = j.sampleSize;
    w.channels = j.channels;
    return w;
}

static JsModelAnimation WrapModelAnimation(const ModelAnimation &a) {
    return JsModelAnimation{
        anim_registry().store(a),
        a.boneCount,
        a.keyframeCount,
        std::string(a.name),
    };
}
static ModelAnimation UnwrapModelAnimation(const JsModelAnimation &j) {
    if (anim_registry().has(j.__handle))
        return anim_registry().get(j.__handle);
    ModelAnimation a{};
    a.boneCount = j.boneCount;
    a.keyframeCount = j.keyframeCount;
    return a;
}

//----------------------------------------------------------------------------------
// Module Functions Definition: safe window/drawing wrappers
// A script's CloseWindow()/WindowShouldClose() must never tear down the real canvas / GL context (that would brick the sandbox until a page reload), so they are no-ops.
// The real teardown is DisposeRuntime(), which only the page itself can call.
//----------------------------------------------------------------------------------
void SafeBeginDrawing() {
    if (!g_drawing_active) {
        ::BeginDrawing();
        g_drawing_active = true;
    }
}
void SafeEndDrawing() {
    if (g_drawing_active) {
        ::EndDrawing();
        g_drawing_active = false;
    }
}

void SafeInitWindow(int width, int height, std::string title) {
    if (!::IsWindowReady())
        ::InitWindow(width, height, title.c_str());
    else {
        ::SetWindowSize(width, height);
        ::SetWindowTitle(title.c_str());
    }
}

void SafeCloseWindow() {}
bool SafeWindowShouldClose() { return false; }

// The browser drives the frame rate (requestAnimationFrame), not raylib.
void SafeSetTargetFPS(int fps) { (void)fps; }

//----------------------------------------------------------------------------------
// Module Functions Definition: cleanup and runtime lifecycle
//   InitRuntime()           once after the WASM loads: opens the real window + audio device
//   ResetSandboxResources() between script runs: unloads everything the script left behind
//   DisposeRuntime()        page unload: reset + close window + audio device
//----------------------------------------------------------------------------------

// Frees what LoadModelAnimations() allocated for ONE animation. Not ::UnloadModelAnimations(&a, 1): that also frees its first argument (the whole array in raylib's own usage) and &a points into the registry table, not at a heap block.
static void FreeModelAnimationData(ModelAnimation &a) {
    if (a.keyframePoses == nullptr)
        return;
    for (int i = 0; i < a.keyframeCount; ++i)
        ::MemFree(a.keyframePoses[i]);
    ::MemFree(a.keyframePoses);
    a.keyframePoses = nullptr;
}

// An alias shares the source's samples: unloading it must free only its own buffer.
static void UnloadSoundOrAlias(const Sound &s) {
    if (g_sound_alias_buffers.erase(s.stream.buffer))
        ::UnloadSoundAlias(s);
    else
        ::UnloadSound(s);
}

void cleanup_all_leaked_resources() {
    SafeEndDrawing();

    anim_registry().free_all([](ModelAnimation &a) { FreeModelAnimationData(a); });
    model_registry().free_all([](Model &m) { ::UnloadModel(m); });
    mesh_registry().free_all([](Mesh &m) { ::UnloadMesh(m); });
    shader_registry().free_all([](Shader &s) { ::UnloadShader(s); });
    sound_registry().free_all([](Sound &s) { UnloadSoundOrAlias(s); });
    g_sound_alias_buffers.clear();
    music_registry().free_all([](Music &m) { ::UnloadMusicStream(m); });
    wave_registry().free_all([](Wave &w) { ::UnloadWave(w); });
    font_registry().free_all([](Font &f) {
        if (f.texture.id != ::GetFontDefault().texture.id)
            ::UnloadFont(f);
    });
    image_registry().free_all([](Image &img) { ::UnloadImage(img); });

    for (unsigned int id : g_alive_texture_ids) {
        Texture2D t{};
        t.id = id;
        ::UnloadTexture(t);
    }
    for (unsigned int id : g_alive_rendertexture_ids) {
        RenderTexture2D rt{};
        rt.id = id;
        ::UnloadRenderTexture(rt);
    }
    g_alive_texture_ids.clear();
    g_alive_rendertexture_ids.clear();

    for (const auto &path : g_vfs_written_files)
        std::remove(path.c_str());
    g_vfs_written_files.clear();
}

bool InitRuntime() {
    if (g_runtime_ready)
        return true;
    if (!::IsWindowReady())
        ::InitWindow(800, 450, "Raylib Web Sandbox");
    if (!::IsAudioDeviceReady())
        ::InitAudioDevice();
    g_runtime_ready = true;
    return true;
}

bool DisposeRuntime() {
    cleanup_all_leaked_resources();
    if (g_runtime_ready) {
        if (::IsAudioDeviceReady())
            ::CloseAudioDevice();
        // the one real CloseWindow() in the sandbox
        ::CloseWindow();
    }
    g_runtime_ready = false;
    return true;
}

//----------------------------------------------------------------------------------
// Module Functions Definition: tracked loaders / unloaders
// Textures are tracked by GL id; handle types use the registries above.
//----------------------------------------------------------------------------------
Texture2D TrackedLoadTexture(std::string path) {
    Texture2D t = ::LoadTexture(path.c_str());
    if (t.id != 0)
        g_alive_texture_ids.insert(t.id);
    return t;
}

Texture2D TrackedLoadTextureFromImage(JsImage img) {
    Texture2D t = ::LoadTextureFromImage(UnwrapImage(img));
    if (t.id != 0)
        g_alive_texture_ids.insert(t.id);
    return t;
}

RenderTexture2D TrackedLoadRenderTexture(int w, int h) {
    RenderTexture2D rt = ::LoadRenderTexture(w, h);
    if (rt.id != 0)
        g_alive_rendertexture_ids.insert(rt.id);
    return rt;
}

void TrackedUnloadTexture(Texture2D t) {
    if (g_alive_texture_ids.erase(t.id))
        ::UnloadTexture(t);
}
void TrackedUnloadRenderTexture(RenderTexture2D rt) {
    if (g_alive_rendertexture_ids.erase(rt.id))
        ::UnloadRenderTexture(rt);
}

// LoadModelFromMesh() moves ownership of the mesh into the model: forget the standalone mesh so it is not freed twice (once by UnloadModel, once by the registry cleanup).
JsModel TrackedLoadModelFromMesh(JsMesh mesh) {
    Model m = ::LoadModelFromMesh(UnwrapMesh(mesh));
    mesh_registry().release(mesh.__handle);
    return WrapModel(m);
}

JsSound TrackedLoadSoundAlias(JsSound source) {
    Sound alias = ::LoadSoundAlias(UnwrapSound(source));
    if (alias.stream.buffer != nullptr)
        g_sound_alias_buffers.insert(alias.stream.buffer);
    return WrapSound(alias);
}

// Serves both UnloadSound() and UnloadSoundAlias() (see OVERRIDES in generate_bindings.js).
void TrackedUnloadSound(JsSound sound) {
    Sound raw{};
    if (sound_registry().take(sound.__handle, &raw))
        UnloadSoundOrAlias(raw);
}

// UpdateTexture*() take a raw `const void *pixels`; JS passes the Image handle instead.
void TrackedUpdateTexture(Texture2D texture, JsImage image) {
    Image img = UnwrapImage(image);
    if (img.data != nullptr)
        ::UpdateTexture(texture, img.data);
}

void TrackedUpdateTextureRec(Texture2D texture, Rectangle rec, JsImage image) {
    Image img = UnwrapImage(image);
    if (img.data != nullptr)
        ::UpdateTextureRec(texture, rec, img.data);
}

//----------------------------------------------------------------------------------
// Module Functions Definition: helpers for functions with pointer parameters
// (embind can't pass C pointers, so JS gets "return the new value" versions)
//----------------------------------------------------------------------------------
Camera3D ManagedUpdateCamera(Camera3D cam, int mode) {
    ::UpdateCamera(&cam, mode);
    return cam;
}
Camera3D ManagedUpdateCameraPro(Camera3D cam, Vector3 movement, Vector3 rotation, float zoom) {
    ::UpdateCameraPro(&cam, movement, rotation, zoom);
    return cam;
}

template <typename T>
static void SetUniform(const JsShader &s, int loc, T value, int type) {
    ::SetShaderValue(UnwrapShader(s), loc, &value, type);
}
void SetShaderValueFloat(JsShader s, int loc, float v) {
    SetUniform(s, loc, v, SHADER_UNIFORM_FLOAT);
}
void SetShaderValueVec2(JsShader s, int loc, Vector2 v) {
    SetUniform(s, loc, v, SHADER_UNIFORM_VEC2);
}
void SetShaderValueVec3(JsShader s, int loc, Vector3 v) {
    SetUniform(s, loc, v, SHADER_UNIFORM_VEC3);
}
void SetShaderValueVec4(JsShader s, int loc, Vector4 v) {
    SetUniform(s, loc, v, SHADER_UNIFORM_VEC4);
}
void SetShaderValueInt(JsShader s, int loc, int v) {
    SetUniform(s, loc, v, SHADER_UNIFORM_INT);
}

Vector3Pair OrthoNormalizeVector3Pair(Vector3 v1, Vector3 v2) {
    ::Vector3OrthoNormalize(&v1, &v2);
    return {
        v1,
        v2,
    };
}

AxisAngle QuaternionToAxisAngleValue(Quaternion q) {
    Vector3 axis{};
    float angle = 0.0f;
    ::QuaternionToAxisAngle(q, &axis, &angle);
    return {
        axis,
        angle,
    };
}

MatrixDecomposed MatrixDecomposeValue(Matrix mat) {
    Vector3 translation{};
    Quaternion rotation{};
    Vector3 scale{};
    ::MatrixDecompose(mat, &translation, &rotation, &scale);
    return {
        translation,
        rotation,
        scale,
    };
}

// GuiSetFont/GuiGetFont carry a Font (a handle type), so they are written by hand.
void Wrap_GuiSetFont(JsFont font) { ::GuiSetFont(UnwrapFont(font)); }
JsFont Wrap_GuiGetFont() { return WrapFont(::GuiGetFont()); }

//----------------------------------------------------------------------------------
// Module Functions Definition: virtual file system helpers
// Scripts can save/load text in the in-memory FS; saved files are removed on reset.
//----------------------------------------------------------------------------------
bool SafeSaveFileText(std::string fileName, std::string text) {
    bool ok = ::SaveFileText(fileName.c_str(), text.c_str());
    if (ok)
        g_vfs_written_files.insert(fileName);
    return ok;
}

std::string SafeLoadFileText(std::string fileName) {
    if (!::FileExists(fileName.c_str()))
        return "";
    char *t = ::LoadFileText(fileName.c_str());
    if (!t)
        return "";
    std::string s(t);
    ::UnloadFileText(t);
    return s;
}

bool SafeFileExists(std::string fileName) {
    return ::FileExists(fileName.c_str());
}
