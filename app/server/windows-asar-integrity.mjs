const fuseSentinel = Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX');
const integrityRecord = Buffer.from(String.raw`[{"file":"resources\\app.asar","alg":"SHA256","value":"`);

function uniqueOffset(bytes, marker) {
  const offset = bytes.indexOf(marker);
  return offset >= 0 && bytes.indexOf(marker, offset + 1) < 0 ? offset : -1;
}

export function inspectExecutable(bytes) {
  const sentinel = uniqueOffset(bytes, fuseSentinel);
  const record = uniqueOffset(bytes, integrityRecord);
  if (sentinel < 0 || record < 0) return null;
  const wire = sentinel + fuseSentinel.length;
  const fuseOffset = wire + 2 + 4;
  const integrityFuse = bytes[fuseOffset];
  const hashOffset = record + integrityRecord.length;
  const hashEnd = hashOffset + 64;
  const archiveHash = bytes.toString('latin1', hashOffset, hashEnd);
  if (bytes[wire] !== 1 || bytes[wire + 1] < 6 || (integrityFuse !== 0x30 && integrityFuse !== 0x31) ||
      bytes[fuseOffset + 1] !== 0x31 || !/^[a-f0-9]{64}$/.test(archiveHash) ||
      bytes.toString('latin1', hashEnd, hashEnd + 3) !== '"}]') return null;
  return { archiveHash, hashOffset, fuseOffset, enabled: integrityFuse === 0x31 };
}

export function bindArchive(bytes, { hashOffset }, archiveHash) {
  const patched = Buffer.from(bytes);
  patched.write(archiveHash, hashOffset, 64, 'ascii');
  return patched;
}

export function matchesArchiveBinding(current, original, { hashOffset }, archiveHash) {
  if (current.equals(original)) return true;
  const hashEnd = hashOffset + 64;
  return current.length === original.length && current.toString('latin1', hashOffset, hashEnd) === archiveHash &&
    current.subarray(0, hashOffset).equals(original.subarray(0, hashOffset)) &&
    current.subarray(hashEnd).equals(original.subarray(hashEnd));
}

export const windowsAsarIntegrity = Object.freeze({
  inspect: inspectExecutable,
  bind: bindArchive,
  matchesPatch: matchesArchiveBinding,
});
