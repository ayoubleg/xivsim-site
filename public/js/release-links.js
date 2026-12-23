// The download page alone expands GitHub assets. The game still sees an empty
// archive catalog for visitors and loads its combat logic from the site.
export function publicDownloads(releases) {
  const { tags, programs, combatPacks } = releases;
  const tag = key => tags[key === 'extract' ? 'extract' : 'sim'];
  const href = (key, name) => {
    const base = releases[key];
    if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/releases$/.test(base) || !/^v\d+\.\d+\.\d+[\w.-]*$/.test(tag(key))) {
      throw new Error('Invalid GitHub release');
    }
    if (name === undefined) return `${base}/tag/${tag(key)}`;
    if (!/^[\w-][\w.-]*$/.test(name)) throw new Error('Invalid release filename');
    return `${base}/download/${tag(key)}/${name}`;
  };
  return {
    pages: { sim: href('sim'), extract: href('extract') },
    programs: programs.map(file => {
      const key = file.role === 'extract' ? 'extract' : 'sim';
      return { ...file, version: tag(key).slice(1), url: href(key, file.name) };
    }),
    packs: combatPacks.map(file => {
      if (file.name !== file.fight + '-public.xpk') throw new Error('Expected a public combat pack');
      return { ...file, public: true, url: href('packs', file.name) };
    }),
  };
}

export function downloadHref(url) {
  return url.startsWith('/files/') ? url + '?dl=1' : url;
}
