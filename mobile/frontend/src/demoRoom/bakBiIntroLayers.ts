import type { ImageSourcePropType } from 'react-native';

export type IntroLayer = readonly [ImageSourcePropType, number, number, number, number, LayerMotion];
type LayerMotion = 'character' | 'focus' | 'flash' | 'polaroid' | 'hand' | 'doodle';

export const introLayers = [
  [
    [require('../../assets/images/gelcek-intro/k1-character.png'), 0, 0, 404, 385, 'character'],
    [require('../../assets/images/gelcek-intro/k1-bracket-tl.png'), 30, 35, 63, 64, 'focus'],
    [require('../../assets/images/gelcek-intro/k1-bracket-tr.png'), 314, 36, 60, 63, 'focus'],
    [require('../../assets/images/gelcek-intro/k1-bracket-bl.png'), 30, 312, 64, 62, 'focus'],
    [require('../../assets/images/gelcek-intro/k1-bracket-br.png'), 306, 307, 68, 69, 'focus'],
    [require('../../assets/images/gelcek-intro/k1-phone-burst.png'), 349, 116, 26, 40, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-phone-dot.png'), 297, 111, 16, 16, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-star-tl.png'), 94, 66, 30, 33, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-sparkle-tr-big.png'), 250, 75, 48, 56, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-sparkle-tr-sm.png'), 236, 119, 33, 38, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-sparkle-orange-top.png'), 247, 53, 23, 22, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-shout-lines.png'), 75, 117, 44, 48, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-sparkle-left.png'), 47, 175, 30, 39, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-motion-left.png'), 44, 231, 34, 38, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-motion-bl.png'), 88, 309, 28, 32, 'doodle'],
    [require('../../assets/images/gelcek-intro/k1-swirl-br.png'), 292, 291, 40, 40, 'doodle'],
  ],
  [
    [require('../../assets/images/gelcek-intro/k2-polaroid-1.png'), 264, 49, 88, 95, 'polaroid'],
    [require('../../assets/images/gelcek-intro/k2-polaroid-2.png'), 297, 114, 95, 93, 'polaroid'],
    [require('../../assets/images/gelcek-intro/k2-character.png'), 0, 0, 404, 405, 'character'],
    [require('../../assets/images/gelcek-intro/k2-peace-hand.png'), 256, 156, 56, 85, 'hand'],
    [require('../../assets/images/gelcek-intro/k2-flash-lines.png'), 28, 34, 38, 45, 'flash'],
    [require('../../assets/images/gelcek-intro/k2-sparkle-top-orange.png'), 158, 27, 21, 26, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-sparkle-top-navy.png'), 229, 28, 41, 45, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-sparkle-mid-left.png'), 117, 144, 20, 19, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-swirl-tr.png'), 346, 54, 28, 49, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-star-orange.png'), 329, 219, 40, 52, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-ticks-right.png'), 326, 279, 31, 55, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-sparkle-br.png'), 284, 349, 25, 24, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-motion-arm-left.png'), 28, 185, 25, 53, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-swirl-left.png'), 34, 267, 48, 38, 'doodle'],
    [require('../../assets/images/gelcek-intro/k2-flash.png'), 99, 14, 61, 97, 'flash'],
  ],
] as const satisfies readonly (readonly IntroLayer[])[];
