import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { BoxingTimerProvider } from './src/context/BoxingTimerContext';
import { SetupPage } from './src/screens/SetupPage';
import { TimerPage } from './src/screens/TimerPage';

const Stack = createNativeStackNavigator();

export default function App() {
  const [fontsLoaded] = useFonts({
    'DSEG7Classic-Bold': require('./assets/fonts/DSEG7Classic-Bold.ttf'),
    'DSEG7Classic-Regular': require('./assets/fonts/DSEG7Classic-Regular.ttf'),
    'DSEG7Modern-Bold': require('./assets/fonts/DSEG7Modern-Bold.ttf'),
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <BoxingTimerProvider>
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
            }}
          >
            <Stack.Screen
              name="Setup"
              component={SetupScreenWrapper}
            />
            <Stack.Screen
              name="Timer"
              component={TimerScreenWrapper}
            />
          </Stack.Navigator>
        </NavigationContainer>
        <StatusBar style="light" />
      </BoxingTimerProvider>
    </SafeAreaProvider>
  );
}

function SetupScreenWrapper({ navigation }: any) {
  return <SetupPage onNavigateToTimer={() => navigation.navigate('Timer')} />;
}

function TimerScreenWrapper({ navigation }: any) {
  return <TimerPage onNavigateToSetup={() => navigation.navigate('Setup')} />;
}

