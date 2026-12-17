cmake_minimum_required(VERSION 3.16)
project(RaylibSandbox LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

if(EMSCRIPTEN)
    set(PLATFORM "Web" CACHE STRING "Raylib platform target" FORCE)
    set(GRAPHICS "GRAPHICS_API_OPENGL_ES2" CACHE STRING "Graphics API" FORCE)
else()
    set(BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
endif()

add_subdirectory(deps/raylib)

find_program(NODE_EXECUTABLE node REQUIRED)

set(RAYLIB_API_JSON "${CMAKE_SOURCE_DIR}/deps/raylib/tools/rlparser/output/raylib_api.json" CACHE FILEPATH "raylib_api.json used to generate the bindings")
set(GENERATED_BINDINGS "${CMAKE_BINARY_DIR}/generated/bindings.cpp")
set(GENERATED_CATALOG  "${CMAKE_BINARY_DIR}/api_catalog.json")
add_custom_command(
    OUTPUT "${GENERATED_BINDINGS}" "${GENERATED_CATALOG}"
    COMMAND ${CMAKE_COMMAND} -E make_directory "${CMAKE_BINARY_DIR}/generated"
    COMMAND ${NODE_EXECUTABLE} "${CMAKE_SOURCE_DIR}/generate_bindings.js"
            "${RAYLIB_API_JSON}" "${GENERATED_BINDINGS}" "${GENERATED_CATALOG}"
    DEPENDS "${CMAKE_SOURCE_DIR}/generate_bindings.js"
            "${RAYLIB_API_JSON}"
            "${CMAKE_SOURCE_DIR}/deps/raylib/src/raymath.h"
            "${CMAKE_SOURCE_DIR}/deps/raygui/src/raygui.h"
    COMMENT "Generating bindings.cpp and api_catalog.json"
    VERBATIM
)

add_executable(sandbox "${GENERATED_BINDINGS}" "${GENERATED_CATALOG}")
target_include_directories(sandbox PRIVATE "${CMAKE_SOURCE_DIR}" deps/raygui/src)
target_link_libraries(sandbox PRIVATE raylib)

if(EMSCRIPTEN)
    target_link_options(sandbox PRIVATE
        --bind
        -fexceptions
        -sALLOW_MEMORY_GROWTH=1
        -sUSE_GLFW=3
        -sMIN_WEBGL_VERSION=1
        -sMAX_WEBGL_VERSION=1
        -sGL_ENABLE_GET_PROC_ADDRESS=1
        # MODULARIZE + EXPORT_NAME turn sandbox.js into a factory (window.createSandboxModule(config) -> Promise<Module>) instead of a script that auto-instantiates a single global Module on load. main.js calls the factory itself, once per "engine instance", on first load, and again on Reset / example change, so a full WASM heap + GL context can be thrown away and recreated instead of reusing one that may be corrupted.
        -sMODULARIZE=1
        -sEXPORT_NAME=createSandboxModule
        "--embed-file" "${CMAKE_SOURCE_DIR}/resources@resources"
    )
    target_compile_options(sandbox PRIVATE -fexceptions)
    set_target_properties(sandbox PROPERTIES SUFFIX ".js")

    file(GLOB_RECURSE SANDBOX_RESOURCE_FILES CONFIGURE_DEPENDS "${CMAKE_SOURCE_DIR}/resources/*")
    set_target_properties(sandbox PROPERTIES LINK_DEPENDS "${SANDBOX_RESOURCE_FILES}")

    # Copy the static front-end next to sandbox.js/.wasm so build/ is a complete site, (api_catalog.json is already generated into the build directory).
    set(SANDBOX_WEB_FILES index.html main.js examples.js style.css)
    list(TRANSFORM SANDBOX_WEB_FILES PREPEND "${CMAKE_SOURCE_DIR}/" OUTPUT_VARIABLE SANDBOX_WEB_PATHS)
    add_custom_command(TARGET sandbox POST_BUILD
        COMMAND ${CMAKE_COMMAND} -E copy_if_different ${SANDBOX_WEB_PATHS} "${CMAKE_BINARY_DIR}/"
        COMMENT "Copying front-end files to the build directory"
    )
else()
    target_compile_options(sandbox PRIVATE -fexceptions)
endif()
