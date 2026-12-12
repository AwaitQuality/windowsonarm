import { S3Client } from "@aws-sdk/client-s3";

interface R2ClientConfig {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
}

/**
 * An S3 client for R2 that never touches the filesystem.
 *
 * The Worker is bundled with the AWS SDK's Node.js runtime config. For every
 * setting the caller leaves unset, that config looks in AWS_* environment
 * variables and then in ~/.aws/config and ~/.aws/credentials. Under the
 * Worker's nodejs_compat layer `fs.readFile` throws "not implemented" instead
 * of failing with ENOENT, so the SDK's fallback chain aborts and presigning
 * fails with "Failed to prepare upload". Setting region and credentials alone
 * is not enough: each option below is one the SDK would otherwise resolve from
 * those files, so all of them have to be given here.
 */
export function createR2Client({
  endpoint,
  accessKeyId,
  secretAccessKey,
}: R2ClientConfig): S3Client {
  return new S3Client({
    region: "auto",
    endpoint,
    credentials: { accessKeyId, secretAccessKey },
    // Since @aws-sdk/client-s3 3.729 the SDK adds a CRC32 checksum to every
    // PutObject by default. For a presigned URL it is computed at signing
    // time, over an empty body, and baked into the query string
    // (x-amz-checksum-crc32=AAAAAA==). R2 then rejects the browser's real
    // upload, and with it the whole "Request an app" submission.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    // R2 has no FIPS, dual-stack, S3 Express, ARN or SigV4a endpoints.
    useFipsEndpoint: false,
    useDualstackEndpoint: false,
    useArnRegion: false,
    disableS3ExpressSessionAuth: true,
    sigv4aSigningRegionSet: [],
    authSchemePreference: [],
    defaultsMode: "legacy",
    retryMode: "standard",
    maxAttempts: 3,
    userAgentAppId: "windowsonarm",
  });
}
