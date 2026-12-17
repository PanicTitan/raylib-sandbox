#pragma once
// Test mock of embind that CAPTURES bound functions so a native test can call them.
#include <any>
#include <map>
#include <string>
namespace emscripten {
inline std::map<std::string, std::any>& fn_table() { static std::map<std::string, std::any> t; return t; }
template <typename T> struct value_object {
    value_object(const char*) {}
    template <typename F> value_object& field(const char*, F) { return *this; }
};
template <typename T> struct class_ { class_(const char*) {} };
template <typename T> void register_vector(const char*) {}
template <typename F> void function(const char* n, F f) { fn_table()[n] = std::any(f); }
template <typename T> void constant(const char*, const T&) {}
}
#define EMSCRIPTEN_BINDINGS(name) static void name##_fn(); \
  static struct name##_reg { name##_reg() { name##_fn(); } } name##_inst; \
  static void name##_fn()
