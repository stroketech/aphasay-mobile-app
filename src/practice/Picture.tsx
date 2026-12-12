import React from 'react';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
export function Picture({ id }: { id: string }) {
  return (
    <Svg width={144} height={112} viewBox="0 0 144 112" accessible={false}>
      {id === 'key' ? (
        <>
          <Circle
            cx={35}
            cy={54}
            r={24}
            fill="none"
            stroke="#965416"
            strokeWidth={12}
          />
          <Path
            d="M59 54H130V78M106 54V72"
            stroke="#965416"
            strokeWidth={12}
            fill="none"
          />
        </>
      ) : id === 'book' ? (
        <>
          <Rect x={31} y={9} width={82} height={94} rx={6} fill="#274c79" />
          <Path d="M45 12V88M111 92H40" stroke="#fff" strokeWidth={6} />
        </>
      ) : (
        <>
          {id === 'pour' && (
            <>
              <Path d="M15 34L37 4L73 30L51 60Z" fill="#285679" />
              <Path
                d="M73 30Q89 31 89 83"
                stroke="#0781b4"
                strokeWidth={7}
                fill="none"
              />
            </>
          )}
          <Path
            d="M103 70H119Q135 84 103 91"
            fill="none"
            stroke="#174d58"
            strokeWidth={7}
          />
          <Path d="M51 63H110Q110 105 92 105H69Q51 105 51 63" fill="#237572" />
        </>
      )}
    </Svg>
  );
}
