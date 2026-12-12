import React from 'react';
import map from 'react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json';
export default function Icon({ name, size, color }) {
  return (
    <span aria-hidden style={{ fontFamily: 'mdi', fontSize: size, color }}>
      {String.fromCodePoint(map[name] || 0)}
    </span>
  );
}
