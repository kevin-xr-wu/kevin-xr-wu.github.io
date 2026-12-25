// Which part of the floor is on screen. It follows the player and stops at the
// edges of the map. A map smaller than the view sits in the middle.

export function cameraEdge(centre, viewSize, mapSize) {
  if (viewSize >= mapSize) return (mapSize - viewSize) / 2;
  return Math.min(Math.max(centre - viewSize / 2, 0), mapSize - viewSize);
}

export function cameraView(map, player, size) {
  return {
    x: cameraEdge(player.x, size.width, map.width),
    y: cameraEdge(player.y, size.height, map.height),
    width: size.width,
    height: size.height,
  };
}
