import { createHash } from 'node:crypto';

const alignment = 4;
const blockSize = 4 * 1024 * 1024;
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function integrity(bytes) {
  const blocks = [];
  for (let position = 0; position < bytes.length || !blocks.length; position += blockSize) {
    blocks.push(sha256(bytes.subarray(position, position + blockSize)));
  }
  return { algorithm: 'SHA256', hash: sha256(bytes), blockSize, blocks };
}

export function readArchive(bytes) {
  if (bytes.length < 16 || bytes.readUInt32LE(0) !== 4) throw new Error('Invalid ASAR header.');
  const headerSize = bytes.readUInt32LE(4);
  const payloadSize = bytes.readUInt32LE(8);
  const jsonSize = bytes.readUInt32LE(12);
  if (headerSize !== payloadSize + 4 || payloadSize !== 4 + Math.ceil(jsonSize / alignment) * alignment ||
      headerSize + 8 > bytes.length) throw new Error('Invalid ASAR header size.');
  const header = JSON.parse(bytes.toString('utf8', 16, 16 + jsonSize));
  if (!header.files || typeof header.files !== 'object') throw new Error('Invalid ASAR file tree.');
  const data = bytes.subarray(headerSize + 8);

  function entry(name) {
    return name.split('/').reduce((node, part) => {
      return node?.files && Object.hasOwn(node.files, part) ? node.files[part] : undefined;
    }, header);
  }

  function get(name) {
    const file = entry(name);
    if (!file || file.unpacked || typeof file.offset !== 'string') return undefined;
    const offset = Number(file.offset);
    const end = offset + file.size;
    if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(file.size) || offset < 0 ||
        file.size < 0 || end > data.length) throw new Error(`Invalid ASAR entry: ${name}`);
    const contents = data.subarray(offset, end);
    if (file.integrity && (file.integrity.algorithm !== 'SHA256' || sha256(contents) !== file.integrity.hash)) {
      throw new Error(`ASAR entry failed verification: ${name}`);
    }
    return contents;
  }

  const headerHash = () => sha256(bytes.subarray(16, 16 + jsonSize));
  return { header, data, entry, get, headerHash };
}

export function appendToArchive(archive, files) {
  const header = structuredClone(archive.header);
  let offset = archive.data.length;
  const parts = [archive.data];
  for (const [path, bytes] of files) {
    const names = path.split('/');
    const name = names.pop();
    let folder = header.files;
    for (const part of names) {
      folder = (folder[part] ??= { files: {} }).files;
      if (!folder) throw new Error(`Not an ASAR directory: ${path}`);
    }
    folder[name] = { size: bytes.length, offset: String(offset), integrity: integrity(bytes) };
    offset += bytes.length;
    parts.push(bytes);
  }
  const json = Buffer.from(JSON.stringify(header), 'utf8');
  const padded = Math.ceil(json.length / alignment) * alignment;
  const prefix = Buffer.alloc(16 + padded);
  prefix.writeUInt32LE(4, 0);
  prefix.writeUInt32LE(8 + padded, 4);
  prefix.writeUInt32LE(4 + padded, 8);
  prefix.writeUInt32LE(json.length, 12);
  json.copy(prefix, 16);
  return Buffer.concat([prefix, ...parts]);
}
