import React from 'react'
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native'
import { colors, fonts } from '../../utils/styles'

const Action = ({ title, onPress, color, textColor = 'white', flex = 1, disabled }) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={disabled}
    accessibilityRole='button'
    accessibilityLabel={title}
    style={[styles.button, { flex, backgroundColor: color, opacity: disabled ? 0.6 : 1 }]}>
    <Text numberOfLines={1} style={[styles.title, { color: textColor }]}>{title}</Text>
  </TouchableOpacity>
)

// The buttons under a finished game: who hit the assassin if nobody has said,
// then the party's next game. The banner above carries the matching text.
export default class NextGame extends React.Component {
  constructor(props) {
    super(props)
    this.entrance = new Animated.Value(0)
  }

  componentDidMount() {
    Animated.timing(this.entrance, {
      toValue: 1,
      delay: 900,
      duration: 250,
      useNativeDriver: true
    }).start()
  }

  renderActions = () => {
    const { askAssassin, countdown, nextGameId, busy, isDarkMode, navigation } = this.props
    const quiet = isDarkMode ? { color: colors.lightGray, textColor: colors.darkGray } : { color: colors.darkGray }
    if (countdown !== null) {
      return (
        <>
          <Action flex={2} title={`Next game in ${countdown}`} color={colors['red-agent-light']} onPress={this.props.onJoin} />
          <Action title='Stay' {...quiet} onPress={this.props.onStay} />
        </>
      )
    }
    if (askAssassin) {
      return (
        <>
          <Action title='Blue' color={colors['blue-agent-light']} disabled={busy} onPress={() => this.props.onAssassin('blue')} />
          <Action title='Red' color={colors['red-agent-light']} disabled={busy} onPress={() => this.props.onAssassin('red')} />
        </>
      )
    }
    return (
      <>
        <Action
          flex={2}
          title={nextGameId ? 'Join next game' : 'Next Game'}
          color={colors['red-agent-light']}
          disabled={busy}
          onPress={this.props.onNext}
        />
        <Action title='New' {...quiet} onPress={() => navigation.navigate('NewGame')} />
        <Action title='Join' {...quiet} onPress={() => navigation.navigate('Lobby')} />
      </>
    )
  }

  render() {
    const { orientation } = this.props
    const slide = this.entrance.interpolate({ inputRange: [0, 1], outputRange: [70, 0] })
    return (
      <Animated.View style={[
        orientation === 'portrait' ? styles.portrait : styles.landscape,
        { opacity: this.entrance, transform: [{ translateY: slide }] }
      ]}>
        <View style={styles.row}>{this.renderActions()}</View>
      </Animated.View>
    )
  }
}

const styles = StyleSheet.create({
  portrait: { marginTop: 8, marginBottom: 10 },
  landscape: { marginTop: 8, marginBottom: 12, marginLeft: 9.5 },
  row: { flexDirection: 'row' },
  button: {
    minHeight: 40,
    marginHorizontal: 2.5,
    paddingHorizontal: 6,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center'
  },
  title: { fontFamily: fonts.main, fontWeight: 'bold', fontSize: 15 }
})
