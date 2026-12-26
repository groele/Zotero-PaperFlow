// Do not export device-local authentication or sync concurrency metadata.
export const privateKey = /^(?:__proto__|constructor|prototype|_github_sha|_webdav_etag|pat|pass|passphrase|credentials?|.*(?:secret|token|password|api[_-]?key|authorization|private[_-]?key))$/i;

export function portableDatabase(source: unknown) {
  return JSON.parse(JSON.stringify(source ?? {}, (key, value) => {
    if (privateKey.test(key)) return undefined;
    if (key === 'syncProviders' && value && typeof value === 'object') {
      // Keep non-secret routing choices. Credentials are read on the destination device.
      return JSON.parse(JSON.stringify(value, (field, property) => {
        if (privateKey.test(field) || /^(?:user|username)$/i.test(field)) return undefined;
        if (/^url$/i.test(field) && typeof property === 'string') {
          return property.replace(/^(https?:\/\/)[^/]*@/i, '$1').split(/[?#]/,1)[0];
        }
        return property;
      }));
    }
    return value;
  }));
}
