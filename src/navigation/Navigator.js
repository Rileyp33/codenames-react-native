import React from 'react'
import { useColorScheme } from 'react-native'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import HomeScreen from './home'
import GameScreen from './game'
import LobbyScreen from './lobby'
import NewGameScreen from './newGame'
import RulesScreen from './rules'
import RoleSelectScreen from './roleSelect'

const Stack = createNativeStackNavigator()

// The screens were written for React Navigation 3. This gives them the same
// props: getParam, screenProps, and navigate() returning to an open screen.
const legacy = (Screen) => ({ navigation, route }) => {
  const isDarkMode = useColorScheme() === 'dark'
  const { gameId, role } = route.params || {}
  return (
    // Another game or role must not reuse a screen still showing the last one.
    <Screen
      key={`${gameId}/${role}`}
      navigation={{
        navigate: (name, params) => navigation.navigate(name, params, { pop: true }),
        goBack: navigation.goBack,
        isFocused: navigation.isFocused,
        moveToGame: (gameId, codename) => navigation.reset({
          index: 1,
          routes: [{ name: 'Home' }, { name: 'RoleSelect', params: { gameId, codename } }]
        }),
        getParam: (key) => route.params?.[key]
      }}
      screenProps={{ isDarkMode }}
    />
  )
}

const screens = {
  Home: legacy(HomeScreen),
  NewGame: legacy(NewGameScreen),
  Lobby: legacy(LobbyScreen),
  RoleSelect: legacy(RoleSelectScreen),
  Rules: legacy(RulesScreen),
  Game: legacy(GameScreen)
}

export default () => (
  <NavigationContainer>
    <Stack.Navigator initialRouteName='Home' screenOptions={{ headerShown: false }}>
      {Object.entries(screens).map(([name, component]) => (
        <Stack.Screen
          key={name}
          name={name}
          component={component}
          options={{ gestureEnabled: name !== 'Game' }}
        />
      ))}
    </Stack.Navigator>
  </NavigationContainer>
)
