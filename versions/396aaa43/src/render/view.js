// How big to draw. The view shows about 480 x 270 game pixels' worth of floor on
// any screen, wide or tall, and each game pixel covers a whole number of screen
// pixels, so the picture is never blurred or stretched.

const TARGET_AREA = 480 * 270;

export function layoutView(cssWidth, cssHeight, pixelRatio) {
  // Even sizes keep the middle of the screen on a pixel edge, which keeps the
  // player perfectly still while the floor moves.
  const deviceWidth = 2 * Math.ceil((cssWidth * pixelRatio) / 2);
  const deviceHeight = 2 * Math.ceil((cssHeight * pixelRatio) / 2);
  const scale = Math.max(1, Math.round(Math.sqrt((deviceWidth * deviceHeight) / TARGET_AREA)));
  return {
    deviceWidth,
    deviceHeight,
    cssWidth: deviceWidth / pixelRatio,
    cssHeight: deviceHeight / pixelRatio,
    scale,
    width: deviceWidth / scale,
    height: deviceHeight / scale,
  };
}
