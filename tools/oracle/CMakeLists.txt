cmake_minimum_required(VERSION 3.21)

project(webmips64_oracle LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

# QtMips64 keeps its simulation engine free of Qt/MFC dependencies, so the
# oracle can compile those sources directly.  Override this path when the
# repository layout is different.
set(QTMIPS64_CORE_DIR
    "${CMAKE_CURRENT_SOURCE_DIR}/../../../QtMips64/src/core"
    CACHE PATH "Path to QtMips64/src/core")

if(NOT EXISTS "${QTMIPS64_CORE_DIR}/simulator.h")
    message(FATAL_ERROR
        "No se encontró QtMips64/src/core en '${QTMIPS64_CORE_DIR}'. "
        "Pasá -DQTMIPS64_CORE_DIR=/ruta/a/QtMips64/src/core")
endif()

file(GLOB QTMIPS64_CORE_SOURCES CONFIGURE_DEPENDS
    "${QTMIPS64_CORE_DIR}/*.cpp")

add_executable(webmips64-oracle
    src/main.cpp
    ${QTMIPS64_CORE_SOURCES})

target_include_directories(webmips64-oracle PRIVATE
    "${QTMIPS64_CORE_DIR}")

if(MSVC)
    target_compile_options(webmips64-oracle PRIVATE /W3 /utf-8)
else()
    target_compile_options(webmips64-oracle PRIVATE -Wall -Wextra)
endif()

install(TARGETS webmips64-oracle RUNTIME DESTINATION bin)
