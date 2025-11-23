import React from "react";
import { Text } from "react-native";

export default function AppText({ style, children, ...rest }) {
  return (
    <Text {...rest} style={[{ fontFamily: "FunnelSans" }, style]}>
      {children}
    </Text>
  );
}
