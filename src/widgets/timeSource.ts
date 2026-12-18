export function getNowMs(): number {
  const win = typeof window !== 'undefined' ? (window as unknown as { __LAWHA_FIXED_NOW__?: number }) : undefined;
  return typeof win?.__LAWHA_FIXED_NOW__ === 'number' ? win.__LAWHA_FIXED_NOW__ : Date.now();
}
