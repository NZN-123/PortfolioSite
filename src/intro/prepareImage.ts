function waitForLoad(image: HTMLImageElement, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const finish = () => {
      image.removeEventListener('load', finish);
      image.removeEventListener('error', finish);
      signal.removeEventListener('abort', finish);
      if (signal.aborted) reject(signal.reason);
      else if (image.naturalWidth) resolve();
      else reject(new Error(`Image failed: ${image.currentSrc || image.src}`));
    };
    if (image.complete || signal.aborted) return finish();
    image.addEventListener('load', finish);
    image.addEventListener('error', finish);
    signal.addEventListener('abort', finish);
  });
}

export async function prepareImage(image: HTMLImageElement, signal: AbortSignal) {
  if (typeof image.decode !== 'function') return waitForLoad(image, signal);

  // A <picture> swap may reject decode before currentSrc reflects the new request.
  while (!signal.aborted) {
    const source = image.currentSrc || image.src;
    try {
      await image.decode();
      return;
    } catch (error) {
      if (signal.aborted) throw signal.reason;
      if (image.complete && source === (image.currentSrc || image.src)) throw error;
      await waitForLoad(image, signal);
    }
  }
  throw signal.reason;
}
