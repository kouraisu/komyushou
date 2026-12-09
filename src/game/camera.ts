export const REFERENCE_VIEW_WIDTH = 1280;
export const REFERENCE_VIEW_HEIGHT = 720;
export const REFERENCE_VIEW_AREA = REFERENCE_VIEW_WIDTH * REFERENCE_VIEW_HEIGHT;
export const MIN_VISIBLE_WORLD_WIDTH = 720;
export const MIN_VISIBLE_WORLD_HEIGHT = 580;

/**
 * Computes a camera zoom scale so the visible world field-of-view stays
 * consistent across small smartphones, laptops, and large desktop displays.
 */
export function computeCameraScale(viewportW: number, viewportH: number): number {
  const safeW = Math.max(1, viewportW);
  const safeH = Math.max(1, viewportH);
  const areaScale = Math.sqrt((safeW * safeH) / REFERENCE_VIEW_AREA);
  const minWidthScale = safeW / MIN_VISIBLE_WORLD_WIDTH;
  const minHeightScale = safeH / MIN_VISIBLE_WORLD_HEIGHT;
  return Math.max(0.25, Math.min(areaScale, minWidthScale, minHeightScale));
}

export function getVisibleWorldSize(
  viewportW: number,
  viewportH: number
): { width: number; height: number; scale: number } {
  const scale = computeCameraScale(viewportW, viewportH);
  return {
    width: viewportW / scale,
    height: viewportH / scale,
    scale,
  };
}

export function screenToWorld(
  screenX: number,
  screenY: number,
  cameraX: number,
  cameraY: number,
  viewportW: number,
  viewportH: number
): { x: number; y: number } {
  const scale = computeCameraScale(viewportW, viewportH);
  return {
    x: cameraX + (screenX - viewportW / 2) / scale,
    y: cameraY + (screenY - viewportH / 2) / scale,
  };
}

export function worldToScreen(
  worldX: number,
  worldY: number,
  cameraX: number,
  cameraY: number,
  viewportW: number,
  viewportH: number
): { x: number; y: number } {
  const scale = computeCameraScale(viewportW, viewportH);
  return {
    x: (worldX - cameraX) * scale + viewportW / 2,
    y: (worldY - cameraY) * scale + viewportH / 2,
  };
}
