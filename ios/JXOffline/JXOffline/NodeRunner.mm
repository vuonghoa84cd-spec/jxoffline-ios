#import "NodeRunner.h"
#include <NodeMobile/NodeMobile.h>
#include <errno.h>
#include <fcntl.h>
#include <pthread.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>
#include <string>
#include <vector>

struct NodeThreadArgs {
    std::string scriptPath;
    std::string logFile;
};

static void append_native_log(const std::string &logFile, const char *fmt, ...) {
    if (logFile.empty()) return;
    FILE *fp = fopen(logFile.c_str(), "a");
    if (!fp) return;
    va_list ap;
    va_start(ap, fmt);
    vfprintf(fp, fmt, ap);
    va_end(ap);
    fputc('\n', fp);
    fflush(fp);
    fclose(fp);
}

static void *node_thread_entry(void *rawArgs) {
    NodeThreadArgs *args = static_cast<NodeThreadArgs *>(rawArgs);
    std::string scriptPath = args->scriptPath;
    std::string logFile = args->logFile;
    delete args;

    append_native_log(logFile, "[native] node_thread_entry entered script=%s", scriptPath.c_str());

    std::vector<std::string> items = {
        "node",
        "--no-experimental-fetch",
        "--max-old-space-size=256",
        scriptPath,
        "8101",
        "--no-open"
    };

    size_t totalBytes = 0;
    for (const auto &s : items) totalBytes += s.size() + 1;

    char *buffer = static_cast<char *>(calloc(totalBytes, sizeof(char)));
    if (!buffer) {
        append_native_log(logFile, "[native] calloc failed");
        return nullptr;
    }

    // Trailing nullptr keeps argv[argc] == NULL per POSIX / Node.js contract.
    std::vector<char *> argv(items.size() + 1, nullptr);
    char *cursor = buffer;
    for (size_t i = 0; i < items.size(); ++i) {
        memcpy(cursor, items[i].c_str(), items[i].size() + 1);
        argv[i] = cursor;
        cursor += items[i].size() + 1;
    }

    append_native_log(logFile, "[native] calling node_start argc=%zu", items.size());
    int rc = node_start(static_cast<int>(items.size()), argv.data());
    append_native_log(logFile, "[native] node_start returned %d", rc);
    free(buffer);
    return nullptr;
}

@implementation NodeRunner

+ (void)startEngineWithScript:(NSString *)scriptPath
                    duLieuDir:(NSString *)duLieuDir
                       pakDir:(NSString *)pakDir
                     portFile:(NSString *)portFile
                      logFile:(NSString *)logFile {
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        std::string logPath = [logFile UTF8String] ?: "";

        if (!logPath.empty()) {
            int fd = open(logPath.c_str(), O_WRONLY | O_CREAT | O_TRUNC, 0644);
            if (fd >= 0) {
                dup2(fd, STDERR_FILENO);
                dup2(fd, STDOUT_FILENO);
                close(fd);
                setvbuf(stderr, nullptr, _IONBF, 0);
                setvbuf(stdout, nullptr, _IOLBF, 0);
            }
        }

        append_native_log(logPath, "[native] startEngine script=%s", [scriptPath UTF8String] ?: "");
        append_native_log(logPath, "[native] duLieu=%s pak=%s port=%s",
                          [duLieuDir UTF8String] ?: "",
                          [pakDir UTF8String] ?: "",
                          [portFile UTF8String] ?: "");

        setenv("VL_IOS", "1", 1);
        setenv("VL_STORAGE", "json", 1);
        setenv("VL_DU_LIEU", [duLieuDir UTF8String], 1);
        setenv("VL_PAK_DIR", [pakDir UTF8String], 1);
        setenv("VL_PORT_FILE", [portFile UTF8String], 1);
        setenv("VL_LOG_FILE", [logFile UTF8String], 1);
        setenv("NODE_ENV", "production", 1);

        NodeThreadArgs *args = new NodeThreadArgs();
        args->scriptPath = [scriptPath UTF8String] ?: "";
        args->logFile = logPath;

        pthread_attr_t attr;
        pthread_attr_init(&attr);

        // Try 4 MB -> 2 MB -> 1 MB; iOS rejects oversized stacks (e.g. 8 MB) with EINVAL,
        // silently leaving the thread at 512 KB where V8 Ignition overflows.
        const size_t candidates[] = { 4 * 1024 * 1024, 2 * 1024 * 1024, 1 * 1024 * 1024 };
        size_t chosen = 0;
        for (size_t sz : candidates) {
            int r = pthread_attr_setstacksize(&attr, sz);
            append_native_log(logPath, "[native] pthread_attr_setstacksize(%zu) -> %d", sz, r);
            if (r == 0) {
                chosen = sz;
                break;
            }
        }
        append_native_log(logPath, "[native] chosen stackSize=%zu", chosen);
        pthread_attr_setdetachstate(&attr, PTHREAD_CREATE_DETACHED);

        pthread_t thread;
        int cr = pthread_create(&thread, &attr, node_thread_entry, args);
        append_native_log(logPath, "[native] pthread_create -> %d", cr);
        if (cr != 0) {
            delete args;
        }
        pthread_attr_destroy(&attr);
    });
}

@end
