#ifndef NodeRunner_h
#define NodeRunner_h

#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

@interface NodeRunner : NSObject

+ (void)startEngineWithScript:(NSString *)scriptPath
                    duLieuDir:(NSString *)duLieuDir
                       pakDir:(NSString *)pakDir
                     portFile:(NSString *)portFile
                      logFile:(NSString *)logFile;

@end

NS_ASSUME_NONNULL_END

#endif
