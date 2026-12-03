export type Platform = 'forums' | 'reddit' | 'x';

export const PLATFORMS: readonly Platform[] = ['forums', 'reddit', 'x'];

export const PLATFORM_LABELS: Record<Platform, string> = {
  forums: 'Forums',
  reddit: 'Reddit',
  x: 'X',
};

/** '/' and any unknown path read 'forums'. */
export function platformOfPath(path: string): Platform {
  const segment = path.replace(/^\/+/, '').replace(/\/+$/, '');
  return PLATFORMS.find((platform) => platform === segment) ?? 'forums';
}
