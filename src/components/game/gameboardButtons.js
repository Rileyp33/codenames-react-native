import React from 'react'
import { View } from 'react-native'
import { Button } from '../../components/global/elements'

const GOLD = '#e0b13c'

export const GameboardButtons = (props) => {
  const { gameOver, revealed } = props
  const roleTitle = !gameOver ? 'Toggle Role' : revealed ? 'Hide' : 'Reveal All'
  return (
    <View style={props.buttonsWrapper}>
      <Button
        title={(props.orientation === 'portrait') ? 'Home' : null}
        onPress={props.goHome}
        type={'solid'}
        containerStyle={props.buttonContainer}
        buttonStyle={props.buttonStyle}
        titleStyle={props.buttonTitle}
        raised={true}
        icon={{
          type: 'entypo',
          name: 'home',
          size: (props.orientation === 'portrait') ? 20 : 24,
          color: props.iconColor,
          paddingRight: (props.orientation === 'portrait') ? 8 : 0,
          marginLeft: (props.orientation === 'portrait') ? -6 : 0
        }}
      />
      <Button
        title={(props.orientation === 'portrait') ? 'Rules' : null}
        onPress={() => props.navigation.navigate('Rules')}
        type={'solid'}
        containerStyle={props.buttonContainer}
        buttonStyle={props.buttonStyle}
        titleStyle={props.buttonTitle}
        raised={true}
        icon={{
          type: 'material-community',
          name: 'sign-text',
          size: (props.orientation === 'portrait') ? 20 : 24,
          color: props.iconColor,
          paddingRight: (props.orientation === 'portrait') ? 8 : 0,
          marginLeft: (props.orientation === 'portrait') ? -6 : 0
        }}
      />
      {/* The key is no secret once the game is over, so this becomes the reveal. */}
      <Button
        title={(props.orientation === 'portrait') ? roleTitle : null}
        onPress={gameOver ? props.onReveal : () => props.setRole()}
        type={'solid'}
        containerStyle={props.buttonContainer}
        buttonStyle={[props.buttonStyle, gameOver && { backgroundColor: GOLD }]}
        titleStyle={[props.buttonTitle, gameOver && { color: 'black' }]}
        raised={true}
        iconContainerStyle={{alignItems: 'center'}}
        icon={{
          type: 'material-community',
          name: !gameOver ? 'account-switch' : revealed ? 'eye-off' : 'eye',
          size: (props.orientation === 'portrait') ? 20 : 24,
          color: gameOver ? 'black' : props.iconColor,
          paddingRight: (props.orientation === 'portrait') ? 8 : 0,
          marginLeft: (props.orientation === 'portrait') ? -6 : 0
        }}
      />
    </View>
  )
}