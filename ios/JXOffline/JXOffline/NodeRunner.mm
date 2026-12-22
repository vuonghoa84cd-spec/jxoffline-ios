#import "NodeRunner.h"
#include <NodeMobile/NodeMobile.h>
#include <pthread.h>
#include <stdlib.h>
#include <string.h>
#include <string>
#include <vector>

struct NodeThreadArgs {
    std::string scriptPath;
};

static void *node_thread_entry(void *rawArgs) {
    NodeThreadArgs *args = static_cast<NodeThreadArgs *>(rawArgs);
    std::string arg0 = "node";
    std::string arg1 = args->scriptPath;
    std::string arg2 = "8101";
    std::string arg3 = "--no-open";
    delete args;

    std::vector<std::string> items = {arg0, arg1, arg2, arg3};
    size_t totalBytes = 0;
    for (const auto &s : items) totalBytes += s.size() + 1;

    char *buffer = static_cast<char *>(calloc(totalBytes, sizeof(char)));
    if (!buffer) return nullptr;

    std::vector<char *> argv(items.size());
    char *cursor = buffer;
    for (size_t i = 0; i < items.size(); ++i) {
        memcpy(cursor, items[i].c_str(), items[i].size() + 1);
        argv[i] = cursor;
        cursor += items[i].size() + 1;
    }

    node_start(static_cast<int>(argv.size()), argv.data());
    free(buffer);
    return nullptr;
}

@implementation NodeRunner

+ (void)startEngineWithScript:(NSString *)scriptPath
                    duLieuDir:(NSString *)duLieuDir
                       pakDir:(NSString *)pakDir
                     portFile:(NSString *)portFile {
    static dispatch_once_t onceToken;
    dispatch_once(&onceToken, ^{
        setenv("VL_IOS", "1", 1);
        setenv("VL_STORAGE", "json", 1);
        setenv("VL_DU_LIEU", [duLieuDir UTF8String], 1);
        setenv("VL_PAK_DIR", [pakDir UTF8String], 1);
        setenv("VL_PORT_FILE", [portFile UTF8String], 1);
        setenv("NODE_ENV", "production", 1);

        NodeThreadArgs *args = new NodeThreadArgs();
        args->scriptPath = [scriptPath UTF8String];

        pthread_attr_t attr;
        pthread_attr_init(&attr);
        // Cấp stack 8 MB cho V8/Node trên iOS tránh tràn stack khi nạp ace-items.json
        pthread_attr_setstacksize(&attr, 8 * 1024 * 1024);
        pthread_attr_setdetachstate(&attr, PTHREAD_CREATE_DETACHED);

        pthread_t thread;
        pthread_create(&thread, &attr, node_thread_entry, args);
        pthread_attr_destroy(&attr);
    });
}

@end
