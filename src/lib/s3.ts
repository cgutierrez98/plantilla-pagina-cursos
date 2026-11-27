import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export const MATERIALS_BUCKET = process.env.MINIO_BUCKET_MATERIALS || 'course-materials';
export const CERTIFICATES_BUCKET = process.env.MINIO_BUCKET_CERTIFICATES || 'certificates';

const region = process.env.MINIO_REGION || 'eu-west-1';
const accessKeyId = process.env.MINIO_ROOT_USER || '';
const secretAccessKey = process.env.MINIO_ROOT_PASSWORD || '';

const internalEndpoint = process.env.MINIO_INTERNAL_ENDPOINT || 'http://minio:9000';
const publicEndpoint = process.env.MINIO_PUBLIC_ENDPOINT || 'http://localhost:9000';

/**
 * Cliente interno para operaciones servidor -> MinIO dentro de la red Docker.
 */
export const s3Internal = new S3Client({
  endpoint: internalEndpoint,
  region,
  forcePathStyle: true,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

/**
 * Cliente dedicado exclusivamente a firmar URLs presignadas con el host accesible desde el navegador.
 * Evita errores de SignatureDoesNotMatch cuando el host interno (minio:9000) difiere del público (localhost:9000).
 */
const s3PublicSigner = new S3Client({
  endpoint: publicEndpoint,
  region,
  forcePathStyle: true,
  credentials: {
    accessKeyId,
    secretAccessKey,
  },
});

export async function uploadObject(
  bucket: string,
  key: string,
  body: Buffer | Uint8Array,
  contentType: string
): Promise<void> {
  await s3Internal.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
}

export async function deleteObject(bucket: string, key: string): Promise<void> {
  await s3Internal.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export async function objectExists(bucket: string, key: string): Promise<boolean> {
  try {
    await s3Internal.send(
      new HeadObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );
    return true;
  } catch {
    return false;
  }
}

export async function getPresignedDownloadUrl(
  bucket: string,
  key: string,
  options?: {
    expiresIn?: number;
    downloadFilename?: string;
    contentType?: string;
  }
): Promise<string> {
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
    ...(options?.downloadFilename
      ? {
          ResponseContentDisposition: `attachment; filename="${options.downloadFilename.replace(/"/g, '')}"`,
        }
      : {}),
    ...(options?.contentType ? { ResponseContentType: options.contentType } : {}),
  });

  return getSignedUrl(s3PublicSigner, command, {
    expiresIn: options?.expiresIn ?? 900,
  });
}

export async function getPresignedUploadUrl(
  bucket: string,
  key: string,
  contentType: string,
  expiresIn = 900
): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });

  return getSignedUrl(s3PublicSigner, command, { expiresIn });
}
