import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

// Made on first use, not on import. `next build` imports this file without the S3 variables.
let client: S3Client | undefined;

function getClient(): S3Client {
  client ??= new S3Client({
    endpoint: requireEnv("S3_ENDPOINT"),
    region: requireEnv("S3_REGION"),
    credentials: {
      accessKeyId: requireEnv("S3_ACCESS_KEY_ID"),
      secretAccessKey: requireEnv("S3_SECRET_ACCESS_KEY"),
    },
    // MinIO wants http://host/bucket/key, not http://bucket.host/key.
    forcePathStyle: true,
  });
  return client;
}

export async function putObject(
  key: string,
  body: string | Uint8Array,
  contentType: string,
): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: requireEnv("S3_BUCKET"),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function getObjectText(key: string): Promise<string> {
  const result = await getClient().send(
    new GetObjectCommand({ Bucket: requireEnv("S3_BUCKET"), Key: key }),
  );
  if (!result.Body) {
    throw new Error(`Object ${key} has no body`);
  }
  return result.Body.transformToString();
}
