import React from 'react';
import { Text, TextStyle, StyleProp } from 'react-native';


type StyledTextProps = {
  children?: React.ReactNode;
  style?: StyleProp<TextStyle>;
  text?:string;
  numberOfLines?:number;
};


const StyledText: React.FC<StyledTextProps> = ({ children, style, numberOfLines }) => {
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: 'black' }, style]}>
      {children}
    </Text>
  );
};

export default StyledText;
