    import { StatusBar, View, StyleSheet, Platform } from 'react-native';

export default function ScreenWrapper({ children }) {
  return (
    <View style={styles.container}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
    backgroundColor: '#6aa8ffff',
  },
});
