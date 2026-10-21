import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { imageExtension } from './image-upload.mjs';

export const MAX_CERTIFICATE_BYTES = 12 * 1024 * 1024;
export async function receiveCertificate(req, { sourceRoot, staticRoot }) {
  const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!['application/pdf', 'image/png', 'image/jpeg', 'image/webp'].includes(type)) {
    return { status: 415, error: 'Choose a PDF, JPEG, PNG, or WebP certificate.' };
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_CERTIFICATE_BYTES) return { status: 413, error: 'Each certificate must be 12 MB or smaller.' };
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  const pdf = type === 'application/pdf' && /^%PDF-1\.[0-7]|^%PDF-2\.0/.test(bytes.toString('ascii', 0, 8)) && bytes.subarray(-1024).includes(Buffer.from('%%EOF'));
  const extension = pdf ? 'pdf' : imageExtension(bytes, type);
  if (!extension) return { status: 415, error: 'The file contents do not match a supported certificate format.' };
  const relative = `assets/certificates/certificate-${randomUUID()}.${extension}`;
  const source = path.join(sourceRoot, 'public', relative);
  const output = path.join(staticRoot, relative);
  await fs.mkdir(path.dirname(source), { recursive: true });
  await fs.mkdir(path.dirname(output), { recursive: true });
  try {
    await fs.writeFile(source, bytes, { flag: 'wx' });
    await fs.writeFile(output, bytes, { flag: 'wx' });
  } catch (error) {
    await fs.rm(source, { force: true }).catch(() => {});
    await fs.rm(output, { force: true }).catch(() => {});
    throw error;
  }
  return { status: 201, path: relative, image: extension !== 'pdf' };
}
