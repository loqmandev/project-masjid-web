// The postcard is 508 × 402. All coordinates are fractions of its width, so
// the fold follows the same arc on a phone and a large desktop display.
const aspect = 402 / 508
const percent = (n: number) => (100 * n).toFixed(3) + '%'

/** Mirror the lifted corner across x + slope*y = edge, foreshortening the
 * reverse side as the paper rises. One transform and two complementary
 * polygons keep the two sides joined without measuring the DOM per frame. */
export function paperTurnFrames() {
  const face: Keyframe[] = []
  const reverse: Keyframe[] = []
  const shade: Keyframe[] = []
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    const slope = .48 * (1 - t) ** 1.6 + .025
    const edge = (1 + aspect * slope) * (1 - t) - .1 * t
    const a = percent(edge)
    const b = percent(edge - slope * aspect)
    const k = (1.94 - .78 * t) / (1 + slope ** 2)
    const x = percent(edge * k)
    const y = percent(edge * k * slope / aspect)
    const matrix = [1 - k, -slope * k, -slope * k, 1 - k * slope ** 2, 0, 0]
    face.push({ clipPath: `polygon(-5% 0, ${a} 0, ${b} 100%, -5% 100%)` })
    reverse.push({
      clipPath: `polygon(${a} 0, 160% 0, 160% 100%, ${b} 100%)`,
      transform: `translate(${x},${y}) matrix(${matrix.join(',')})`,
    })
    shade.push({
      transform: `translateX(${percent(edge - .5)}) skewX(${-Math.atan(slope)}rad)`,
      opacity: Math.min(1, t * 8, (1 - t) * 7),
    })
  }
  return { face, reverse, shade }
}
