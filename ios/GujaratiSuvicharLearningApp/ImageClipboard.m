#import <React/RCTBridgeModule.h>

@interface ImageClipboard : NSObject <RCTBridgeModule>
@end

@implementation ImageClipboard

RCT_EXPORT_MODULE();

RCT_EXPORT_METHOD(writeBase64Image:(NSString *)base64
                  fileName:(NSString *)fileName
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject)
{
  if (fileName.length == 0 || [fileName containsString:@"/"] || [fileName containsString:@".."]) {
    reject(@"NAME_ERR", @"Invalid file name", nil);
    return;
  }

  NSData *data = [[NSData alloc] initWithBase64EncodedString:base64 options:0];
  if (data == nil || data.length == 0) {
    reject(@"DECODE_ERR", @"Failed to decode image", nil);
    return;
  }

  NSString *dir = [NSTemporaryDirectory() stringByAppendingPathComponent:@"quote_images"];
  NSError *dirError = nil;
  [[NSFileManager defaultManager] createDirectoryAtPath:dir
                            withIntermediateDirectories:YES
                                             attributes:nil
                                                  error:&dirError];
  if (dirError != nil) {
    reject(@"WRITE_ERR", dirError.localizedDescription, dirError);
    return;
  }

  NSString *path = [dir stringByAppendingPathComponent:fileName];
  NSError *writeError = nil;
  if (![data writeToFile:path options:NSDataWritingAtomic error:&writeError]) {
    reject(@"WRITE_ERR", writeError.localizedDescription, writeError);
    return;
  }

  resolve(path);
}

@end
